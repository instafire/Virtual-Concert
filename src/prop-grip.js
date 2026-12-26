// Prop grips use the actual costume hand, including its continuous wrist, UVs and nails.
// Canonical axes are thumbward, along the palm, and towards the palm pads.
import * as T from 'three'
import { handLandmarks } from './hands.js'
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const unit = (a) => a.clone().normalize()
const mix = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp,
  smooth = T.MathUtils.smoothstep
const toV = (a) => V(...a).multiplyScalar(0.001)
export function gripProfile(wrist) {
  const source = handLandmarks(wrist).map((pair) => pair.map(toV))
  const across = unit(source[1][0].clone().sub(source[4][0]))
  const along = source.slice(1).reduce((v, p) => v.add(p[0]), V())
  along.addScaledVector(across, -along.dot(across)).normalize()
  const pad = across.clone().cross(along).negate()
  const basis = new T.Matrix4().makeBasis(across, along, pad)
  const inverse = basis.clone().invert()
  const digits = source.map((pair) => pair.map((p) => p.clone().applyMatrix4(inverse)))
  const reach = digits.slice(1).reduce((v, p) => v + p[0].y, 0) / 4
  return { basis, inverse, digits, reach, wrist: V(...wrist) }
}
const orientation = {
  mic: [V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)],
  card: [V(-1, 0, 0), V(0, 1, 0), V(0, 0, 1)],
  cup: [V(0, 1, 0), V(0, 0, 1), V(-1, 0, 0)],
}
const offset = { mic: 0.0265, cup: 0.034, card: 0.025 }
const axes = Object.fromEntries(
  Object.entries(orientation).map(([k, v]) => [k, new T.Matrix4().makeBasis(...v)]),
)
export function propSocket(profile, kind) {
  const reach = profile.reach
  if (kind === 'card') return V(-0.09, reach + 0.071, offset.card)
  if (kind === 'cup') return V(-offset.cup, -0.194, reach)
  return V(0, -offset.mic, reach)
}
export function handBind(profile, kind, side) {
  const mirror = new T.Matrix4().makeScale(side, 1, 1)
  const source = mirror.multiply(profile.basis)
  return new T.Quaternion()
    .setFromRotationMatrix(axes[kind].clone().multiply(source.invert()))
    .normalize()
}
function path(profile, kind, digit, t) {
  const [root, tip] = profile.digits[digit],
    reach = profile.reach,
    N = offset[kind],
    r = N - root.z
  if (digit === 0) {
    const end =
      kind === 'card'
        ? V(profile.digits[1][0].x - 0.018, reach + 0.023, N + 0.01)
        : V(profile.digits[1][0].x - 0.019, reach - 0.008, N + (kind === 'cup' ? 0.032 : 0.026))
    const p1 = root.clone().add(V(0.008, 0.015, 0.009)),
      p2 = end.clone().add(V(0.025, -0.022, 0.009))
    const u = 1 - t
    return root
      .clone()
      .multiplyScalar(u * u * u)
      .addScaledVector(p1, 3 * u * u * t)
      .addScaledVector(p2, 3 * u * t * t)
      .addScaledVector(end, t * t * t)
  }
  if (kind === 'card') {
    const drift = [0, -0.004, -0.003, 0.001, 0.004][digit]
    const len = root.distanceTo(tip)
    const pad = N - 0.012 - (digit === 4 ? 0.003 : 0)
    return V(
      root.x + drift * t,
      root.y + len * (0.77 * t + 0.06 * Math.sin(Math.PI * t)),
      mix(root.z, pad, smooth(t, 0, 0.7)) - 0.002 * Math.sin(2 * Math.PI * t),
    )
  }
  const len = root.distanceTo(tip)
  const theta = clamp(len / r, 2.1, 3.45) * t
  return V(
    root.x + 0.002 * (digit - 2.6) * t,
    root.y + (reach - root.y) * smooth(t, 0, 0.8) + r * Math.sin(theta),
    N - r * Math.cos(theta),
  )
}
function lateral(tan) {
  const a = V(1, 0, 0).addScaledVector(tan, -tan.x)
  return a.lengthSq() < 0.02 ? V(0, 1, 0).cross(tan).normalize() : a.normalize()
}
export function contactPath(profile, kind, finger, t) {
  return path(profile, kind, finger, t).applyMatrix4(axes[kind])
}
function posedPoint(p, profile, kind) {
  const marks = profile.digits
  let best = Infinity,
    id = -1,
    s = 0
  for (let i = 0; i < 5; i++) {
    const v = marks[i][1].clone().sub(marks[i][0]),
      d = p.clone().sub(marks[i][0]),
      t = d.dot(v) / v.lengthSq()
    const sq = d.addScaledVector(v, -clamp(t, 0, 1)).lengthSq()
    if (sq < best) {
      best = sq
      id = i
      s = t
    }
  }
  if (best > 0.00052 || s < -0.1) return p
  const t = clamp(s, 0, 1),
    [a, b] = marks[id],
    src = unit(b.clone().sub(a))
  const side = lateral(src),
    norm = side.clone().cross(src),
    off = p.clone().sub(a.clone().lerp(b, t))
  const dest = path(profile, kind, id, t)
  const tangent = unit(
    path(profile, kind, id, Math.min(1, t + 0.005)).sub(path(profile, kind, id, Math.max(0, t - 0.005))),
  )
  const side2 = lateral(tangent),
    norm2 = side2.clone().cross(tangent)
  dest
    .addScaledVector(side2, off.dot(side))
    .addScaledVector(norm2, off.dot(norm))
    .addScaledVector(tangent, off.dot(src))
  p.lerp(dest, smooth(s, -0.09, 0.13) * (1 - smooth(best, 0.0003, 0.00052)))
  // The four supporting pads contact the back laminate, not the printed front.
  // Ease the last millimetre against the plane to preserve the knuckle silhouette.
  if (kind === 'card' && id !== 0 && p.y > profile.reach - 0.004 && p.z > offset.card - 0.0065) {
    const limit = offset.card - 0.0065
    p.z = limit + 0.0025 * Math.tanh((p.z - limit) / 0.0025)
  }
  return p
}
export function poseDigits(positions, profile, side, kind) {
  for (let j = 0; j < positions.count; j++) {
    const p = V().fromBufferAttribute(positions, j)
    if (Math.sign(p.x) !== side) continue
    p.x *= side
    p.sub(profile.wrist).applyMatrix4(profile.inverse)
    if (p.y < 0.019) continue
    posedPoint(p, profile, kind).applyMatrix4(profile.basis).add(profile.wrist)
    positions.setXYZ(j, side * p.x, p.y, p.z)
  }
  positions.needsUpdate = true
}
export function assignHandWeights(geometry, rig) {
  const p = geometry.attributes.position,
    index = geometry.attributes.skinIndex,
    weight = geometry.attributes.skinWeight
  const w = V(...rig.joints[2]),
    e = V(...rig.joints[1]),
    axis = unit(w.clone().sub(e))
  const point = V()
  for (let i = 0; i < p.count; i++) {
    point.set(Math.abs(p.getX(i)), p.getY(i), p.getZ(i)).sub(w)
    const f = smooth(point.dot(axis), -0.024, 0.038)
    if (!f) continue
    const right = p.getX(i) > 0
    index.setXYZW(i, right ? 7 : 2, right ? 12 : 11, 0, 0)
    weight.setXYZW(i, 1 - f, f, 0, 0)
  }
}
export function morphNormals(geo, attr) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', attr)
  g.setIndex(geo.index)
  g.computeVertexNormals()
  return g.attributes.normal
}
export function applyHandBone(bone, bind, anchor, rotation, wrist) {
  const q = rotation.clone().multiply(bind)
  bone.matrix.makeRotationFromQuaternion(q)
  bone.matrix.setPosition(anchor.clone().sub(wrist.clone().applyQuaternion(q)))
  bone.matrixWorldNeedsUpdate = true
}
export function acousticTip(palm) {
  const pos = palm.userData.socket || V(0, -offset.mic, 0.09)
  return pos.clone().add(V(0.165, 0, 0))
}
export function placeMic(point, palm) {
  return point.clone().sub(acousticTip(palm).applyQuaternion(palm.quaternion))
}
// Preserve shaft aim, but let the direction from elbow to wrist determine grip roll.
export function settleMic(upper, lower, palm, shoulder, solve) {
  const target = acousticTip(palm).applyQuaternion(palm.quaternion).add(palm.position)
  const x = V(1, 0, 0).applyQuaternion(palm.quaternion),
    fallback = V(0, 0, 1).applyQuaternion(palm.quaternion)
  for (let k = 0; k < 2; k++) {
    const forward = unit(palm.position.clone().sub(lower.position))
    forward.addScaledVector(x, -forward.dot(x))
    if (forward.lengthSq() < 0.055) {
      const amt = 0.28 - forward.length()
      forward.addScaledVector(fallback, Math.max(0.035, amt))
    }
    if (forward.lengthSq() < 1e-7) break
    forward.normalize()
    const y = forward.clone().cross(x).normalize()
    forward.crossVectors(x, y).normalize()
    palm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, forward))
    const wrist = placeMic(target, palm)
    const delta = wrist.sub(shoulder).clampLength(0, 0.616)
    palm.position.copy(shoulder).add(delta)
    solve()
  }
}
