import { balconyLife } from './balcony-life.js'
import * as T from 'three'
import {tierTrim,packPlates} from './venue-detail.js'
import { group, box, bake, basic, metal, glow, rng, rod, glowMap, TAU } from './parts.js'
// Rings of raked seating beyond the standing pit, a suspended balcony and FOH bridge.
export function hall(scene) {
  const rand = rng(207),
    p = group(scene),
    metallic = metal(0x494e57),
    black = 0x10111b,
    lamp = basic(0xfff2d4),
    accent = basic(0xffffff),
    leds = [],
    spots = [],
    flash = [],
    amber = basic(0xffa142)
  accent.name = 'accent'
  const seeds = []
  box(p, black, 0, -1.857, 9, 35, 0.22, 20)
  box(p, black, 0, 8.12, 11.5, 35, 0.432, 15.4)
  box(p, black, 0, 3.2, 18.92, 35, 11, 0.5)
  for (let s of [-1, 1]) {
    box(p, black, s * 14.12, 3, 9, 0.34, 12, 24)
    for (let j = 0; j < 10; j++) {
      box(p, metallic, s * 13.88, 3.31, j * 2, 0.224, 10, 0.207)
      box(p, accent, s * 13.74, 3.31, j * 2, 0.021, 7.495, 0.041)
    }
  }
  // Short straight sections form an arc, each with its own rail, fascia, and rows.
  for (let j = -8; j <= 8; j++) {
    const a = j * 0.135
    const q = group(p, Math.sin(a) * 11, 0, Math.cos(a) * 11 + 2.23)
    q.rotation.y = a
    for (const tier of [0, 1]) {
      let y = tier ? 2.83 : -1.64
      let z = tier ? 0.54 : -1.52
      let w = tier ? 1.61 : 1.323
      tierTrim(q,j,tier,y,z,w)
      box(q, black, 0, y - 0.335, z + 1.915, w * 1.36, 0.64, 3.84)
      box(q, 0x242531, 0, y - 0.39, z - 0.035, w, 0.42, 0.12)
      for (let d of [0, 1]) {
        box(q, accent, 0, y - 0.245 - 0.325 * d, z - 0.114, w - 0.047, 0.047, 0.028)
        for (let i = 0; i < 7; i++)
          box(
            q,
            (i + j) % 3 ? amber : lamp,
            ((i - 3) * w) / 7,
            y - 0.335 - 0.12 * d,
            z - 0.137,
            0.064,
            0.044,
            0.045,
          )
        box(q, metallic, (d - 0.5) * w * 0.89, y + 0.431, z, 0.028, 0.976, 0.048)
        box(q, metallic, 0, y + 0.917 - 0.512 * d, z, w, 0.038, 0.047)
      }
      for (let row = 0; row < 5; row++) {
        const width = w + 0.094 * row
        const y0 = y + 0.309 * row,
          z0 = z + 0.39 + 0.619 * row
        box(q, 0x11121c, 0, y0 - 0.178, z0, width + 0.1, 0.34, 0.711)
        for (let i = 0; i < 4; i++) {
          const x = ((i - 1.5) * width) / 4 + (rand() - 0.5) * 0.061
          const b = z0 + rand() * 0.133
          const h = y0 + 1.482 + rand() * 0.243
          const pos = q.localToWorld(new T.Vector3(x, h, b))
          seeds.push([pos.x, pos.y, pos.z, a])
          if (rand() < 0.27) {
            leds.push(pos.x, pos.y + rand() * 0.56, pos.z - 0.19)
            flash.push(rand())
          }
        }
      }
    }
    const mid = 6.452
    box(q, metallic, 0, mid + 0.145, 0.692, 1.677, 0.105, 0.552)
    for (let i = -2; i <= 2; i++) {
      box(q, 0x0a0d15, i * 0.303, mid, 0.52, 0.299, 0.28, 0.293)
      box(q, (i + j) % 2 ? lamp : accent, i * 0.303, mid, 0.355, 0.128, 0.117, 0.04)
    }
    const s = glow(q, 0, mid, 0.211, 3.2, 0xffcab6, 0.86)
    spots.push(s)
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 0.526
      rod(q, black, [x, mid + 0.14, 0.64], [x, 7.97, 0.64], 0.037)
    }
    if (j % 2 === 0) {
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * 0.207
        box(q, metallic, x, 7.61, -3.7, 0.064, 0.136, 10.542)
        box(q, k === 1 ? lamp : accent, x, 7.533, -3.7, 0.039, 0.032, 8.92)
      }
    }
  }
  for (let i = -5; i < 6; i++) {
    let y = 7.34,
      z = 10 + i * 1.362
    box(p, black, 0, y, z, 27, 0.125, 0.257)
    for (let k = -5; k <= 5; k++) box(p, metallic, k * 2, y + 0.3, z, 0.112, 0.691, 0.088)
  }
  packPlates(p)
  bake(p)
  // Lower-cost instancing for the rear tiers.
  const m = new T.Object3D(),
    body = new T.InstancedMesh(
      new T.CylinderGeometry(0.185, 0.147, 0.65, 6),
      new T.MeshStandardMaterial({ roughness: 0.85 }),
      seeds.length,
    )
  const heads = new T.InstancedMesh(
    new T.SphereGeometry(0.118, 7, 5),
    new T.MeshStandardMaterial(),
    seeds.length,
  )
  const arms = new T.InstancedMesh(
    new T.CylinderGeometry(0.041, 0.061, 0.56, 5),
    new T.MeshStandardMaterial(),
    seeds.length,
  )
  const legs = new T.InstancedMesh(
    new T.CylinderGeometry(0.093, 0.067, 0.94, 5),
    new T.MeshStandardMaterial({ color: 0x151523 }),
    seeds.length * 2,
  )
  const swatches = [0x0a0a11, 0x1b1d27, 0x262130, 0x1a171e, 0x090a0c, 0x35323b, 0x15212e].map(
    (c) => new T.Color(c),
  )
  seeds.forEach(([x, y, z, a], i) => {
    const c = swatches[~~(rand() * swatches.length)]
    for (let j = 0; j < 2; j++) {
      m.position.set(x + (j - 0.5) * 0.187, y - 1.132, z)
      m.rotation.set(0, a, (j - 0.5) * 0.125)
      m.scale.setScalar(1)
      m.updateMatrix()
      legs.setMatrixAt(i * 2 + j, m.matrix)
    }
    m.position.set(x, y - 0.46, z)
    m.rotation.set(0, a, 0)
    m.scale.set(1.09, 1, 0.85)
    m.updateMatrix()
    body.setMatrixAt(i, m.matrix)
    body.setColorAt(i, c)
    m.position.y = y
    m.scale.set(0.94, 1.23, 1)
    m.updateMatrix()
    heads.setMatrixAt(i, m.matrix)
    heads.setColorAt(i, swatches[~~(rand() * 3)])
    m.position.set(x + (rand() - 0.5) * 0.51, y + (rand() < 0.46 ? 0.08 : -0.41), z - 0.137)
    m.rotation.set(-rand() * 0.68, a, rand() - 0.5)
    m.scale.setScalar(1)
    m.updateMatrix()
    arms.setMatrixAt(i, m.matrix)
    arms.setColorAt(i, c)
  })
  const balcony=balconyLife(seeds,body,heads,arms)
  scene.add(body, heads, arms, legs)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(leds, 3))
  g.setAttribute('phase', new T.Float32BufferAttribute(flash, 1))
  const spark = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { t: { value: 0 }, sprite: { value: glowMap } },
    vertexShader: `attribute float phase;uniform float t;varying float f;
  void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
   f=pow(max(0.,sin(phase*592.+t*(1.8+phase*4.))),5.);
   gl_PointSize=(73.+f*177.)/max(1.,-v.z);}`,
    fragmentShader: `uniform sampler2D sprite;varying float f;
  void main(){vec4 c=texture2D(sprite,gl_PointCoord);gl_FragColor=vec4(vec3(.68,.81,1.)*(1.+2.7*f),c.a);}`,
  })
  scene.add(new T.Points(g, spark))
  return (t, pulse, color, level) => {
    balcony(t,level)
    spark.uniforms.t.value = t
    for (let i = 0; i < spots.length; i++) {
      spots[i].material.color.copy(color).addScalar(0.273)
      spots[i].material.opacity = 0.47 + pulse * 0.417 + 0.285 * Math.sin(t * 2.4 + i * 1.26)
    }
  }
}
