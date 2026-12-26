// Additive finishes on existing rigs. Reusable maps and shaders do not add per-frame work.
import * as T from 'three'
import { canvas, group, tube, egg, box, cyl, rod, metal, std, basic, PI, TAU } from './parts.js'
const patches = new Map(),
  irises = new Map()
const hardware = metal(0xb6bec9),
  gasket = std(0x24232a, { roughness: 0.66 })
export function embroidery(d) {
  const key = (d.dancer ? 'C' : 'A') + d.id + d.name
  if (patches.has(key)) return patches.get(key)
  const tex = canvas(256, 256, (g) => {
    const path = () => {
      g.beginPath()
      g.moveTo(25, 35)
      g.quadraticCurveTo(128, 8, 231, 35)
      g.lineTo(226, 141)
      g.quadraticCurveTo(218, 193, 128, 235)
      g.quadraticCurveTo(38, 193, 30, 141)
      g.closePath()
    }
    path()
    g.fillStyle = '#181818'
    g.fill()
    g.lineJoin = 'round'
    g.strokeStyle = '#dadada'
    g.lineWidth = 12
    g.stroke()
    g.save()
    g.clip()
    g.strokeStyle = '#555'
    g.lineWidth = 2
    for (let x = -300; x < 300; x += 8) {
      g.beginPath()
      g.moveTo(x, 256)
      g.lineTo(x + 250, 0)
      g.stroke()
    }
    g.textAlign = 'center'
    g.fillStyle = '#eee'
    g.font = 'bold 20px Arial'
    g.fillText(d.dancer ? 'C R E W' : 'C Y P H E R', 128, 63)
    g.font = '88px Anton'
    g.fillText(d.dancer ? String(d.dancer).padStart(2, '0') : d.name.slice(0, 1).toUpperCase(), 128, 151)
    g.fillRect(69, 166, 118, 4)
    g.font = 'bold 18px Arial'
    g.fillText('LIVE  /  ' + String((d.id ?? 0) + 1).padStart(2, '0'), 128, 193)
    g.restore()
    path()
    g.lineWidth = 3
    g.strokeStyle = '#fff'
    g.setLineDash([4, 5])
    g.stroke()
  })
  patches.set(key, tex)
  return tex
}
export function irisFinish(color) {
  if (irises.has(color)) return irises.get(color)
  const m = std(color, { roughness: 0.38 })
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 irisPoint;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nirisPoint=position.xy;',
      )
    s.fragmentShader =
      'varying vec2 irisPoint;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float rad=length(irisPoint),theta=atan(irisPoint.y,irisPoint.x);
      float fibers=cos(theta*39.+rad*7.+1.2*sin(theta*13.+rad*3.));
      float aa=1.-smoothstep(.035,.32,length(fwidth(irisPoint)));
      diffuseColor.rgb*=.98+.19*fibers*aa+.16*exp(-pow((rad-.61)/.15,2.))-.23*smoothstep(.83,1.,rad);`,
      )
  }
  irises.set(color, m)
  return m
}
let teeth
export function enamelFinish() {
  if (teeth) return teeth
  teeth = std(0xe1d5bd, { roughness: 0.4 })
  teeth.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 enamel;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nenamel=position.xy;')
    s.fragmentShader =
      'varying vec2 enamel;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float furrow=abs(fract(3.*enamel.x+.5+enamel.y*.024)-.5);
      diffuseColor.rgb*=1.-.15*(1.-smoothstep(.018,.068+fwidth(enamel.x),furrow))*(1.-smoothstep(.2,.85,enamel.y));`,
      )
  }
  return teeth
}
export function inEar(head, d) {
  // Molded stage monitor in the ear bowl, leaving the existing lobe jewelry visible.
  const s = d.id % 2 ? -1 : 1,
    q = group(head, 0.079 * s, -0.027, -0.069)
  const foil = metal(d.accent)
  egg(q, gasket, 0, 0, 0, 0.008, 0.016, 0.013)
  egg(q, foil, s * 0.005, 0.001, 0.001, 0.0056, 0.012, 0.01)
  box(q, hardware, s * 0.01, 0.002, 0.001, 0.0019, 0.0072, 0.003)
  tube(
    q,
    0x706665,
    [
      [s * 0.003, 0.002, -0.008],
      [s * 0.005, 0.017, -0.015],
      [s * 0.001, 0.023, -0.028],
      [-s * 0.003, 0.012, -0.037],
      [-s * 0.002, -0.029, -0.042],
      [-s * 0.012, -0.065, -0.055],
    ],
    0.00165,
    14,
    4,
  )
}
export function dialFinish(w, alloy, accent) {
  for (let j = 0; j < 20; j++) {
    const a = (j * TAU) / 20
    box(
      w,
      j % 5 ? hardware : alloy,
      0.0186 * Math.sin(a),
      0.0074,
      0.0186 * Math.cos(a),
      0.00065,
      0.0012,
      j % 5 ? 0.0011 : 0.0021,
    ).rotation.y = a
  }
  cyl(w, alloy, 0.022, 0.001, 0, 0.0034, 0.005, 0.0034, 10).rotation.z = PI / 2
  for (let s of [-1, 1]) cyl(w, alloy, s * 0.007, 0.0071, 0.0003, 0.0042, 0.0007, 0.0042, 14)
  rod(w, basic(accent), [-0.004, 0.0095, -0.004], [0.008, 0.0095, 0.012], 0.00048)
}
export function micCollar(p, metallic, accent) {
  for (let j = 0; j < 14; j++) {
    const a = (TAU * j) / 14
    box(
      p,
      metallic,
      0.067,
      -0.021 + 0.022 * Math.sin(a),
      0.022 * Math.cos(a),
      0.005,
      0.0018,
      0.0027,
    ).rotation.x = -a
  }
  box(p, gasket, -0.031, -0.021, 0.0207, 0.035, 0.011, 0.0016)
  for (let j = 0; j < 4; j++)
    box(p, j === 0 ? basic(accent) : hardware, -0.041 + j * 0.006, -0.021, 0.022, 0.0022, 0.0055, 0.0008)
}
export function shoeFinish(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 leatherPos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nleatherPos=position;')
    s.fragmentShader =
      'varying vec3 leatherPos;\n' +
      s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
      float luma=dot(diffuseColor.rgb,vec3(.27,.57,.16));
      float leatherGrain=.5+.5*sin(1950.*leatherPos.z+sin(1100.*leatherPos.x));
      float leatherLOD=1.-smoothstep(.0008,.005,fwidth(leatherPos.z)+fwidth(leatherPos.x));
      roughnessFactor=clamp(roughnessFactor+.09*(1.-smoothstep(.055,.42,luma))+.052*(leatherGrain-.5)*leatherLOD,.26,.82);`,
      )
  }
  return m
}

// Stray fibers start on real triangles of the authored haircut. Very short, tapered
// triangle ribbons soften the hard edge in close-ups; one mesh and no per-frame allocations.
export function looseFibers(cut, d) {
  const src = cut.geometry,
    pos = src.attributes.position,
    indices = src.index
  if (!indices || !pos) return null
  const verts = [],
    cols = [],
    indicesOut = []
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    n = new T.Vector3(),
    rad = new T.Vector3(),
    tangent = new T.Vector3()
  const tint = new T.Color(d.tint)
  let seed = 1701 + (d.id || 0) * 111
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const count = d.dancer ? 27 : 57
  for (let j = 0, accepted = 0; j < count * 18 && accepted < count; j++) {
    const i = 3 * Math.floor((rand() * indices.count) / 3)
    a.fromBufferAttribute(pos, indices.getX(i))
    b.fromBufferAttribute(pos, indices.getX(i + 1))
    c.fromBufferAttribute(pos, indices.getX(i + 2))
    n.crossVectors(b.sub(a), c.sub(a))
    if (n.lengthSq() < 1e-13) continue
    n.normalize()
    const root = a.clone().addScaledVector(b, 0.3).addScaledVector(c, 0.27)
    if (root.y < -0.079 || (root.z > 0.0 && Math.abs(root.x) < 0.051 && root.y < 0.052)) continue
    rad.set(root.x, (root.y - 0.048) * 0.76, root.z + 0.083)
    if (rad.length() < 0.074) continue
    if (n.dot(rad) < 0) n.negate()
    if (n.dot(rad.normalize()) < 0.68) continue
    tangent
      .set(0.11 * Math.sign(root.x) + 0.14 * (rand() - 0.5), -0.83, -0.49)
      .addScaledVector(n, -n.dot(new T.Vector3(0.11 * Math.sign(root.x), -0.83, -0.49)))
    if (tangent.lengthSq() < 0.035) continue
    tangent.normalize()
    const side = new T.Vector3().crossVectors(n, tangent).normalize(),
      drift = 0.0025 * (0.25 + rand()),
      len = 0.014 + 0.022 * rand(),
      lift = 0.0014 + 0.0034 * rand(),
      wid = 0.00036 + 0.00021 * rand()
    const color = tint.clone().multiplyScalar(0.7 + rand() * 0.9),
      start = verts.length / 3
    for (let k = 0; k <= 5; k++) {
      const f = k / 5
      const center = root
        .clone()
        .addScaledVector(tangent, len * f)
        .addScaledVector(n, 0.00045 + lift * Math.sin(f * Math.PI) + 0.0008 * f)
        .addScaledVector(side, drift * f * f)
      const width = wid * (1 - 0.93 * f)
      for (const sign of [-1, 1]) {
        verts.push(
          ...center
            .clone()
            .addScaledVector(side, sign * width)
            .toArray(),
        )
        cols.push(...color.toArray())
      }
      if (k) {
        const q = start + 2 * k
        indicesOut.push(q - 2, q - 1, q, q, q - 1, q + 1)
      }
    }
    accepted++
  }
  if (!indicesOut.length) return null
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  geo.setIndex(indicesOut)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    std(0xffffff, { side: T.DoubleSide, vertexColors: true, roughness: 0.76 }),
  )
  mesh.name = 'Cut-anchored fine fibers'
  cut.add(mesh)
  return mesh
}
