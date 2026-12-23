import * as T from 'three'
import { V, rng, TAU, PI, sin, cos, sat, mesh, basic } from './parts.js'
// The initial impulse slows with drag. Gravity carries each foil piece back to
// the floor at a different terminal speed, with drift and tumbling on the way down.
export function effects(scene) {
  const random = rng(8991),
    count = 1420
  const paper = new T.PlaneGeometry(0.029, 0.079, 1, 3)
  const pos = paper.getAttribute('position')
  for (let j = 0; j < pos.count; j++) pos.setZ(j, Math.cos(pos.getY(j) * 61) * 0.006)
  paper.computeVertexNormals()
  const material = new T.MeshStandardMaterial({ metalness: 0.4, roughness: 0.35, side: T.DoubleSide })
  const foil = new T.InstancedMesh(paper, material, count)
  const obj = new T.Object3D()
  foil.instanceMatrix.setUsage(T.DynamicDrawUsage)
  foil.frustumCulled = false
  scene.add(foil)
  // Compile the instanced, vertex-colored foil pass behind the loading screen.
  // A single offstage sample avoids a shader stall on the first visible cue.
  let warmup = true
  foil.count = 1
  foil.setMatrixAt(0, new T.Matrix4().makeTranslation(0, -25, 0))
  foil.setColorAt(0, new T.Color(0xffc751))
  const pieces = Array.from({ length: count }, (_, i) => ({
    s: i % 2 ? 1 : -1,
    age: random() * 0.56,
    up: 9 + random() * 8.4,
    drag: 1.53 + 0.827 * random(),
    depth: (random() - 0.71) * 11.36,
    spread: (random() - 0.21) * 13.58,
    rate: random() * 13 + 6,
    size: 0.59 + random() * 0.77,
    phase: random() * TAU,
    fall: 0.84 + random() * 0.99,
  }))
  const color = new T.Color()
  // These thin decal rings follow the six rigs. Avoid z-fighting with the floor.
  const path = new T.RingGeometry(0.53, 0.549, 88, 1, 0.08, PI - 0.16)
  const rings = Array.from({ length: 6 }, () =>
    [0, 1].map((i) => {
      const mat = basic(0xffffff, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })
      const arc = mesh(scene, path, mat)
      arc.rotation.order = 'YXZ'
      arc.rotation.x = -PI * 0.5
      return arc
    }),
  )
  return function (time, actors, t, pulse, a, showRings) {
    rings.forEach((pair, i) => {
      const p = actors[i + 1].position
      for (const [j, arc] of pair.entries()) {
        arc.visible = showRings
        if (!showRings) continue
        arc.position.set(p.x, 0.0102, p.z)
        arc.rotation.y = j * PI + t * 0.497 + i * 1.09
        arc.material.color.copy(a).addScalar(0.054 + j * 0.207)
        arc.material.opacity = 0.5 + pulse * 0.5
        arc.scale.setScalar(1 + 0.074 * pulse)
      }
    })
    foil.visible = time < 8 && time >= 0
    if (!foil.visible) {
      foil.visible = warmup
      warmup = false
      return
    }
    warmup = false
    let total = 0
    for (let i = 0; i < count; i++) {
      const p = pieces[i],
        t = time - p.age
      if (t < 0) continue
      const f = 1 - Math.exp(-p.drag * t),
        wind = p.phase + t * p.rate * 0.229
      const height = 0.36 + (p.up * f) / p.drag - p.fall * t + 0.118 * sin(wind) * f
      if (height < -0.012) continue
      const x = p.s * (3.27 - (p.spread * f) / p.drag) + f * 0.352 * sin(wind)
      const z = 3.83 + (p.depth * f) / p.drag + f * 0.37 * cos(wind)
      if (height < 0.05 && (Math.abs(x) > 8.8 || z > 4.58)) continue
      const size = p.size * sat((height + 0.012) * 6) * sat((8 - time) * 2.5)
      obj.scale.set(size, size * (i % 5 === 0 ? 1.66 : 1), size)
      obj.position.set(x, height, z)
      obj.rotation.set(t * p.rate + p.phase, wind, t * p.drag * 1.96)
      obj.updateMatrix()
      foil.setMatrixAt(total, obj.matrix)
      if (i % 3 === 0) color.copy(a).addScalar(0.029)
      else color.setHex(i % 3 === 1 ? 0xffc751 : 0xe4f4ff)
      foil.setColorAt(total, color)
      total++
    }
    foil.count = total
    foil.instanceMatrix.needsUpdate = true
    if (foil.instanceColor) foil.instanceColor.needsUpdate = true
  }
}
