import * as T from 'three'
import { V, PI } from './parts.js'
const { min, max, exp } = Math
const clamp = T.MathUtils.clamp
export function hostCamera(cam, canvas, scene) {
  const held = new Set(),
    pointers = new Map(),
    ray = new T.Raycaster()
  const pivot = V(0, 1.68, 0),
    up = V(0, 1, 0),
    right = V(1, 0, 0)
  let own = false,
    focus = 10,
    mode = 'orbit',
    speed = 3.7,
    ready = false,
    drag = null,
    onChange = () => {},
    wanted = cam.fov
  const saves = []
  try {
    const entries = JSON.parse(localStorage.getItem('cypher.views') || '[]')
    if (Array.isArray(entries)) saves.push(...entries.slice(0, 4))
  } catch {}
  function sync() {
    pivot.copy(cam.position).addScaledVector(cam.getWorldDirection(V()), focus)
  }
  function take() {
    if (!own) {
      own = true
      wanted = cam.fov
      focus = clamp(cam.position.distanceTo(pivot), 0.05, 300)
      sync()
      onChange()
    }
  }
  function reset() {
    own = false
    held.clear()
    pointers.clear()
    drag = null
    onChange()
  }
  function nudge(dx, dy) {
    const h = (2 * Math.sqrt(speed / 3.7) * focus * Math.tan((cam.fov * PI) / 360)) / innerHeight
    cam.position.add(V(-dx * h, dy * h, 0).applyQuaternion(cam.quaternion))
    sync()
  }
  function dolly(v) {
    cam.position.addScaledVector(cam.getWorldDirection(V()), v)
    focus = max(0.12, focus - v)
    sync()
  }
  function rotate(dx, dy, orbit) {
    const k = (PI / innerHeight) * 0.8 * Math.sqrt(speed / 3.7) * (orbit ? 1 : cam.fov / 70)
    cam.rotateOnWorldAxis(up, -dx * k)
    cam.rotateX(-dy * k)
    if (orbit) cam.position.copy(pivot).addScaledVector(cam.getWorldDirection(V()), -focus)
    else sync()
  }
  function control(x, y, op) {
    take()
    if (op === 'pan') nudge(x, y)
    if (op === 'fly') rotate(x, y, false)
    if (op === 'orbit') rotate(x, y, true)
    if (op === 'dolly') dolly(-y * 0.012 * Math.sqrt(speed / 3.7) * max(0.25, focus * 0.24))
    if (op === 'roll') cam.rotateZ(-x * 0.01)
  }
  function fov(n) {
    take()
    wanted = clamp(n, 4, 122)
  }
  function aim(x, y) {
    take()
    cam.updateMatrixWorld()
    ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, cam)
    const d = ray.ray.direction
    const surfaces = []
    scene.traverseVisible((obj) => {
      if (!obj.isMesh || obj.material.transparent) return
      if (obj.isSkinnedMesh) obj.computeBoundingSphere()
      surfaces.push(obj)
    })
    const hit = ray.intersectObjects(surfaces, false)[0]
    if (hit) focus = Math.max(0.05, hit.distance)
    pivot.copy(ray.ray.at(focus, V()))
    cam.lookAt(pivot)
  }
  function save(i) {
    take()
    saves[i] = { p: cam.position.toArray(), q: cam.quaternion.toArray(), f: wanted, d: focus }
    try {
      localStorage.setItem('cypher.views', JSON.stringify(saves))
    } catch {}
    onChange()
  }
  function recall(i) {
    const key = saves[i]
    if (!key || !Array.isArray(key.p) || !Array.isArray(key.q)) return false
    take()
    cam.position.fromArray(key.p)
    cam.quaternion.fromArray(key.q)
    focus = key.d
    cam.fov = wanted = key.f
    sync()
    onChange()
    return true
  }
  function key(e) {
    const k = e.key.toLowerCase()
    if (k === 'home') {
      reset()
      return true
    }
    if (!['w', 'a', 's', 'd', 'q', 'e', 'z', 'x', 'shift', '=', '-', '+', '_'].includes(k)) return false
    held.add(k)
    if (k !== 'shift') take()
    return true
  }
  addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()))
  addEventListener('blur', () => {
    held.clear()
    pointers.clear()
    drag = null
  })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    drag = e.altKey ? 'dolly' : e.button === 1 || e.shiftKey ? 'pan' : e.button === 2 ? 'fly' : mode
  })
  canvas.addEventListener('lostpointercapture', (e) => pointers.delete(e.pointerId))
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return
    const [x, y] = pointers.get(e.pointerId),
      dx = e.clientX - x,
      dy = e.clientY - y
    if (pointers.size > 1) {
      const [u, v] = [...pointers.entries()].find(([id]) => id !== e.pointerId)[1]
      const a = Math.hypot(x - u, y - v),
        b = Math.hypot(e.clientX - u, e.clientY - v)
      fov((cam.fov * a) / max(1, b))
      cam.fov = wanted
      nudge(dx / 2, dy / 2)
    } else if (dx || dy) control(dx, dy, drag)
    pointers.set(e.pointerId, [e.clientX, e.clientY])
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      take()
      if (e.shiftKey) dolly(-e.deltaY * 0.008 * max(0.25, focus * 0.2))
      else fov(wanted * exp(e.deltaY * (e.deltaMode === 1 ? 0.032 : 0.00136)))
    },
    { passive: false },
  )
  canvas.ondblclick = (e) => aim(e.clientX, e.clientY)
  function frame(dt, [x, y, z, tx, ty, tz, f], cut = false) {
    const a = ready && !cut ? 1 - exp(-dt * 3.15) : 1
    if (!own) {
      pivot.lerp(V(tx, ty, tz), a)
      cam.position.lerp(V(x, y, z), a)
      cam.lookAt(pivot)
      wanted = f
    } else {
      const down = (k) => Number(held.has(k))
      const step = dt * speed * (held.has('shift') ? 3 : 1)
      const move = V(down('d') - down('a'), 0, down('s') - down('w')).applyQuaternion(cam.quaternion)
      move.y += down('e') - down('q')
      if (move.lengthSq()) {
        cam.position.addScaledVector(move.normalize(), step)
        sync()
      }
      cam.rotateZ((down('z') - down('x')) * dt)
      wanted = clamp(wanted * exp((down('-') + down('_') - down('+') - down('=')) * dt), 4, 122)
    }
    cam.fov += (wanted - cam.fov) * (own ? 1 - exp(-dt * 18) : a)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    ready = true
    const meter = document.getElementById('lensMeter')
    if (meter) {
      const el = document.getElementById('zoom')
      if (document.activeElement !== el) el.value = Math.round(cam.fov)
      meter.textContent = Math.round(cam.fov) + '°'
      const p = cam.position
      document.getElementById('coords').textContent =
        'X ' + p.x.toFixed(1) + '    Y ' + p.y.toFixed(1) + '    Z ' + p.z.toFixed(1)
    }
  }
  return {
    frame,
    control,
    take,
    save,
    recall,
    reset,
    key,
    cam,
    fov,
    saves,
    get active() {
      return own
    },
    get mode() {
      return mode
    },
    set mode(n) {
      mode = n
      take()
    },
    get speed() {
      return speed
    },
    set speed(v) {
      speed = v
    },
    onChange(fn) {
      onChange = fn
    },
  }
}
