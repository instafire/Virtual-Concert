import * as T from 'three'
import { irisFinish, enamelFinish, inEar, looseFibers } from './tour-detail.js'
import {
  rng,
  sin,
  cos,
  abs,
  PI,
  TAU,
  group,
  egg,
  box,
  rod,
  tube,
  torus,
  cyl,
  mesh,
  canvas,
  sat,
  smooth,
  metal,
  std,
  bake,
  V,
} from './parts.js'
const faces = [],
  hair = {},
  bodies = [],
  necks = []
export const bodyMaterial = (d) =>
  std(d.skinTone ?? 0xffffff, { map: bodies[d.skin], roughness: 0.685, side: T.DoubleSide })
export function bust(parent, d) {
  const female = d.skin !== 0 && d.skin !== 3
  const base = necks[+female].clone(),
    vtx = base.attributes.position
  // Fit the open top of the collar inside the neck under the jaw.
  for (let j = 0; j < vtx.count; j++) {
    const a = vtx.getX(j),
      y = vtx.getY(j),
      z = vtx.getZ(j)
    const u = smooth((y - 0.459) / 0.049)
    const r = Math.hypot(a, z + 0.006)
    const w = (female ? 0.04 : 0.051) / Math.max(0.008, r)
    const edge = smooth((Math.abs(a) - 0.053) / 0.066)
    vtx.setXYZ(
      j,
      a * (1 + u * (w - 1)) * (1 - 0.26 * edge),
      y + 0.043 * u - edge * 0.034 * smooth((y - 0.391) / 0.05),
      (z + 0.006) * (1 + u * (w - 1)) * (1 - 0.38 * edge - 0.23 * smooth((0.427 - y) / 0.07)) -
        0.006 -
        0.003 * u,
    )
  }
  base.computeVertexNormals()
  const skin = bodyMaterial(d)
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float ny;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ny=position.y;')
    shader.fragmentShader =
      'varying float ny;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb*=1.-.46*smoothstep(.44,.55,ny);',
      )
  }
  mesh(parent, base, skin)
  const shade = complexion(d).multiplyScalar(d.skin === 1 ? 0.58 : d.skin === 0 ? 0.46 : 0.87)
  const rows = [
    [0.417, 0.066],
    [0.456, 0.059],
    [0.48, 0.049],
    [0.506, 0.047],
    [0.538, 0.048],
    [0.558, 0.045],
    [0.578, 0.033],
  ]
  const geo = new T.LatheGeometry(
    rows.map(([y, r]) => new T.Vector2(r * (female ? 0.752 : 0.915), y)),
    36,
  )
  const v = geo.attributes.position
  const color = []
  for (let k = 0; k < v.count; k++) {
    let y = v.getY(k)
    const f = smooth((y - 0.448) / 0.096)
    v.setZ(k, v.getZ(k) * (female ? 1.103 : 1.028) - 0.001 - f * 0.013)
    color.push(
      ...shade
        .clone()
        .multiplyScalar(1.03 - 0.44 * f)
        .toArray(),
    )
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  mesh(parent, geo, std(0xffffff, { vertexColors: true, roughness: 0.69 }))
}
const eyeLevel = [-0.0024, -0.0006, -0.0008, -0.002, -0.001]
const lip = [0.0787, 0.0675, 0.0716, 0.0771, 0.0678]
const lipZ = [0.035, 0.039, 0.023, 0.027, 0.028]
const tones = [0x613726, 0x814c37, 0xd59b73, 0xc99270, 0xd69773]
const gold = metal(0xffc464),
  chrome = metal(0xe4e8f8)
