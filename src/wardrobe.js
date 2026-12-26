import { bodyMaterial } from './faces.js'
import * as T from 'three'
import { V, canvas } from './parts.js'
import { handShapes } from './hands.js'
import {gripProfile,poseDigits,assignHandWeights,morphNormals,handBind,applyHandBone,propSocket,contactPath} from './prop-grip.js'
import { embroidery, shoeFinish } from './tour-detail.js'
let models, shoes
const footwear = {}
const loader = new T.TextureLoader()
async function texture(url, color = false) {
  if (!url) return null
  const map = await loader.loadAsync(url)
  if (color) map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
function geometry(src, noHand = false, armLimit = 0, part = -1) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(src.pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(src.uv, 2))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(src.bones, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(src.weights, 4))
  geo.setAttribute('panel', new T.Float32BufferAttribute(src.panels, 1))
  let ids = src.indices
  if (noHand) {
    ids = []
    for (let i = 0; i < src.indices.length; i += 3) {
      const t = src.indices.slice(i, i + 3)
      if (t.every((j) => src.pos[j * 3 + 2] < armLimit || (noHand !== 2 && src.pos[j * 3] > 0)))
        ids.push(...t)
    }
  }
  if (part >= 0) {
    ids = []
    for (let i = 0; i < src.indices.length; i += 3) {
      const tri = src.indices.slice(i, i + 3)
      if (src.panels[tri[0]] === part) ids.push(...tri)
    }
  }
  geo.setIndex(ids)
  geo.computeVertexNormals()
  return geo
}
// Split the dancers' wrist vertices from the forearm. Feather the join across
// the wrist crease to keep the original skin continuous on flexion.
function hands(rig) {
  const geo = geometry(rig.arms)
  const { position: p, skinIndex: index, skinWeight: weight } = geo.attributes
  const e = V(...rig.joints[1]),
    w = V(...rig.joints[2]),
    axis = w.clone().sub(e).normalize()
  const tmp = V()
  for (let j = 0; j < p.count; j++) {
    tmp.set(Math.abs(p.getX(j)), p.getY(j), p.getZ(j)).sub(w)
    const blend = T.MathUtils.smoothstep(tmp.dot(axis), -0.018, 0.034)
    if (!blend) continue
    const right = p.getX(j) > 0
    index.setXYZW(j, right ? 7 : 2, right ? 12 : 11, 0, 0)
    weight.setXYZW(j, 1 - blend, blend, 0, 0)
  }
  return handShapes(geo, rig.joints[2], false)
}
function heldArms(rig,mc,profile) {
  const geo=geometry(rig.arms)
  assignHandWeights(geo,rig)
  poseDigits(geo.attributes.position,profile,-1,'mic')
  if(mc)poseDigits(geo.attributes.position,profile,1,'card')
  geo.computeVertexNormals()
  if(!mc){
    handShapes(geo,rig.joints[2],true)
    const award=geo.attributes.position.clone()
    poseDigits(award,profile,1,'cup')
    geo.morphAttributes.position.push(award);geo.morphAttributes.normal.push(morphNormals(geo,award))
  }
  return geo
}
export async function loadWardrobe(data) {
  shoes = await texture(data.shoe, true)
  await Promise.all(
    data.footwear.map(async ({ num, pairs, image }) => {
      footwear[num] = { meshes: pairs.map((p) => geometry(p)), map: await texture(image, true) }
    }),
  )
  models = await Promise.all(
    data.suits.map(async ({ rig, map, normal, ao }, i) => {
      const [albedo, bump, shade] = await Promise.all([texture(map, true), texture(normal), texture(ao)])
      // Recess upper arms inside the shoulder seam. The same taper applies to both wrists.
      const [shoulder, elbow] = rig.joints.map((v) => V(...v)),
        axis = elbow.clone().sub(shoulder)
      for (let j = 0; j < rig.arms.pos.length; j += 3) {
        const a = rig.arms.pos,
          sign = Math.sign(a[j]),
          p = V(Math.abs(a[j]), a[j + 1], a[j + 2])
        const w = p.clone().sub(shoulder).dot(axis) / axis.lengthSq()
        if (w > 0.91) continue
        const factor = T.MathUtils.smoothstep(w, 0.41, 0.91)
        p.lerp(shoulder.clone().addScaledVector(axis, w), 0.166 * (1 - factor))
        a[j] = p.x * sign
        a[j + 1] = p.y
        a[j + 2] = p.z
      }
      const profile=gripProfile(rig.joints[2])
      return {
        profile, micBind:handBind(profile,'mic',-1),cardBind:handBind(profile,'card',1),cupBind:handBind(profile,'cup',1),
        joints: rig.joints.map((v) => V(...v)),
        albedo,
        bump,
        shade,
        clothes: geometry(rig.outfit, false, 0, rig.name === 'female_elegantsuit01' ? 1 : -1),
        jeans: rig.name === 'female_casualsuit01' ? geometry(rig.outfit, false, 0, 0) : null,
        shoes: geometry(rig.boots),
        arms: hands(rig),
        booth: i === 5 ? heldArms(rig,true,profile) : null,
        grip: heldArms(rig,false,profile),
        waist: rig.waist ? geometry(rig.waist) : null,
      }
    }),
  )
}
// Retarget each sleeve and trouser leg from its authored A-pose into a shared set of IK joints.
const axis = V(),
  a = V(),
  b = V(),
  q = new T.Quaternion(),
  move = new T.Matrix4(),
  factor = new T.Matrix4()
