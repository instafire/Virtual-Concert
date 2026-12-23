import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, abs, min, max, sqrt } = Math
export const sat = (x) => max(0, min(1, x))
export const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
export const rng =
  (s = 402) =>
  () =>
    (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
export const group = (p, x = 0, y = 0, z = 0) => {
  let o = new T.Group()
  p?.add(o)
  o.position.set(x, y, z)
  return o
}
export const basic = (c, opt) => new T.MeshBasicMaterial({ color: c, ...opt })
export const std = (c, opt) => new T.MeshStandardMaterial({ color: c, roughness: 0.71, ...opt })
export const metal = (c) => std(c, { metalness: 0.62, roughness: 0.29 })
const mats = new Map()
export function mat(c) {
  if (c?.isMaterial) return c
  if (!mats.has(c)) mats.set(c, std(c))
  return mats.get(c)
}
export const mesh = (p, geo, c, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(geo, mat(c))
  o.position.set(x, y, z)
  p?.add(o)
  return o
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 16, 12),
  pole = new T.CylinderGeometry(1, 1, 1, 10)
export function box(p, c, x, y, z, w, h, d, r = 0) {
  let o = mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube, c, x, y, z)
  if (!r) o.scale.set(w, h, d)
  return o
}
export function egg(p, c, x, y, z, w, h = w, d = w) {
  let o = mesh(p, ball, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cyl(p, c, x, y, z, r, h, rb = r, n = 20) {
  return mesh(p, new T.CylinderGeometry(r, rb, h, n), c, x, y, z)
}
export function torus(p, c, x, y, z, r, t, n = 24) {
  return mesh(p, new T.TorusGeometry(r, t, 6, n), c, x, y, z)
}
export function rod(p, c, a, b, r, rb = r, n = 10) {
  const v = V(...a),
    w = V(...b),
    d = w.sub(v),
    g = r === rb && n === 10 ? pole : new T.CylinderGeometry(rb, r, d.length(), n)
  const o = mesh(p, g, c)
  o.position.copy(v.addScaledVector(d, 0.5))
  if (g === pole) o.scale.set(r, d.length(), r)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
  return o
}
export function tube(p, c, points, r, steps = 12, sides = 6, closed = false) {
  const path = new T.CatmullRomCurve3(
    points.map((a) => V(...a)),
    closed,
  )
  return mesh(p, new T.TubeGeometry(path, steps, r, sides, closed), c)
}
export function sheet(p, c, x, y, z, w, h) {
  return mesh(p, new T.PlaneGeometry(w, h), c, x, y, z)
}
export function canvas(w, h, fn) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  fn(a.getContext('2d'), w, h)
  const map = new T.CanvasTexture(a)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export const glowMap = canvas(128, 128, (g, w) => {
  let f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [t, a] of [
    [0, 1],
    [0.065, 0.83],
    [0.19, 0.45],
    [0.4, 0.15],
    [0.7, 0.035],
    [1, 0],
  ])
    f.addColorStop(t, 'rgba(255,255,255,' + a + ')')
  g.fillStyle = f
  g.fillRect(0, 0, w, w)
})
export function glow(p, x, y, z, size, c, a = 1) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color: c,
      opacity: a,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  o.position.set(x, y, z)
  o.scale.set(size, size, 1)
  p.add(o)
  return o
}
// Bake local trim into a few vertex-coloured draw calls. Keep animated joints separate.
const baked = new Map()
function weave(material) {
  // Model-space dye and grain stay attached as each garment moves.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 fabric;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n fabric = position;',
      )
    shader.fragmentShader =
      'varying vec3 fabric;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec3 p=fract(floor(fabric*967.)*vec3(.1031,.103,.0973));
    p+=dot(p,p.yxz+33.33);
    float grain=fract((p.x+p.y)*p.z);
    float weave=sin(fabric.x*2620.+fabric.y*1870.);
    float edge=1.-smoothstep(.002,.018,length(fwidth(fabric)));
    float folds=sin(fabric.y*76.+sin(fabric.z*21.)+fabric.x*15.);
    diffuseColor.rgb*=.96+.021*folds+edge*(.119*(grain-.5)+.024*weave);
   `,
      )
  }
}
export function bake(p) {
  const children = [],
    batches = new Map()
  p.updateWorldMatrix(true, true)
  const inv = p.matrixWorld.clone().invert()
  p.traverse((o) => {
    if (
      !o.isMesh ||
      o.material.map ||
      o.material.transparent ||
      o.material.isShaderMaterial ||
      o.geometry.attributes.color ||
      o.userData.keep
    )
      return
    const m = o.material
    let key = m.isMeshBasicMaterial ? 'basic' : m.roughness + '-' + m.metalness
    if (m.name === 'accent') key = 'accent'
    if (o.userData.fabric) key += '-cloth'
    if (!baked.has(key)) {
      let a = m.clone()
      a.color.set(0xffffff)
      a.vertexColors = true
      if (o.userData.fabric) weave(a)
      baked.set(key, a)
    }
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) m.color.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.deleteAttribute('uv')
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(geo)
    children.push(o)
  })
  for (const c of children) c.removeFromParent()
  for (const [key, list] of batches) mesh(p, mergeGeometries(list), baked.get(key))
  return p
}
export function randomCloud(seed = 36) {
  const random = rng(seed)
  const tex = canvas(256, 256, (g, w) => {
    let field = new Float32Array(w * w)
    for (let n = 3; n <= 128; n *= 2) {
      const vals = Array.from({ length: (n + 1) ** 2 }, random)
      for (let i = 0; i < w * w; i++) {
        let x = ((i % w) * n) / w,
          y = (((i / w) | 0) * n) / w,
          u = smooth(x % 1),
          v = smooth(y % 1),
          j = (x | 0) + (n + 1) * (y | 0)
        field[i] +=
          ((vals[j] * (1 - u) + vals[j + 1] * u) * (1 - v) +
            (vals[j + n + 1] * (1 - u) + vals[j + n + 2] * u) * v) *
          Math.pow(n, -0.51)
      }
    }
    const pix = g.createImageData(w, w)
    for (let i = 0; i < field.length; i++) {
      let x = (i % w) / w - 0.5,
        y = ((i / w) | 0) / w - 0.5
      pix.data.fill(255, i * 4, i * 4 + 3)
      pix.data[i * 4 + 3] = 255 * sat((field[i] - 0.45) * 1.8) ** 1.6 * sat(1 - 4 * (x * x + y * y)) ** 2
    }
    g.putImageData(pix, 0, 0)
  })
  return tex
}
