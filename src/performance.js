import { Vector3, MathUtils } from 'three'
const V = (...v) => new Vector3(...v)
const { sin, cos, PI } = Math,
  TAU = PI * 2
const smooth = (x) => MathUtils.smoothstep(x, 0, 1)

// A four-beat action has an anticipation, an accent and a return to the base
// groove. Each row is a hand target followed by shoulder, chest and gaze cues.
const phrases = [
  // reach forward, cup ear, pull to chest, overhead pump
  [0.21, 1.38, 0.74, -0.24, 0.12, -0.04, -0.11, 1],
  [0.268, 1.67, 0.084, 0.16, -0.09, 0.17, 0.17, -1],
  [0.082, 1.29, 0.268, -0.3, 0.16, 0.11, 0.02, 0],
  [0.39, 2.06, 0.23, 0.25, -0.1, -0.12, -0.17, 0],
  // sweep across the front row, two fingers up, low bounce, open to the wings
  [0.61, 1.35, 0.42, 0.29, 0.04, -0.12, 0.29, 1],
  [0.36, 1.85, 0.48, -0.12, -0.06, 0.09, -0.16, 2],
  [0.31, 0.98, 0.585, -0.18, 0.15, 0.18, -0.1, 0],
  [0.83, 1.45, 0.21, 0.19, -0.12, 0.04, 0.265, -1],
]
const order = [0, 2, 7, 1, 6, 4, 3, 5, 7, 6, 0, 4, 1, 5, 2, 3]
const mod = (a, m) => ((a % m) + m) % m
export function delivery(t, i, voice) {
  const phase = mod(t, 4)
  const index = order[mod(Math.floor(t / 4) * ((i % 3) * 2 + 1) + i * 3, order.length)]
  const [x, y, z, twist, lean, tilt, look, shape] = phrases[index]
  const rise = smooth((phase - 0.17) / 0.83)
  const push = rise * smooth((3.88 - phase) / 0.95)
  const hit = (0.5 + 0.5 * cos(phase * TAU)) ** 3
  const cue = push * (0.85 + 0.15 * hit)
  const anticipation = smooth(phase / 0.28) * smooth((0.9 - phase) / 0.62)
  const hand = V(x, y, z)
  if (index === 4) hand.x -= 0.48 * smooth((phase - 0.83) / 2)
  if (index === 6) hand.y += 0.114 * sin(phase * PI)
  if (index === 3) hand.y -= 0.22 * (1 - hit)
  if (index === 7) hand.y += 0.18 * cos(phase * PI)
  return {
    cue,
    shape,
    hand,
    tilt: tilt * cue,
    lean: lean * cue + voice * 0.038 * hit,
    twist: twist * (cue - 0.32 * anticipation),
    look: look * smooth(phase / 0.7) * smooth((3.95 - phase) / 1.26),
    offer: index === 1 ? push : 0,
    curl: shape < 0 ? 0 : cue * (0.84 + 0.12 * hit),
  }
}
export function articulate(o, beat, dt, cue, active, still, support) {
  const shape = (o.root.userData.gesture ??= new Float32Array(3))
  const pulse = 0.5 + 0.5 * cos(beat * PI)
  const phrase = Math.floor(beat / 4)
  const hand = cue ? cue.shape : mod(phrase + (o.role?.accent ? 1 : 0), 4) - 1
  const closure = cue
    ? cue.curl * active
    : (0.18 + 0.59 * pulse) * smooth(mod(beat, 4) * 3) * smooth((4 - mod(beat, 4)) * 3)
  const a = dt < 0 || still ? 1 : 1 - Math.exp(-dt * 17)
  for (let i = 0; i < 3; i++) {
    const target =
      still || support > 0.02 ? 0 : i === hand ? closure : i === 0 ? 0.115 * (1 - closure) : 0
    shape[i] += (target - shape[i]) * a
  }
}

// Drive cloth and jewellery from the head's change of direction, with bounded
// substeps to keep rapid spins and low frame rates stable.
export function followThrough(o, dt, still, shirt) {
  const { torso, neck, root, face } = o
  const p = (o.swing ??= { driver: V(), pos: V(), speed: V(), last: V(), accel: V(), ready: false })
  const src = p.driver.set(
    torso.position.x + 0.47 * neck.rotation.z + 0.26 * torso.rotation.y,
    torso.position.y + 0.13 * neck.rotation.x,
    0.22 * torso.rotation.x + 0.19 * neck.rotation.x,
  )
  if (!p.ready || still || dt < 0) {
    p.last.copy(src)
    p.pos.set(0, 0, 0)
    p.speed.set(0, 0, 0)
    p.ready = true
  } else if (dt > 0) {
    const count = Math.ceil(dt * 120),
      h = dt / count
    p.accel
      .subVectors(p.last, src)
      .multiplyScalar(1 / dt)
      .clampLength(0, 2.4)
    p.last.copy(src)
    for (let k = 0; k < count; k++) {
      p.speed
        .addScaledVector(p.accel, 9 * h)
        .addScaledVector(p.pos, -173 * h)
        .multiplyScalar(Math.exp(-12 * h))
      p.pos.addScaledVector(p.speed, h).clampLength(0, 0.067)
    }
  }
  const { x, y, z } = p.pos
  face.userData.hairSwing.copy(p.pos)
  for (const e of face.userData.earrings) {
    e.rotation.z += x * 5.8
    e.rotation.x += z * 4.3
  }
  const chain = root.userData.necklace
  if (chain) {
    chain.position.x += x * 0.32
    chain.position.z += Math.max(0, z * 0.32 - y * 0.11)
    chain.rotation.z = -x * 0.69
  }
  if (shirt) root.userData.fabricSwing = p.pos
}
