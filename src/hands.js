// Rest-space joint landmarks in millimeters from the wrist. The ten costumes
// share two hand meshes. Use the thumb and fingertip positions to separate
// the digits, then curl each chain about its own knuckle and two distal joints.
import * as T from 'three'
const large = [
  [
    [-16, -22, 70],
    [-40, -43, 123],
  ],
  [
    [28, -38, 90],
    [29, -87, 158],
  ],
  [
    [40, -50, 76],
    [58, -116, 139],
  ],
  [
    [48, -60, 61],
    [72, -128, 107],
  ],
  [
    [51, -69, 42],
    [66, -121, 67],
  ],
]
const small = [
  [
    [-11, -19, 51],
    [-35, -46, 102],
  ],
  [
    [23, -33, 72],
    [25, -86, 129],
  ],
  [
    [34, -44, 59],
    [50, -109, 111],
  ],
  [
    [40, -53, 43],
    [62, -117, 82],
  ],
  [
    [44, -58, 30],
    [57, -109, 49],
  ],
]
export const handLandmarks=(wrist)=>wrist[0]>0.44?large:small
const v = (a) => new T.Vector3(...a)
const smooth = T.MathUtils.smoothstep
function finger([a, b], i) {
  const origin = v(a),
    tip = v(b)
  const dir = tip.clone().sub(origin),
    length = dir.length()
  dir.normalize()
  const axis = dir
    .clone()
    .cross(i === 0 ? v([0.39, -1, -0.1]) : v([-0.87, -0.48, -0.01]))
    .normalize()
  return { origin, dir, axis, length }
}
function bendDigit(point, { origin, dir, axis, length }, thumb) {
  const rel = point.clone().sub(origin)
  const reach = dir.dot(rel) / length
  // Distal first, so that the other joints rotate the whole downstream chain.
  for (const [f, turn] of [
    [0.77, 0.57],
    [0.46, 1.01],
    [0, 0.79],
  ]) {
    const flex = smooth(reach, f - 0.1, f + 0.13) * turn * (thumb ? 0.49 : 1)
    if (!flex) continue
    const pivot = origin.clone().addScaledVector(dir, length * f)
    point.sub(pivot).applyAxisAngle(axis, flex).add(pivot)
  }
  return point
}
export function handShapes(geometry, wrist, rightOnly) {
  const p = geometry.attributes.position
  const fingers = handLandmarks(wrist).map(finger)
  const shapes = [p.clone(), p.clone(), p.clone()]
  const point = new T.Vector3(),
    delta = new T.Vector3()
  const w = v(wrist)
  for (let i = 0; i < p.count; i++) {
    const side = Math.sign(p.getX(i))
    if ((rightOnly && side < 0) || p.getZ(i) < w.z + 0.018) continue
    point
      .set(Math.abs(p.getX(i)), p.getY(i), p.getZ(i))
      .sub(w)
      .multiplyScalar(1000)
    let best = Infinity,
      id = 0
    for (let j = 0; j < 5; j++) {
      const { origin, dir, length } = fingers[j]
      delta.subVectors(point, origin)
      const dist = delta.addScaledVector(dir, -T.MathUtils.clamp(delta.dot(dir), 0, length)).lengthSq()
      if (dist < best) {
        id = j
        best = dist
      }
    }
    if (best > 390) continue
    const closed = bendDigit(point.clone(), fingers[id], id === 0)
      .lerp(point, smooth(best, 221, 390))
      .multiplyScalar(0.001)
      .add(w)
    for (let k = 0; k < 3; k++) {
      if (id !== 0 && id <= k) continue
      shapes[k].setXYZ(i, side * closed.x, closed.y, closed.z)
    }
  }
  geometry.morphAttributes.position = shapes
  geometry.morphAttributes.normal = shapes.map((position) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', position)
    g.setIndex(geometry.index)
    g.computeVertexNormals()
    return g.attributes.normal
  })
  return geometry
}