export const complexion = (d) => new T.Color(tones[d.skin]).multiply(new T.Color(d.skinTone ?? 0xffffff))
const load = new T.TextureLoader()
async function surface(data, url) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(data.p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2))
  g.setIndex(data.i)
  g.computeVertexNormals()
  const map = await load.loadAsync(url)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return { g, map }
}
export async function loadFaces(data) {
  data.necks.forEach((v, i) => {
    const g = (necks[i] = new T.BufferGeometry())
    g.setAttribute('position', new T.Float32BufferAttribute(v.p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(v.uv, 2))
    g.setIndex(v.i)
    g.computeVertexNormals()
  })
  await Promise.all([
    ...data.skins.map(async (url, i) => {
      const tex = (bodies[i] = await load.loadAsync(url))
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 4
    }),
    ...data.heads.map(async (head, i) => {
      faces[i] = await surface(head, data.faces[i])
    }),
    ...data.hair.map(async (h) => {
      hair[h.name] = await surface(h.geometry, h.map)
    }),
  ])
}
// Rest-space masks keep pores, cosmetics, facial hair and brows anchored through the morphs.
function skinMaterial(d) {
  const m = std(d.skinTone ?? 0xffffff, { map: faces[d.skin].map, roughness: 0.595 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      lipLine: { value: lip[d.skin] },
      beard: { value: d.beard || 0 },
      powder: { value: d.makeup || 0 },
      spots: { value: d.freckle || 0 },
      browRaise: { value: ((d.id || 0) % 3) * 0.0015 },
    })
    s.vertexShader =
      'varying vec3 restPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrestPoint=position;')
    s.fragmentShader =
      `varying vec3 restPoint;
 uniform float lipLine,beard,powder,spots,browRaise;
 float pore(vec2 x){vec3 p=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 ` +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
 #include <map_fragment>
 float x=abs(restPoint.x),y=restPoint.y,z=restPoint.z;
 float front=smoothstep(-.046,.004,z), mouth=y+lipLine;
 vec2 st=restPoint.xy+vec2(z*.19,-z*.26);
 float scatter=pore(floor(st*1720.)),hairline=pore(floor(st*vec2(1680.,790.)));
 float visible=1.-smoothstep(.0006,.0027,fwidth(st.x)+fwidth(st.y));
 vec3 col=diffuseColor.rgb*(.974+.112*(scatter-.44)*visible);
 float t=clamp((x-.011)/.047,0.,1.);
 float mid=.015+browRaise+.0065*sin(t*3.87)+.0015*t;
 float width=.0035*(1.-.69*t)*(.72+.49*sin(3.1*t));
 float strand=pore(floor(vec2(1542.*(x-.5*y),392.*y)));
 float arch=(1.-smoothstep(.60,1.36,abs(y-mid)/width))*smoothstep(.009,.017,x)*(1.-smoothstep(.052,.061,x))*front;
 col=mix(col,vec3(.014,.007,.008),arch*(.756+.245*(strand-.55)*visible));
 float lidTrace= .004-.004*pow((x-.032)/.017,2.);
 float liner=(1.-smoothstep(.0004,.005,abs(y-lidTrace)))*smoothstep(.01,.02,x)*(1.-smoothstep(.038,.055,x))*front;
 col*=1.-liner*(.36+powder*.46);
 float lips=(1.-smoothstep(.68,1.04,length(vec2(x/.029,mouth/.012))))*front;
 col*=mix(vec3(1.),vec3(.87,.38,.46),lips*powder);
 float jaw=smoothstep(.053,.081,-y+x*.3)*smoothstep(-.102,-.033,z);
 float cheek=smoothstep(.046,.065,x+.34*(-mouth))*(1.-smoothstep(-.061,-.011,y));
 float stash=(1.-smoothstep(.004,.008,abs(mouth-.016+.35*x)))*(1.-smoothstep(.022,.035,x))*front;
 float fuzz=max(stash,max(cheek,jaw)*(1.-(1.-smoothstep(.78,1.11,length(vec2(x/.035,mouth/.015))))*front));
 col=mix(col,vec3(.014,.009,.009),clamp(fuzz*beard*(.83+(hairline-.5)*.58*visible),0.,.97));
 vec2 cell=(st*vec2(248.,238.));float dotSpot=pore(floor(cell));
 float freckles=(1.-smoothstep(.08,.27,length(fract(cell)-.5)))*smoothstep(.72,.99,dotSpot);
 col*=1.-.77*spots*front*freckles*(1.-smoothstep(.008,.024,abs(y+.022)));
 col*=.76+.24*smoothstep(-.16,-.103,y);
 // Warm cheek and lip undertones are local, not a skin-color preset.
 float cheekPlane=exp(-dot(vec2((x-.052)/.028,(y+.040)/.023),vec2((x-.052)/.028,(y+.040)/.023)))*front;
 float trough=exp(-pow((y+.015+.19*(x-.032))/.0048,2.))*smoothstep(.010,.025,x)*(1.-smoothstep(.045,.062,x))*front;
 float philtrum=exp(-pow((x-.005)/.0028,2.))*exp(-pow((mouth-.019)/.009,2.))*front;
 col*=vec3(1.+.065*cheekPlane,1.-.031*cheekPlane,1.-.025*cheekPlane)*(1.-.078*trough+.037*philtrum);
 float lipGrain=sin(st.x*1950.+sin(st.y*380.))*.5+.5;
 col*=1.+lips*visible*(lipGrain-.5)*.095;
 diffuseColor.rgb=col;`,
      )
  }
  const colorPass=m.onBeforeCompile
  m.onBeforeCompile=(s,r)=>{
    colorPass.call(m,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec2 zone=restPoint.xy;
      float noseOil=exp(-dot((zone-vec2(0.,-.030))/vec2(.019,.035),(zone-vec2(0.,-.030))/vec2(.019,.035)));
      float mouthSheen=exp(-dot((zone+vec2(0.,lipLine))/vec2(.028,.011),(zone+vec2(0.,lipLine))/vec2(.028,.011)));
      roughnessFactor=clamp(roughnessFactor+front*(.043*cheekPlane-.115*noseOil-.10*mouthSheen),.38,.78);`)
  }
  return m
}
function faceVariant(d) {
  return (
    [
      0.13, -0.28, 0.7, -0.2, -0.73, 0.48, -0.55, 0.31, 0.19, 0.58, -0.79, -0.41, -0.69, 0.72, 0.72,
      -0.49, 0.53,
    ][d.id] ?? 0
  )
}
function features(d) {
  const shape = faces[d.skin].g.clone(),
    attr = shape.attributes.position
  const variant = faceVariant(d)
  const open = attr.clone(),
    blink = attr.clone(),
    smile = attr.clone(),
    rounded = attr.clone(),
    wide = attr.clone(),
    brow = attr.clone(),
    accentBrow = attr.clone()
  for (let i = 0; i < attr.count; i++) {
    let x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i)
    const jaw = smooth((-y - 0.019) / 0.079) * smooth((z + 0.09) / 0.092)
    const nose =
      smooth((z - 0.021) / 0.022) * smooth(1 - abs(x) / 0.027) * smooth(1 - abs(y + 0.036) / 0.034)
    const collar = smooth((-y - 0.104) / 0.043) * smooth((0.013 - z) / 0.054)
    x *= 1 - 0.655 * collar
    z += (-0.077 - z) * collar * 0.78
    x *= 1 + variant * 0.17 * jaw
    z += variant * (jaw * 0.006 + nose * 0.01)
    y += variant * jaw * 0.004
    attr.setXYZ(i, x, y, z)
    const mouth = y - variant * jaw * 0.004 + lip[d.skin]
    const edge = smooth((z + 0.033) / 0.064) * smooth((0.063 - abs(x)) / 0.036)
    const lower = smooth((0.0008 - mouth) / 0.0019) * edge
    const chin = smooth((-mouth - 0.004) / 0.014)
    const gap = lower * (0.017 - 0.005 * chin)
    open.setXYZ(i, x * (1 - 0.026 * edge), y - gap, z - gap * 0.21)
    const offset = y - eyeLevel[d.skin]
    const lid =
      smooth((0.018 - abs(abs(x) - 0.032)) / 0.008) *
      smooth((z - 0.007) / 0.008) *
      smooth((0.016 - abs(offset)) / 0.009)
    const relax = (d.skin === 1 || d.skin === 4 ? 0.37 : 0.26) * lid * offset
    attr.setY(i, y - relax)
    open.setY(i, y - gap - relax)
    blink.setXYZ(i, x, y - lid * (offset + 0.001), z + 0.0012 * lid)
    const lips = edge * smooth(1 - abs(mouth) / 0.023)
    rounded.setXYZ(i, x * (1 - lips * 0.246), y - relax - mouth * lips * 0.076, z + 0.0078 * lips)
    wide.setXYZ(
      i,
      x * (1 + lips * 0.158),
      y - relax + 0.0024 * lips * smooth(abs(x) / 0.025),
      z - 0.002 * lips,
    )
    const lift =
      smooth(1 - abs(y - 0.017) / 0.023) *
      smooth(1 - abs(abs(x) - 0.032) / 0.039) *
      smooth((z + 0.015) / 0.026)
    brow.setXYZ(i, x, y - relax + 0.0047 * lift, z + 0.0013 * lift)
    const asym = lift * smooth((x * (d.id % 2 ? 1 : -1) + .004) / .02)
    accentBrow.setXYZ(i, x, y-relax+.009*asym, z+.0014*asym)
    const corner = smooth((0.018 - abs(abs(x) - 0.026)) / 0.018) * smooth(1 - abs(mouth) / 0.019) * edge
    smile.setXYZ(i, x + Math.sign(x) * corner * 0.0025, y + 0.004 * corner - relax, z)
  }
  shape.computeVertexNormals()
  shape.morphAttributes.position = [open, blink, smile, rounded, wide, brow, accentBrow]
  return shape
}
function eyes(g, d, face) {
  const iris = d.eyes || [0x432417, 0x523224, 0x301914, 0x603520, 0x47584b][d.skin]
  const sockets = []
  for (let s of [-1, 1]) {
    const pivot = group(g, s * 0.032, eyeLevel[d.skin], 0.0031)
    const sclera = std(d.skin === 0 || d.skin === 1 ? 0x947e73 : 0xb49e8e, { roughness: 0.53 })
    // Soft upper-lid occlusion leaves the white visible at the corners, instead of a bright bead.
    sclera.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 socketXY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsocketXY=position.xy;')
      shader.fragmentShader='varying vec2 socketXY;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.-.29*smoothstep(-.04,.82,socketXY.y)-.09*smoothstep(.52,.96,abs(socketXY.x));')
    }
    egg(pivot, sclera, 0, 0, 0, 0.0153, 0.0134, 0.01535)
    egg(pivot, 0x1f1715, 0, 0, 0.0144, 0.00686, 0.00686, 0.00175)
    egg(pivot, irisFinish(iris), 0, 0, 0.01525, 0.0058, 0.0058, 0.00121)
    egg(pivot, 0x090710, 0, 0, 0.01644, 0.00358, 0.00364, 0.00068)
    egg(pivot, 0xfaf4e9, -0.00192, 0.0015, 0.0171, 0.00078, 0.00078, 0.00044)
    egg(pivot, 0xc8d4e9, 0.00245, -0.00163, 0.01699, 0.00029)
    for (const obj of pivot.children) obj.userData.keep = true
    sockets.push(pivot)
  }
  const teeth = egg(g, enamelFinish(), 0, -lip[d.skin] - 0.003, lipZ[d.skin] - 0.004, 0.02, 0.005, 0.0038)
  const cavity = egg(g, 0x220d13, 0, -lip[d.skin] - 0.007, lipZ[d.skin] - 0.007, 0.024, 0.012, 0.005)
  teeth.userData.keep = cavity.userData.keep = true
  face.userData.animate = (t, amount, clock, speech, focus = 0, acting = null) => {
    const offset = clock + 0.567 * d.id
    const beat = ((offset % 3.43) + 3.43) % 3.43
    const blink = acting?.blink ?? (clock < 1 ? 0 : smooth(1 - abs(beat - (1.63 + 0.19 * sin(0.49 * clock + d.id))) / 0.108))
    const lid = blink + (acting?.lid || 0)
    const jaw = speech?.[0] ?? amount,
      variant = faceVariant(d)
    teeth.position.z = lipZ[d.skin] - 0.005 + variant * 0.0041
    cavity.position.z = lipZ[d.skin] - 0.008 + variant * 0.0041
    face.morphTargetInfluences[0] = jaw
    face.morphTargetInfluences[3] = speech?.[1] ?? 0.23 * amount
    face.morphTargetInfluences[4] = speech?.[2] ?? 0.19 * amount
    face.morphTargetInfluences[5] = 0.21 + 0.31 * jaw + 0.18 * sin(t * PI * 0.5 + d.id)
    cavity.scale.x =
      0.022 * (1 - 0.21 * face.morphTargetInfluences[3] + 0.13 * face.morphTargetInfluences[4])
    teeth.position.y = -lip[d.skin] - 0.0028 - 0.0017 * jaw + 0.0029 * variant
    face.morphTargetInfluences[6] = acting?.brow || 0
    face.morphTargetInfluences[1] = lid
    face.morphTargetInfluences[2] = sat(0.26 + 0.37 * (0.5 + 0.5 * sin(t * 1.618 + d.id)) + (acting?.smile || 0))
    teeth.visible = cavity.visible = jaw > 0.089
    // Brief fixations and a quick saccade as the gaze shifts between crowd sections.
    const tick = offset * 0.81
    const stop = Math.floor(tick)
    const turn = smooth((tick - stop) * 13)
    const target = (1 - turn) * sin(stop * 7.719) + turn * sin((stop + 1) * 7.719)
    for (let eye of sockets) {
      eye.rotation.y = focus + (acting ? acting.gazeX : 0.085 * target) + 0.018 * sin(offset * 1.2)
      eye.rotation.x = acting?.gazeY ?? (0.034 * sin(offset * 0.81))
      eye.scale.y = 0.956 - 0.805 * lid
    }
  }
}
// Scalp vertices stay pinned. Bobs, braids and ponytails travel further
// toward the ends. Curl geometry has a per-strand root-to-tip attribute.
function secondaryHair(mat, swing, locks = false) {
  const prior = mat.onBeforeCompile
  const key = mat.customProgramCacheKey()
  mat.customProgramCacheKey = () => key + '-hair-' + locks
  mat.onBeforeCompile = (s, renderer) => {
    prior.call(mat, s, renderer)
    s.uniforms.swing = { value: swing }
    const amount = locks
      ? 'curlTip*curlTip*.27'
      : 'smoothstep(.012,.29,.053-position.y)+.21*smoothstep(.16,.31,-position.z)'
    s.vertexShader =
      'uniform vec3 swing; varying vec3 lockPosition;' +
      (locks ? 'attribute float curlTip;' : '') +
      '\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      lockPosition=position; float loose=${amount};
      float edge=sin(position.x*39.+position.z*32.);
      transformed+=vec3(swing.x*(1.+.16*edge),swing.y*.54+abs(swing.x)*.26,swing.z*.73-.22*abs(swing.x))*loose;
    `,
      )
    // Directional satin glints follow the same moving locks, not screen coordinates.
    s.fragmentShader='varying vec3 lockPosition;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float arcDir=lockPosition.x+.26*lockPosition.y+.16*sin(12.*lockPosition.z)*lockPosition.y;
      float strandBand=.5+.5*cos(427.*arcDir+2.8*sin(45.*lockPosition.y));
      float hairLOD=1.-smoothstep(.0012,.0055,fwidth(arcDir));
      roughnessFactor=clamp(roughnessFactor+.068-(.11+.12*hairLOD)*strandBand,.33,.93);`).replace('#include <opaque_fragment>',`
      float hairRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);
      outgoingLight+=diffuseColor.rgb*(.095+.22*strandBand)*hairRim;
      #include <opaque_fragment>`)
  }
}
function curls(g, d, swing) {
  const small = d.id === 0,
    crop = d.id === 13
  const rand = rng(d.id * 3429 + 42)
  const base = new T.Color(d.tint)
  const tips = [],
    locks = [],
    colors = [],
    ids = []
  const ball = (u, v) => {
    if (crop) {
      const edge = 1.61 - 0.324 * Math.max(0, cos(u)) + 0.061 * cos(4 * u)
      const a = v * edge,
        r = 1 + 0.014 * sin(u * 23 + v * 5) - 0.081 * smooth((v - 0.69) / 0.31)
      return V(
        0.092 * r * sin(u) * sin(a),
        0.041 + 0.117 * r * cos(a),
        -0.084 + 0.118 * r * cos(u) * sin(a),
      )
    }
    const face = Math.max(0, cos(u)),
      rim = (small ? 1.72 : 2.13) - face * (small ? 0.54 : 1.03)
    const phi = v * rim + (small ? 0 : 0.34 * face * v * v)
    const r = (small ? 1 : 1.42) * (1 + 0.036 * sin(14 * u) * sin(v * 8) + 0.021 * cos(9 * v + 8 * u))
    return V(
      0.092 * r * sin(u) * sin(phi),
      0.048 + 0.098 * r * cos(phi),
      -0.078 + 0.114 * r * cos(u) * sin(phi),
    )
  }
  function strand(samples, radius, shade, metallic = false) {
    const start = locks.length / 3,
      n = samples.length
    const color = metallic ? new T.Color(0xffb647) : base.clone().multiplyScalar(shade)
    let normal = V(0.83, 0.54, 0.26).normalize()
    for (let i = 0; i < n; i++) {
      const tangent = samples[Math.min(i + 1, n - 1)]
        .clone()
        .sub(samples[Math.max(0, i - 1)])
        .normalize()
      const b = tangent.clone().cross(normal).normalize()
      normal = b.clone().cross(tangent).normalize()
      let width = radius * (metallic ? 1 : i === n - 1 ? 0.42 : 1 + 0.097 * sin(i * 3.26))
      for (let j = 0; j < 5; j++) {
        const theta = (j * TAU) / 5 + 0.44 * i
        const v = samples[i]
          .clone()
          .addScaledVector(b, cos(theta) * width)
          .addScaledVector(normal, sin(theta) * width)
        locks.push(...v.toArray())
        tips.push(metallic ? 0.75 + 0.09 * i : i / (n - 1))
        const f = 0.68 + rand() * 0.56
        colors.push(color.r * f, color.g * f, color.b * f)
        if (!i) continue
        const k = start + 5 * i,
          a = k + j,
          h = k + ((j + 1) % 5)
        ids.push(a - 5, h - 5, a, a, h - 5, h)
      }
    }
  }
  const amt = crop ? 1080 : small ? 126 : 2450
  for (let j = 0; j < amt; j++) {
    const u = j * 2.39996,
      v = Math.sqrt((j + 0.3) / amt)
    const point = ball(u, v)
    const len = small ? (0.031 + rand() * 0.077) * (0.64 + 0.36 * v) : crop ? 0.015 : 0.034
    const prev = point
      .clone()
      .sub(V(0, 0.028, -0.089))
      .normalize()
    const r = crop ? 0.00385 : small ? 0.0076 : 0.0055
    const t = rand() * TAU
    const line = Array.from({ length: small ? 13 : 8 }, (_, k) => {
      const f = k / (small ? 12 : 7)
      let pos = point.clone().addScaledVector(prev, small ? 0.014 + 0.036 * sin(PI * f) : 0.012 * f)
      pos.x += r * cos(k * 1.8 + t) * 0.64 + f * 0.005
      pos.y += r * sin(k * 1.8 + t) * 0.87 + len * (small ? -0.95 * f * f : 0.23 * sin(f * PI))
      pos.z += r * cos(k * 1.8 + t) * 0.88
      return pos
    })
    strand(line, r * (0.93 + rand() * 0.26), 0.46 + rand() * 1.28)
    if (small && j % 13 === 0) strand(line.slice(8, 11), r * 1.19, 1, true)
  }
  if (!small && !crop)
    for (let i = 0; i < 370; i++) {
      const a = rand() * PI * 2
      const x = 0.106 * sin(a),
        z = -0.085 + 0.111 * cos(a)
      const h = 0.082 - 0.055 * (1 - cos(a)) + 0.026 * rand()
      const size = rand() * 0.029 + 0.026
      strand(
        Array.from({ length: 12 }, (_, j) =>
          V(
            x + 0.008 * sin(j * 1.6) + (size * sin(a) * j) / 34,
            h + (size * j) / 12 + 0.009 * cos(j * 2),
            z + 0.006 * cos(j * 1.6) + (size * cos(a) * j) / 12,
          ),
        ),
        0.0058,
        0.64 + rand() * 0.67,
      )
    }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(locks, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geom.setIndex(ids)
  geom.computeVertexNormals()
  geom.setAttribute('curlTip', new T.Float32BufferAttribute(tips, 1))
  const hairMat = std(0xffffff, { vertexColors: true, roughness: 0.81, side: T.DoubleSide })
  secondaryHair(hairMat, swing, true)
  mesh(g, geom, hairMat)
  egg(
    g,
    d.tint,
    0,
    small ? 0.056 : 0.078,
    small ? -0.117 : -0.121,
    small || crop ? 0.096 : 0.136,
    crop ? 0.072 : small ? 0.09 : 0.094,
    small ? 0.096 : 0.092,
  )
  const baseGeo = new T.SphereGeometry(1, 58, 28, 0, TAU, 0, PI * 0.5)
  const attr = baseGeo.attributes.position
  for (let k = 0; k < attr.count; k++) {
    const x = attr.getX(k),
      y = attr.getY(k),
      z = attr.getZ(k)
    const p = ball(Math.atan2(x, z), (Math.acos(Math.max(-1, Math.min(1, y))) * 2) / PI)
    attr.setXYZ(k, p.x * 0.975, p.y - 0.003, p.z - 0.005)
  }
  baseGeo.computeVertexNormals()
  mesh(g, baseGeo, std(d.tint, { roughness: 0.94, side: T.DoubleSide }))
}
function highPony(g, d, swing) {
  const rand = rng(712 + d.id)
  const tails = group(g)
  // Gather the hair into a high knot with a cascade of separate locks.
  // Bake the highlights together, then apply the same spring as the scalp.
  for (let i = 0; i < 92; i++) {
    const angle = TAU * (i / 92),
      rise = 0.024 * rand(),
      drift = 0.045 * rand()
    const side = cos(angle),
      depth = sin(angle)
    const tint = new T.Color(d.tint).multiplyScalar(0.23 + 0.61 * rand())
    const q = rand()
    tube(
      tails,
      tint,
      [
        [side * 0.068, 0.093, -0.119 + depth * 0.064],
        [side * 0.033, 0.145, -0.147 + depth * 0.032],
        [side * 0.053, 0.17 + rise, -0.193 + depth * 0.047],
        [side * 0.072 + 0.029, 0.127 + rise, -0.243 + depth * 0.036],
        [side * 0.074 + 0.081, 0.029, -0.252 + depth * 0.053],
        [side * 0.039 + 0.126, -0.077 - drift, -0.219 + depth * 0.06],
        [side * 0.034 + 0.118 + q * 0.036, -0.16 - drift * 1.4, -0.16 + depth * 0.037],
        [side * 0.018 + 0.138 + q * 0.036, -0.195 - drift * 1.67, -0.154 + depth * 0.023],
      ],
      0.0032 + 0.0033 * q,
      28,
      5,
    )
  }
  bake(tails)
  tails.traverse((o) => {
    if (!o.isMesh) return
    o.material = o.material.clone()
    secondaryHair(o.material, swing)
  })
  for (let i = 0; i < 3; i++)
    torus(g, i === 1 ? gold : chrome, 0, 0.142 + i * 0.006, -0.145, 0.039, 0.003, 36).rotation.x =
      PI * 0.52
  // Fine swept ridges stay fixed to the crown.
  for (let j = -30; j <= 30; j++) {
    const f = j / 30
    const lift = 1 - f * f
    const shade = new T.Color(d.tint).multiplyScalar(0.16 + rand() * 0.63)
    tube(
      g,
      shade,
      [
        [f * 0.077, 0.038 + 0.031 * lift, 0.006 + 0.009 * lift - 0.039 * f * f],
        [f * 0.085, 0.052 + 0.061 * lift, -0.011 - 0.023 * f * f],
        [f * 0.078, 0.09 + 0.05 * lift, -0.051],
        [f * 0.06, 0.113 + 0.033 * lift, -0.099],
        [f * 0.029, 0.143, -0.146],
      ],
      0.0014 + 0.0018 * rand(),
      16,
      4,
    )
  }
}
function hairstyle(g, d, swing) {
  if (d.id === 0 || d.id === 5) {
    curls(g, d, swing)
    return
  }

  if (d.id === 13) curls(g, d, swing)
  const item = hair[d.hair]
  const factor = {
    afro01: 26,
    bob01: 11,
    bob02: 1.7,
    short04: 31,
    short01: 18,
    short02: 6,
    short03: 3,
    braid01: 4.7,
    long01: 4.4,
    ponytail01: 6,
  }[d.hair]
  const mat = std(d.tint, {
    map: item.map,
    side: T.DoubleSide,
    alphaTest: 0.35,
    roughness: 0.57,
    alphaToCoverage: false,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.dyeBoost = { value: factor }
    s.fragmentShader =
      'uniform float dyeBoost;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec4 sampleCut=texture2D(map,vMapUv);
    float lightness=dot(sampleCut.rgb,vec3(.33,.49,.18));
    diffuseColor.rgb*=.27+lightness*dyeBoost;
    diffuseColor.a*=sampleCut.a;
  `,
      )
  }
  secondaryHair(mat, swing)
  const cut = mesh(g, item.g, mat)
  const flyaways = looseFibers(cut,d)
  if (flyaways) secondaryHair(flyaways.material,swing)
  let volume = d.volume || 1
  cut.scale.set(1.038 * volume, 1.029 * volume, 1.046)
  cut.position.set(0, -0.0003, 0.004)
  if (d.hair === 'ponytail01') {
    cut.scale.x = 1.096
    cut.scale.z = 1.094
    cut.position.z = 0.012
    cut.position.y = d.id === 14 ? 0.002 : -0.004
    if (d.id === 1) highPony(g, d, swing)
    if (d.id === 14) {
      cut.scale.y = 1.099
      cut.position.z = 0.016
      // A high coiled bun with curved locks tied just above the ponytail.
      const seed = rng(63)
      egg(g, d.tint, 0, 0.136, -0.137, 0.069, 0.062, 0.065)
      for (let i = 0; i < 52; i++) {
        const theta = (i * TAU) / 52
        const length = 0.062 + seed() * 0.009
        const path = Array.from({ length: 12 }, (_, j) => {
          const a = theta + j * 0.105,
            phi = (j * PI) / 11
          return [
            length * sin(phi) * sin(a),
            0.137 + length * cos(phi),
            -0.137 + length * sin(phi) * cos(a),
          ]
        })
        tube(g, new T.Color(d.tint).multiplyScalar(0.61 + seed() * 0.95), path, 0.0049, 18, 5)
      }
      torus(g, chrome, 0, 0.108, -0.127, 0.061, 0.004, 48).rotation.x = PI / 2
    }
    const rand = rng(44)
    for (let s of [-1, 1])
      for (let j = 0; j < 15; j++) {
        const x = (0.06 + j * 0.0013) * s,
          z = 0.006 - 0.0021 * j
        const length = 0.083 + rand() * 0.068
        const h = rand() * 0.008
        tube(
          g,
          new T.Color(d.tint).multiplyScalar(0.52 + rand() * 0.63),
          [
            [x * 0.55, 0.092, z - 0.035],
            [x, 0.054 + h, z],
            [x + 0.008 * s, -0.014, z - 0.016],
            [x + 0.005 * s, -length * 0.55, z + 0.005],
            [x + 0.021 * s, -length, z - 0.013],
          ],
          0.0017,
          17,
          4,
        )
      }
  }
  if (d.hair === 'long01' || d.hair === 'braid01') {
    cut.scale.y = 0.938
    cut.position.y = 0.011
  }
  if (d.hair === 'afro01') {
    cut.position.z = 0.01
    if (volume > 1) cut.scale.z = 1.18
  }
  return cut
}
function headwear(g, d) {
  const q = group(g, 0, 0.005, -0.081)
  q.rotation.z = 0.061
  q.rotation.y = d.cap ? 0.16 : -0.08
  const shade = d.cap || d.beanie
  const dome = mesh(q, new T.SphereGeometry(1, 48, 16, 0, TAU, 0, PI * 0.52), shade, 0, 0.049, 0)
  dome.scale.set(0.102, 0.101, 0.132)
  dome.userData.fabric = true
  const band = cyl(q, shade, 0, 0.053, 0, 0.103, 0.049, 0.103, 48)
  band.scale.z = 1.25
  band.userData.fabric = true
  for (let k = 0; k < 6; k++) {
    const a = ((k + 0.5) * PI) / 3
    const pts = Array.from({ length: 11 }, (_, j) => {
      const b = 0.12 + 0.143 * j
      return [0.104 * sin(a) * sin(b), 0.052 + 0.099 * cos(b), 0.131 * cos(a) * sin(b)]
    })
    tube(q, new T.Color(shade).multiplyScalar(0.67), pts, 0.00134, 14, 5)
    if (d.cap) egg(q, 0x725439, ...pts[6], 0.0024)
  }
  if (d.cap) {
    const brim = egg(q, shade, 0, 0.029, 0.143, 0.096, 0.008, 0.086)
    brim.rotation.x = 0.097
    brim.userData.fabric = true
    const underside = egg(q, 0x3d2a20, 0, 0.026, 0.143, 0.094, 0.006, 0.085)
    underside.rotation.x = 0.097
    egg(q, shade, 0, 0.152, 0, 0.009, 0.005, 0.009)
  } else {
    const rim = cyl(q, shade, 0, 0.051, 0, 0.107, 0.064, 0.109, 48)
    rim.scale.z = 1.235
    rim.userData.fabric = true
    for (let k = 0; k < 104; k++) {
      const a = (k * TAU) / 104
      rod(
        q,
        shade,
        [0.108 * sin(a), 0.021, 0.135 * cos(a)],
        [0.107 * sin(a), 0.082, 0.132 * cos(a)],
        0.0016,
        0.0016,
        5,
      )
    }
  }
  const logo = canvas(160, 160, (c, w, h) => {
    c.font = '115px Anton'
    c.textAlign = 'center'
    c.fillStyle = d.cap ? '#29242b' : '#dcc5f9'
    c.fillText(d.name[0], 80, 127)
  })
  mesh(
    q,
    new T.PlaneGeometry(0.048, 0.054),
    std(0xffffff, { map: logo, alphaTest: 0.52 }),
    0,
    0.061,
    d.cap ? 0.132 : 0.138,
  )
}
function shades(g, d) {
  const frame = d.shade === 1 ? gold : chrome
  const lens = new T.MeshPhysicalMaterial({
    color: d.shade === 1 ? 0x321e25 : 0x27364a,
    metalness: 0.34,
    roughness: 0.15,
    transparent: true,
    opacity: 0.81,
    clearcoat: 0.73,
  })
  // The lenses pick up long strips and dots from the lighting grid.
  lens.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      vec2 rig=vec2(ray.x+.23*ray.y,ray.y-.25*ray.x);
      float strip=pow(.5+.5*cos(39.*rig.y+1.8*sin(8.*rig.x)),10.);
      float lamp=pow(.5+.5*cos(69.*rig.x),8.);
      outgoingLight+=vec3(.26,.39,.54)*strip*(.22+.65*lamp)*smoothstep(.023,.59,rig.y+.15);
      outgoingLight+=vec3(.41,.23,.084)*(.07+.24*lamp)*smoothstep(.53,.84,abs(rig.x));
      #include <opaque_fragment>
    `,
    )
  }
  for (let s of [-1, 1]) {
    const q = group(g, 0.036 * s, -0.001, 0.036)
    q.rotation.y = 0.271 * s
    const pts = Array.from({ length: 40 }, (_, j) => {
      const a = (j * TAU) / 40,
        shaped = (x) => Math.sign(x) * Math.pow(Math.abs(x), d.shade === 1 ? 0.78 : 0.52)
      return [shaped(cos(a)) * 0.0325, (0.023 + 0.002 * cos(a) * s) * shaped(sin(a)), 0]
    })
    tube(q, frame, pts, 0.00158, 44, 6, true)
    const geo = new T.ShapeGeometry(new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))))
    mesh(q, geo, lens)
    box(q, frame, 0.031 * s, 0.006, 0.001, 0.009, 0.004, 0.0025)
    rod(g, frame, [0.068 * s, 0.006, 0.026], [0.086 * s, 0.005, -0.082], 0.002)
    rod(g, 0x2b1914, [0.086 * s, 0.005, -0.082], [0.086 * s, -0.017, -0.104], 0.0027)
  }
  tube(
    g,
    frame,
    [
      [-0.009, 0.005, 0.043],
      [0, 0.007, 0.046],
      [0.009, 0.005, 0.043],
    ],
    0.0019,
  )
}
export function head(p, d) {
  const g = group(p, 0, 0.137, 0.069)
  const face = mesh(g, features(d), skinMaterial(d))
  face.updateMorphTargets()
  eyes(g, d, face)
  face.userData.hairSwing = V()
  hairstyle(g, d, face.userData.hairSwing)
  if (d.cap || d.beanie) headwear(g, d)
  if (d.id !== 16) inEar(g,d)
  const lenses = group(g)
  shades(lenses, { ...d, shade: d.shade || 1 + (d.id % 2) })
  lenses.traverse((o) => (o.userData.keep = true))
  lenses.visible = !!d.shade
  face.userData.shades = lenses
  const earrings = []
  if (d.ear)
    for (const s of [-1, 1]) {
      const e = group(g, s * 0.081, -0.042, -0.071)
      earrings.push(e)
      egg(e, chrome, 0, 0, 0, 0.0049)
      if (d.ear === 2) torus(e, gold, 0, -0.026, 0, 0.026, 0.00186, 34).rotation.y = s * 0.73
      if (d.ear === 3) {
        rod(e, chrome, [0, 0, 0], [0, -0.027, 0], 0.0011)
        const crystal = mesh(e, new T.OctahedronGeometry(0.008), metal(d.accent), 0, -0.034, 0)
        crystal.scale.y = 1.65
      }
    }
  if (d.mole) egg(g, 0x341d17, 0.039, -0.025, 0.023, 0.00143)
  for (const e of earrings) e.traverse((o) => (o.userData.keep = true))
  face.userData.earrings = earrings
  bake(g)
  return face
}