function alignBone(bone, start, end, from, to) {
  a.subVectors(end, start)
  b.subVectors(to, from)
  const stretch = b.length() / a.length()
  a.normalize()
  b.normalize()
  q.setFromUnitVectors(a, b)
  factor.makeScale(1, 1, 1)
  const ar = a.toArray()
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) factor.elements[4 * i + j] += (stretch - 1) * ar[i] * ar[j]
  bone.matrix.makeRotationFromQuaternion(q).multiply(factor)
  bone.matrix.setPosition(axis.copy(start).applyMatrix4(bone.matrix).negate().add(from))
  bone.matrixWorldNeedsUpdate = true
}
const prints = new Map()
function artwork(person, fit) {
  const { trim, detail } = fit
  const name = person.name.toUpperCase()
  const key = [name, trim, detail].join('/')
  if (prints.has(key)) return prints.get(key)
  const texture = canvas(512, 384, (g, w, h) => {
    if (!detail) return
    g.textAlign = 'center'
    g.fillStyle = g.strokeStyle = '#ffffff'
    g.lineWidth = 6
    g.translate(256, 188)
    if (person.dancer) {
      g.transform(1, 0, -0.16, 1, 0, 0)
      g.font = '900 38px Inter'
      g.fillText(name, 0, -93)
      g.font = '199px Anton'
      g.fillText('0' + person.dancer, 0, 106)
      for (let j = -2; j <= 2; j++) g.fillRect(j * 36 - 14, 135, 26, 12)
    } else if (detail === 1) {
      g.beginPath()
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5 - Math.PI / 2,
          r = j % 2 ? 49 : 119
        g.lineTo(r * Math.cos(a), r * Math.sin(a))
      }
      g.closePath()
      g.stroke()
      g.font = '900 32px Inter'
      g.fillText('C Y P H E R', 0, 166)
    } else if (detail === 2) {
      g.transform(1, -0.12, -0.18, 1, 0, 0)
      g.font = '137px Anton'
      g.fillText(name, 0, 41, 425)
      g.fillRect(-201, 63, 402, 9)
      g.font = '700 24px Inter'
      g.fillText('WORLD TOUR   •   LIVE', 0, 114, 380)
    } else if (detail === 3) {
      g.font = '800 46px Inter'
      g.fillText(name, 0, -99, 363)
      g.font = '222px Anton'
      g.lineWidth = 9
      g.strokeText(String(16 + (person.id || 0) * 3), 0, 125)
    } else {
      for (let i = -5; i <= 5; i++)
        g.fillRect(29 * i - 10, -41 * Math.cos(i * 0.69) - 72, 19, 132 + 82 * Math.cos(i * 0.69))
      g.font = '900 34px Inter'
      g.fillText('S T E R E O', 0, 169)
    }
  })
  prints.set(key, texture)
  return texture
}
function garmentMaterial(model, person, fit) {
  const { style, top, leg, trim } = fit
  const m = new T.MeshStandardMaterial({
    map: model.albedo,
    normalMap: model.bump,
    normalScale: new T.Vector2(0.89, 0.89),
    aoMap: model.shade,
    aoMapIntensity: 0.92,
    side: T.DoubleSide,
    roughness: [0.44, 0.79, 0.63, 0.72, 0.65, 0.52, 0.74, 0.51, 0.53, 0.7][style],
  })
  const art = artwork(person, fit)
  const dyes = (m.userData.dyes = {
    jacket: { value: new T.Color(top) },
    denim: { value: new T.Color(leg) },
    piping: { value: new T.Color(trim) },
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      ...dyes,
      momentum: (m.userData.sway = { value: V() }),
      company: { value: person.dancer || 0 },
      printInk: { value: art },
      tourPatch: { value: embroidery(person) },
      cut: { value: style },
      gain: { value: [5.74, 1.6, 2.05, 2.1, 4, 3.6, 2.3, 3.23, 3.7, 2.31][style] },
    })
    s.vertexShader =
      'uniform vec3 momentum; attribute float panel;varying float clothPanel;varying vec3 textile;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
           clothPanel=panel;textile=position;
           float hem=panel*(1.-smoothstep(.08,.33,position.y))*smoothstep(-.16,-.07,position.y);
           hem*=1.-smoothstep(.16,.26,abs(position.x));
           float fold=sin(position.x*87.+position.y*15.);
           transformed.x+=.087*hem*momentum.x;
           transformed.z+=hem*sign(position.z)*(.002+.075*abs(momentum.y)+.045*abs(momentum.x))*(1.+.54*fold);
           transformed.y+=hem*momentum.y*.119;
           `,
      )
    s.fragmentShader =
      'varying float clothPanel;varying vec3 textile;uniform vec3 jacket,denim,piping;uniform float gain,cut,company;uniform sampler2D printInk,tourPatch;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
  #include <map_fragment>
  vec3 raw=diffuseColor.rgb;
  float tone=dot(raw,vec3(.26,.55,.19));
  float x=abs(textile.x),y=textile.y,z=textile.z;
  float lightness=.042+gain*(.48*tone+.52*max(raw.b,raw.r));
  vec3 cotton=jacket*lightness;
  vec3 jeans=denim*(.073+2.71*tone);
  float topMask=clothPanel;
  float seam=0.;
  float sleeve=smoothstep(.194,.245,x);
  if(cut==0.){
    cotton=mix(cotton,cotton*.61+.016,sleeve*.72);
    seam=(1.-smoothstep(.002,.004,abs(x-.006)))*step(.095,z);
    seam+=sleeve*step(.378,x)*(1.-smoothstep(.0009,.0037,abs(y-.102)));
  }else if(cut==1.||cut==2.||cut==3.||cut==9.){
    float sleeveBand=abs(y+.36*(x-.277)-.31);
    seam=sleeve*(1.-smoothstep(.003,.005,abs(sleeveBand-.025)));
    cotton=mix(cotton,piping*lightness*.84,.82*sleeve*step(.5,cut)*step(cut,1.5));
    if(cut==2.||cut==9.)jeans=mix(jeans,piping*(.18+tone),(1.-smoothstep(.012,.03,abs(z+.014)))*step(.121,x));
  }else if(cut==4.){
    topMask=smoothstep(.016,.026,y);
    seam=(1.-smoothstep(.001,.004,x))*step(.08,z);
    cotton=mix(cotton,vec3(.081,.073,.096)*lightness,smoothstep(.30,.32,y)*sleeve);
  }else if(cut==5.){
    cotton=raw*(jacket*7.+.23);
    cotton=mix(cotton,raw*1.22,smoothstep(.139,.33,tone));
    float knot=1.-smoothstep(.018,.024,x);
    float tie=knot*smoothstep(.11,.20,y)*(1.-smoothstep(.425,.457,y))*step(.08,z);
    cotton=mix(cotton,piping*(.16+tone*2.6),tie*.86);
    jeans=raw*(denim*4.+.84);
  }else if(cut==6.){
    topMask=1.-smoothstep(.012,.064,raw.b-raw.r);
    cotton=jacket*(.11+tone*.99); jeans=denim*(.13+tone*2.);
    seam=step(.119,y)*step(.06,z)*(1.-smoothstep(.002,.004,abs(x-.11)));
    if(y<.117)topMask=0.;
  }else if(cut==7.||cut==8.){
    float stripe=pow(.5+.5*cos(textile.x*371.),9.);
    cotton=mix(cotton,piping*(.1+tone),.28*stripe);
    seam=.54*(1.-smoothstep(.002,.004,x))*step(.08,z);
  }
  if(company>.5){
    // Double ribbon, stitched piping and contrast side panels on the six crew uniforms.
    float front=smoothstep(.018,.117,abs(z));
    float shoulder=abs(y+.24*x-.438);
    float chevron=1.-smoothstep(.006,.009,abs(shoulder-.016));
    float stripe=1.-smoothstep(.002,.0039,abs(shoulder-.03));
    cotton=mix(cotton,piping*(.32+.82*lightness),.77*max(chevron,stripe)*max(sleeve,front));
    float outer=smoothstep(.143,.179,x)*(1.-smoothstep(.029,.054,abs(z+.005)));
    float rail=1.-smoothstep(.004,.009,abs(abs(z+.006)-.023));
    jeans=mix(jeans,piping*(.19+tone*1.18),outer*(.11+.85*rail));
    float rib=abs(y+.63*x-.391);
    cotton=mix(cotton,piping*(.33+lightness),sleeve*(1.-smoothstep(.006,.009,rib)));
  }
  float seamAA=max(.0006,fwidth(y));
  float thread=.5+.5*sin(837.*y);
  float edge=(1.-smoothstep(.001,.002+seamAA,abs(z-.001)))*smoothstep(.112,.173,x);
  jeans*=1.-.23*edge;
  jeans+=edge*thread*(.016+.037*piping);
  // The ribbed binding, reflective tabs and zipper teeth use rest-space
  // coordinates so they move with the sleeve and front panel.
  if(cut==0.||cut==4.||cut==2.){
    float chest=smoothstep(.041,.117,z)*(1.-smoothstep(.155,.194,x));
    float zipper=chest*(1.-smoothstep(.002,.004+seamAA,x));
    cotton=mix(cotton,vec3(.062,.047,.033)+vec3(.39,.34,.28)*thread,zipper);
    float top=.368-.41*(x-.206);
    float ribbon=(1.-smoothstep(.004,.006+seamAA,abs(abs(y-top)-.011)))*sleeve*smoothstep(.23,.257,x)*(1.-smoothstep(.37,.39,x));
    cotton=mix(cotton,piping*(.44+lightness),ribbon*.74);
    float hem=(1.-smoothstep(.01,.02+seamAA,abs(y-.026)))*chest;
    cotton*=1.-hem*(.14+.08*sin(x*660.));
  }
  cotton=mix(cotton,piping*(.31+.65*lightness),min(1.,seam));
  bool smallPrint=cut==0.||cut==4.;
  vec2 uvMark=smallPrint?vec2((textile.x-.103)/.114,(y-.321)/.09):vec2(textile.x/.308,(y-.314)/.211);
  if(cut==2.)uvMark=vec2(textile.x/.266,(y-.343)/.139);
  vec4 ink=texture2D(printInk,clamp(uvMark+.5,0.,1.));
  cotton=mix(cotton,ink.rgb*piping*(.34+.61*lightness),ink.a*smoothstep(.04,.096,z)*step(max(abs(uvMark.x),abs(uvMark.y)),.5));
  // A stitched tour insignia on the opposite chest, seated in the existing cloth.
  vec2 badgeUV=(textile.xy-vec2(-.103,.278))/vec2(.082,.089)+.5;
  vec4 badge=texture2D(tourPatch,clamp(badgeUV,0.,1.));
  float facing=smoothstep(.045,.099,z)*step(max(abs(badgeUV.x-.5),abs(badgeUV.y-.5)),.5);
  vec3 threadBase=mix(jacket*.29+vec3(.010),piping*(.49+.34*lightness)+vec3(.06),badge.r);
  cotton=mix(cotton,threadBase,badge.a*facing*.95);
  // Individual double-needle bends catch light on trouser pockets and shoulders.
  float pocketDepth=y+.385*(x-.105)+.040;
  float pocketSpan=smoothstep(.065,.088,x)*(1.-smoothstep(.173,.186,x))*smoothstep(.026,.086,z);
  float pocketRidge=1.-smoothstep(.0015,.0038+seamAA,abs(abs(pocketDepth)-.0047));
  float stitches=.53+.47*smoothstep(-.5,.3,sin(785.*x+272.*y));
  jeans=mix(jeans,jeans*1.22+piping*.075,pocketSpan*pocketRidge*stitches);
  float yoke=y-(.383-.32*(x-.14));
  float shoulderSeam=(1.-smoothstep(.0016,.0036+seamAA,abs(abs(yoke)-.005)))*smoothstep(.14,.2,x)*(1.-smoothstep(.275,.32,x));
  cotton=mix(cotton,cotton*.66+piping*.12,shoulderSeam*(.65+.35*stitches));
  vec3 h=fract(floor(textile*1300.)*vec3(.1031,.103,.0973));h+=dot(h,h.yxz+33.33);
  float grain=fract((h.x+h.y)*h.z)-.5;
  float weave=sin(y*1840.+x*1570.+z*1970.)*cos(y*2190.-x*2000.);
  float attenuation=1.-smoothstep(.001,.009,length(fwidth(textile)));
  diffuseColor.rgb=mix(jeans,cotton,topMask)*(.994+attenuation*(.139*grain+.074*weave));
  `,
      )
  }
  const dyePass=m.onBeforeCompile
  m.onBeforeCompile=(s,r)=>{
    dyePass.call(m,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      // Raised satin thread, matte patch borders and softer denim have different highlights.
      float raised=badge.a*facing*topMask;
      float worn=stitches*pocketRidge*pocketSpan*(1.-topMask);
      roughnessFactor=clamp(roughnessFactor+raised*(.16-.23*badge.r)-.105*worn+.05*(.5-weave)*attenuation,.28,.94);`)
  }
  return m
}
export function dress(root, torso, limbs, d, i, lead, skin) {
  const bones = Array.from({ length: 13 }, () => {
    const bone = new T.Bone()
    bone.matrixAutoUpdate = false
    root.add(bone)
    return bone
  })
  const skeleton = new T.Skeleton(
    bones,
    bones.map(() => new T.Matrix4()),
  )
  const sets = []
  let current = -1
  const skinMat = bodyMaterial(d)
  function build(fit) {
    const { style } = fit
    const model = models[style]
    const group = new T.Group()
    root.add(group)
    function bind(geom, mat) {
      const obj = new T.SkinnedMesh(geom, mat)
      obj.frustumCulled = false
      obj.bind(skeleton, new T.Matrix4())
      group.add(obj)
      obj.layers.enable(1)
      obj.receiveShadow = obj.castShadow = true
      return obj
    }
    bind(model.clothes, garmentMaterial(model, d, fit))
    const shoeId = [3, 5, 5, 6, 3, 4, 1, 4, 3, 5][style]
    const custom = footwear[shoeId]
    const shoe = custom ? custom.meshes[[2, 3, 8, 9].includes(style) ? 1 : 0] : model.shoes
    bind(
      shoe,
      shoeFinish(new T.MeshStandardMaterial({
        map: custom?.map || shoes,
        color: lead ? 0xffffff : 0xe7e6eb,
        roughness: shoeId === 4 ? 0.31 : shoeId === 3 ? 0.46 : 0.66,
        side: T.DoubleSide,
      })),
    )
    if (style === 8) bind(models[3].jeans, garmentMaterial(models[3], d, fit))
    const hands = bind(d.id === 16 && lead ? model.booth : lead ? model.grip : model.arms, skinMat)
    if (model.waist) bind(model.waist, skinMat)
    const rest = limbs.map((l) => model.joints.map((p) => V(l.s * p.x, p.y, p.z)))
    return { group, rest, hands,model }
  }
  return (fit = 0, colors) => {
    if (!lead) fit = 0
    if (current !== fit) {
      if (current >= 0) sets[current].group.visible = false
      if (!sets[fit]) sets[fit] = build(d.fits[fit])
      sets[fit].group.visible = true
      current = fit
      root.userData.accessories(fit)
      if(lead){
        const profile=sets[fit].model.profile
        const hand=limbs[0].palm,prop=hand.userData.prop
        hand.userData.socket=propSocket(profile,'mic')
        if(prop)prop.position.copy(hand.userData.socket).y+=.021
        for(const [j,ring] of (hand.userData.rings||[]).entries()){
          const n=j+2,t=.23,p=contactPath(profile,'mic',n,t)
          ring.position.copy(p);ring.quaternion.setFromUnitVectors(V(0,0,1),contactPath(profile,'mic',n,t+.013).sub(p).normalize())
        }
        const other=limbs[1].palm
        if(d.id===16&&other.userData.prop)other.userData.prop.position.copy(propSocket(profile,'card'))
        other.userData.cupSocket=propSocket(profile,'cup')
      }
    }
    const outfit = sets[current]
    if (colors && outfit.colors !== colors) {
      for (const mesh of outfit.group.children) {
        const tint = mesh.material.userData.dyes
        if (!tint) continue
        tint.jacket.value.setHex(colors.top)
        tint.denim.value.setHex(colors.leg)
        tint.piping.value.setHex(colors.trim)
      }
      outfit.colors = colors
    }
    if (root.userData.fabricSwing)
      for (const obj of outfit.group.children) {
        obj.material.userData.sway?.value.copy(root.userData.fabricSwing)
      }
    const { rest, hands,model } = outfit
    const trophy=lead && !!root.userData.holdCup && d.id!==16
    if (hands.morphTargetInfluences && root.userData.gesture) {
      for (let j = 0; j < 3; j++) hands.morphTargetInfluences[j] = trophy?0:root.userData.gesture[j]
    }
    if(lead && hands.morphTargetInfluences?.length===4)hands.morphTargetInfluences[3]=trophy?1:0
    torso.updateMatrix()
    bones[0].matrix.copy(torso.matrix)
    bones[0].matrixWorldNeedsUpdate = true
    for (let j = 0; j < 2; j++) {
      const l = limbs[j],
        id = 1 + 5 * j
      const [s, e, w, h, k, f] = rest[j]
      alignBone(bones[id], s, e, l.upper.position, l.lower.position)
      alignBone(bones[id + 1], e, w, l.lower.position, l.palm.position)
      alignBone(bones[id + 2], h, k, l.thigh.position, l.shin.position)
      alignBone(bones[id + 3], k, f, l.shin.position, l.foot.position)
      if(lead){
        const bone=bones[11+j]
        if(j===0 || d.id===16 || trophy){
          const q=j===0?model.micBind:d.id===16?model.cardBind:model.cupBind
          applyHandBone(bone,q,l.palm.position,l.palm.quaternion,w)
        }else{
          bone.matrix.copy(bones[id+1].matrix);bone.matrixWorldNeedsUpdate=true
        }
      }else {
        const hand = bones[11 + j]
        const axis = w.clone().sub(e).normalize()
        const dir = l.palm.position.clone().sub(l.lower.position).normalize()
        const orientation = new T.Quaternion().setFromUnitVectors(axis, dir)
        const bend = V(-dir.z, 0, dir.x)
        if (bend.lengthSq() < 0.003) bend.set(1, 0, 0)
        else bend.normalize()
        const twist = new T.Quaternion().setFromAxisAngle(dir, l.roll || 0)
        orientation.premultiply(twist)
        orientation.premultiply(twist.setFromAxisAngle(bend, l.flex || 0))
        if (l.contact > 0) {
          const floor = new T.Quaternion().setFromUnitVectors(axis, V(l.s * 0.31, 0, 1).normalize())
          orientation.slerp(floor, l.contact)
        }
        hand.matrix.makeRotationFromQuaternion(orientation).scale(V(1.13, 1.13, 1.13))
        hand.matrix.setPosition(l.palm.position.clone().sub(w.clone().applyMatrix4(hand.matrix)))
        hand.matrixWorldNeedsUpdate = true
      }
      const boot = bones[id + 4]
      boot.matrix.makeRotationFromQuaternion(l.foot.quaternion)
      boot.matrix.setPosition(
        axis.copy(f).applyQuaternion(l.foot.quaternion).negate().add(l.foot.position),
      )
      boot.matrixWorldNeedsUpdate = true
    }
  }
}
