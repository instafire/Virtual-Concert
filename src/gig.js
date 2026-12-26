import { shoeContact } from './presence.js'
import { hall } from './hall.js'
import { fountains, productionFX } from './pyrotechnics.js'
import * as T from 'three'
import {
  V,
  PI,
  TAU,
  sin,
  cos,
  abs,
  max,
  min,
  sat,
  rng,
  mesh,
  group,
  box,
  egg,
  bake,
  glow,
  rod,
  cyl,
  torus,
  metal,
  basic,
  sheet,
  glowMap,
  randomCloud,
} from './parts.js'
export const looks = ['Ember', 'Hot pink', 'Gold rush', 'Glacier', 'Ultraviolet', 'Aurora', 'Midnight']
export const colors = [
  [0xff3707, 0xff9224],
  [0xff1687, 0x963bff],
  [0xff921d, 0xffdd86],
  [0x00d9ff, 0x335aff],
  [0x8e35ff, 0x5650ff],
  [0x04e6cd, 0xfc286f],
  [0x335cff, 0xff990a],
].map((a) => a.map((i) => new T.Color(i)))
const coal = 0x12121c,
  steel = metal(0x525462)
function beam(parent, x, y, z, r, len, kind, s, rank) {
  const p = group(parent, x, y, z)
  const base = group(p)
  cyl(base, coal, 0, -0.18, 0, 0.186, 0.28, 0.192, 16)
  cyl(base, steel, 0, -0.04, 0, 0.167, 0.062)
  for (let i of [-1, 1]) box(base, coal, 0.197 * i, -0.292, 0, 0.041, 0.29, 0.156)
  for (let j = 0; j < 3; j++) cyl(base, steel, 0, -0.18 - 0.048 * j, 0, 0.193, 0.013)
  bake(base)
  const eye = basic(0xffffff)
  cyl(p, eye, 0, 0, 0, 0.13, 0.026)
  const flare = glow(p, 0, 0.092, 0, kind === 0 ? 1.91 : 1.34, 0xffffff, 0.97)
  const light = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { col: { value: new T.Color() }, opacity: { value: 1 } },
    vertexShader: `varying float h; varying vec3 n; varying vec3 v;
  void main(){
   vec4 pos=modelViewMatrix*vec4(position,1.);
   v=-pos.xyz;n=normalMatrix*normal;h=uv.y;
   gl_Position=projectionMatrix*pos;
  }`,
    fragmentShader: `uniform vec3 col;uniform float opacity;varying vec3 v;varying vec3 n;varying float h;
  void main(){
   float w=pow(abs(dot(normalize(n),normalize(v))),1.6);
   float a=w*pow(max(1.-h,0.),1.46)*(.41+.59*exp(-h*9.));
   gl_FragColor=vec4(col*opacity*a,1.);
   #include <colorspace_fragment>
  }`,
  })
  light.forceSinglePass = true
  mesh(p, new T.CylinderGeometry(r, 0.115, len, 36, 1, true), light, 0, len * 0.5 + 0.025, 0)
  return function (t, pulse, a, b, battle) {
    const i = rank,
      f = t * 0.475 + i * 1.663
    let dir
    if (kind === 0) dir = V(s * (-x * s * 0.087 + 0.32 * sin(f)), -1, 0.56 + 0.25 * cos(f))
    if (kind === 1) dir = V(s * (0.335 * (i - 1) - 0.15 + 0.321 * sin(f)), 1, 0.233 + 0.195 * cos(f))
    if (kind === 2) dir = V(-s * (0.52 + 0.25 * sin(f)), 1, 0.155)
    if (kind === 3) dir = V(-s * (0.93 + 0.59 * sin(f)), -1, 0.49)
    p.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
    let color = i % 2 ? b : a
    const c = light.uniforms.col.value.copy(color)
    if ((i % 3 === 1 && kind !== 2) || kind === 3) c.lerp(new T.Color(0.908, 0.854, 1), 0.56)
    light.uniforms.opacity.value =
      (kind === 0 ? 0.36 : kind === 1 ? 0.59 : kind === 3 ? 0.27 : 0.43) *
      (0.88 + 0.22 * sin(f * 2) + pulse * 0.38)
    if (battle && kind <= 1 && i < 3) light.uniforms.opacity.value *= 0.53
    flare.material.color.copy(c).multiplyScalar(1.81)
    eye.color.copy(c).multiplyScalar(3.4).addScalar(0.45)
  }
}
function audience(scene) {
  const random = rng(321),
    wearables = [],
    phones = []
  const base = group(scene)
  const skins = [0x96604b, 0x402b2b, 0x644645, 0xbf7c5b]
  // Each row gets its own pace. Hands, phones and arms move around shoulder pivots.
  const blocks = Array.from({ length: 8 }, () => group(base)),
    arms = blocks.map(() => group(base))
  const hair = [0x0b101c, 0x34262c, 0x372d35, 0x1a171e]
  for (let j = 0; j < 8; j++)
    for (let i = -19; i <= 19; i++) {
      const x = i * 0.472 + random() * 0.22,
        z = 5.42 + j * 0.45 + random() * 0.114
      if (abs(x) < 0.72 && j > 4) continue
      let y = -0.063 + random() * 0.27 - j * 0.04
      const n = (random() * 8) | 0,
        c = skins[(random() * 4) | 0],
        h = hair[(random() * 4) | 0]
      const body = group(blocks[n], x, y, z)
      body.rotation.y = x * 0.089
      egg(body, h, 0, -0.375, 0, 0.237, 0.315, 0.156)
      cyl(body, h, 0, -0.624, 0, 0.173, 0.34, 0.149, 8).scale.z = 0.886
      for (let side of [-1, 1]) {
        rod(body, 0x1d1e2a, [side * 0.089, -0.736, 0], [side * 0.119, -1.657, 0.062], 0.096, 0.071, 6)
        box(body, 0x1a191c, side * 0.111, -1.65, 0, 0.146, 0.126, 0.247)
        box(body, c, side * 0.112, -0.006, 0, 0.023, 0.054, 0.032)
        box(body, 0x0c0b0e, side * 0.042, 0.008, -0.123, 0.037, 0.009, 0.011)
        box(body, h, side * 0.042, 0.032, -0.117, 0.052, 0.012, 0.012)
      }
      box(body, c, 0, -0.016, -0.126, 0.028, 0.046, 0.036)
      box(body, 0x1e1115, 0, -0.065, -0.116, 0.049, 0.009, 0.013)
      cyl(body, c, 0, -0.175, 0, 0.076, 0.161)
      egg(body, c, 0, 0, 0, 0.113, 0.14, 0.13)
      const q = random()
      egg(body, h, 0, 0.057, 0.026, q > 0.74 ? 0.135 : 0.116, q > 0.74 ? 0.143 : 0.116, 0.131)
      if (q < 0.22) egg(body, h, 0, -0.066, 0.098, 0.131, 0.19, 0.074)
      if (q > 0.9) cyl(body, h, 0, 0.08, 0, 0.13, 0.114)
      const s = random() > 0.5 ? -1 : 1
      const raised = random() > 0.44
      for (const side of [s, -s]) {
        if (raised && side === s) continue
        rod(body, h, [0.165 * side, -0.251, 0], [0.258 * side, -0.518, 0.028], 0.089, 0.068, 7)
        rod(body, c, [0.258 * side, -0.518, 0.028], [0.215 * side, -0.667, -0.177], 0.061, 0.039, 7)
        box(body, c, 0.214 * side, -0.696, -0.211, 0.078, 0.091, 0.075)
      }
      if (raised) {
        let arm = group(arms[n], x, y - 0.215, z)
        arm.rotation.z = (random() - 0.5) * 0.422
        arm.rotation.x = -random() * 0.62
        const a = random() * 0.33 + 0.24
        const hand = [s * a, 0.43 + random() * 0.195, -0.17]
        const elbow = [s * (a + 0.079), 0.183, -0.112]
        rod(arm, h, [s * 0.159, 0, 0], elbow, 0.082, 0.064)
        rod(arm, c, elbow, hand, 0.053, 0.037)
        egg(arm, c, ...hand, 0.045, 0.067, 0.029)
        const [u, v, w] = hand
        const wrist = V(...hand).lerp(V(...elbow), 0.16)
        const band = cyl(arm, 0x21212b, wrist.x, wrist.y, wrist.z, 0.046, 0.052, 0.046, 10)
        band.quaternion.setFromUnitVectors(
          V(0, 1, 0),
          V(...hand)
            .sub(V(...elbow))
            .normalize(),
        )
        band.updateWorldMatrix(true, false)
        wearables.push({ row: n, rest: band.matrixWorld.clone(), offset: random() })
        if (random() < 0.38) {
          box(arm, 0x080710, u, v + 0.065, w, 0.091, 0.182, 0.027)
          box(arm, basic(0xd9f7ff), u - 0.018, v + 0.113, w - 0.016, 0.018, 0.019, 0.006)
          box(arm, basic(0xbccde9), u, v + 0.065, w + 0.016, 0.077, 0.157, 0.004)
          box(arm, basic(0x753623), u, v + 0.054, w + 0.02, 0.077, 0.049, 0.003)
          if (j < 4 && random() < 0.62)
            phones.push(glow(arm, u, v + 0.095, w + 0.033, 0.418, 0xffddcd, 0.72))
        } else {
          let finger = random()
          for (let k = 0; k < 4; k++) {
            let e = k === 0 || finger > 0.53 || (k === 3 && finger < 0.32)
            rod(
              arm,
              c,
              [u + (k - 1.5) * 0.019, v + 0.039, w],
              [u + (k - 1.5) * (e ? 0.034 : 0.022), v + (e ? 0.125 : 0.066), w - 0.007],
              0.011,
              0.009,
              5,
            )
          }
        }
      }
    }
  for (let b of [...blocks, ...arms]) {
    bake(b)
    b.traverse((o) => {
      if (o.isMesh && o.material.isMeshStandardMaterial) {
        o.material = o.material.clone()
        o.material.color.set(0x5e5467)
        o.material.roughness = 0.98
      }
    })
  }
  // Batch the light-up wristbands into a single draw while keeping each
  // emitter in the same moving shoulder space as its wearer.
  const led = new T.InstancedMesh(
    new T.CylinderGeometry(0.047, 0.047, 0.029, 10),
    basic(0xffffff),
    wearables.length,
  )
  led.instanceMatrix.setUsage(T.DynamicDrawUsage)
  led.frustumCulled = false
  const transform = new T.Matrix4(),
    tint = new T.Color()
  scene.add(led)
  return (t, level, color, alternate, enabled) => {
    for (let i = 0; i < blocks.length; i++) {
      let f = PI * (t * (1 + 0.015 * i) + i * 0.23)
      const y = 0.047 * sin(f) + 0.049 * level
      blocks[i].position.y = y
      arms[i].position.y = y + 0.057 * sin(f * 1.78) + level * 0.11
      arms[i].position.x = 0.036 * sin(f * 0.513)
    }
    led.visible = enabled
    if (enabled) {
      for (let i = 0; i < wearables.length; i++) {
        const { row, rest, offset } = wearables[i]
        const wave = sin(rest.elements[12] * 0.91 - t * PI * 0.53 + 0.35 * offset)
        transform.makeTranslation(arms[row].position).multiply(rest)
        led.setMatrixAt(i, transform)
        tint.copy(color).lerp(alternate, offset).addScalar(0.089)
        tint.multiplyScalar(0.14 + (1.34 + 1.59 * level) * Math.pow(0.5 + 0.5 * wave, 4))
        led.setColorAt(i, tint)
      }
      led.instanceMatrix.needsUpdate = true
      led.instanceColor.needsUpdate = true
    }
    for (let i = 0; i < phones.length; i++) phones[i].material.opacity = 0.43 + 0.38 * sin(t * 7 + i * 3)
  }
}
function jets(scene) {
  const sparks = fountains(scene)
  const hot = [-1, 1].map((s) => glow(scene, 3.27 * s, 0.49, 3.84, 1.67, 0xff8519))
  return (t, quality) => {
    sparks(t, quality)
    for (const a of hot) {
      a.visible = t >= 0 && t < 1.68
      a.material.opacity = sat((1.58 - t) * 3)
    }
  }
}
function lightFans(scene) {
  const fans = [],
    tone = basic(0xffffff, { transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  const core = new T.CylinderGeometry(0.008, 0.004, 11.5, 5, 1, true).translate(0, 5.75, 0)
  const aura = new T.CylinderGeometry(0.036, 0.012, 11.5, 6, 1, true).translate(0, 5.75, 0)
  const glowline = tone.clone()
  const base = group(scene)
  for (let s of [-1, 1]) {
    const x = s * 5.26,
      z = -2.07
    box(base, coal, x, 1.36, z, 0.41, 0.131, 0.208)
    box(base, steel, x, 1.363, z + 0.109, 0.133, 0.067, 0.011)
    box(base, basic(0xffeadb), x, 1.363, z + 0.116, 0.046, 0.042, 0.012)
    for (let i = 0; i < 6; i++) {
      const arm = group(scene, x, 1.363, z + 0.129)
      mesh(arm, core, tone)
      mesh(arm, aura, glowline)
      fans.push({ s, i, arm })
    }
  }
  bake(base)
  return (t, pulse, color, amount) => {
    tone.color.copy(color).addScalar(0.062)
    glowline.color.copy(color)
    tone.opacity = amount * (0.61 + 0.39 * pulse)
    glowline.opacity = tone.opacity * 0.068
    for (const { s, i, arm } of fans) {
      arm.visible = amount > 0
      const pitch = 0.74 + 0.315 * Math.sin(0.417 * t) + 0.107 * Math.sin(0.968 * t + i * 0.26)
      const dir = V(
        s *
          (-0.181 +
            Math.sin(0.494 * t + 0.276) * 0.22 +
            (i - 2.5) * (0.127 + 0.052 * Math.sin(0.417 * t))),
        pitch + 0.082 * i,
        1,
      )
      arm.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
    }
  }
}
export function gig(scene) {
  const lamps = [],
    fog = [],
    pool = [],
    feet = [],
    rand = rng(),
    fans = lightFans(scene),
    auditorium = hall(scene),
    crowd = audience(scene),
    fire = jets(scene),
    pyros = productionFX(scene),
    warm = new T.Color(0xff8e31)
  const cloud = randomCloud()
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      lamps.push(beam(scene, s * (1.52 + j * 1.52), 5.9, -2.08, 0.897, 10.19, 0, s, j))
      lamps.push(beam(scene, s * (1.36 + j * 1.26), 0.57, -3.62, 0.697, 8.9, 1, s, j))
    }
    lamps.push(beam(scene, s * 5.58, 0.36, 1.21, 0.84, 8, 2, s, 0))
    lamps.push(beam(scene, s * 5.85, 5.91, 0.766, 0.767, 10.264, 3, s, 1))
    for (let j = 0; j < 12; j++) {
      const x = s * (0.215 + rand() * 7.2),
        z = -3.28 + rand() * 3.9,
        y = 0.26 + rand() * 1.82
      const q = sheet(
        scene,
        basic(0x7872ff, {
          map: cloud,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          opacity: 0.34,
        }),
        x,
        y,
        z,
        3.61 + rand() * 3.05,
        1.77 + rand() * 2.821,
      )
      fog.push({ x, y, z, q })
    }
  }
  for (const [x, z] of [
    [0, 2.8],
    [1.5, 0.35],
    [2.96, -0.48],
    [4.42, -1.12],
    [-1.5, 0.35],
    [-2.96, -0.48],
    [-4.42, -1.12],
    [0, 2.8],
    [0, 1.2],
  ]) {
    const a = sheet(
      scene,
      basic(0x9780ff, {
        map: glowMap,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
      x,
      0.009,
      z,
      3.621,
      2.473,
    )
    a.rotation.x = -PI / 2
    pool.push(a)
    const shadow = sheet(
      scene,
      basic(0x000000, { map: glowMap, transparent: true, depthWrite: false, opacity: 0.92 }),
      x,
      0.014,
      z,
      2.25,
      0.958,
    )
    shadow.rotation.x = -PI / 2
    shadow.renderOrder = 2
    a.userData.shadow = shadow
  }
  for (let i = 0; i < 18; i++) {
    const shadow = sheet(
      scene,
      basic(0x000000, { map: glowMap, transparent: true, depthWrite: false, opacity: 0.98 }),
      0,
      0.021,
      0,
      0.647,
      0.976,
    )
    shadow.rotation.x = -PI / 2
    shadow.renderOrder = 3
    feet.push(shadow)
  }
  const hemi = new T.HemisphereLight(0xddeaff, 0x9b8ca5, 0.61)
  const key = new T.DirectionalLight(0xfff4eb, 2.55)
  key.position.set(-4, 7, 5)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -6.8, right: 6.8, top: 6, bottom: -6, near: 0.1, far: 21 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.0002
  key.shadow.normalBias = 0.009
  const rim = new T.DirectionalLight(0x9274ff, 7.4)
  rim.position.set(2, 2.2, -5.35)
  const back = new T.DirectionalLight(0x7054ff, 3.7)
  back.position.set(-4, 1.56, -4)
  const follow = new T.PointLight(0xfff1e7, 7.65, 4.9, 2)
  follow.position.set(1.11, 3.54, 4.39)
  for (const o of [hemi, key, rim, back, follow]) o.layers.enable(1)
  scene.add(hemi, key, rim, back, follow)
  const soloLight = new T.SpotLight(0xfff6eb, 0, 10, 0.215, 0.76, 2)
  soloLight.layers.enable(1)
  scene.add(soloLight, soloLight.target)
  const shaft = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { strength: { value: 0 }, color: { value: new T.Color() } },
    vertexShader: `varying vec3 v,n;varying float h;void main(){
     vec4 at=modelViewMatrix*vec4(position,1.);
     v=-at.xyz;n=normalMatrix*normal;h=uv.y;
     gl_Position=projectionMatrix*at;
    }`,
    fragmentShader: `varying vec3 v,n;varying float h;uniform vec3 color;uniform float strength;
    void main(){
      float fade=pow(abs(dot(normalize(n),normalize(v))),1.45)*(.039+.23*h*h);
      gl_FragColor=vec4(color*fade*strength,1.);
    }`,
  })
  shaft.forceSinglePass = true
  const cone = mesh(scene, new T.CylinderGeometry(0.09, 1.11, 1, 40, 1, true), shaft, 0, 0, 0)
  const up = V(0, 1, 0),
    aim = V()
  const motes = new T.BufferGeometry(),
    pos = []
  for (let j = 0; j < 622; j++) pos.push(rand() * 18 - 9, rand() * 6.9, -4 + rand() * 7.61)
  motes.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  let dust = new T.Points(
    motes,
    new T.PointsMaterial({
      size: 0.016,
      color: 0xffd19a,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(dust)
  const sole={}, heelProbe=V(), toeProbe=V()
  const cycleColor = new T.Color()
  return (t, pulse, look, level, burst, smoke, actors, lasers, beat, production) => {
    const [base, b] = colors[look]
    const turn = 0.5 - 0.5 * cos((t * TAU) / 48)
    const a = look === 5 ? cycleColor.copy(base).lerp(colors[4][0], turn * turn * 0.92) : base
    const heat = pyros(production.fire, production.ice, b, smoke, production.quality)
    rim.color.copy(a).lerp(warm, 0.58 * heat)
    rim.intensity = 7.4 + heat * 4.5
    hemi.intensity = 0.68 + 0.17 * heat
    key.intensity = 2.64 + 0.17 * pulse
    follow.intensity = 7.9 + heat * 1.62
    back.color.copy(b).lerp(new T.Color(0x86baff), 0.88)
    const battle = actors.length === 9
    follow.position.x = battle ? (actors[8].position.z > 2 ? 0 : actors[0].position.x) : 1.11
    const solo = actors.find((o) => o.userData.featured)
    cone.visible = !!solo
    soloLight.intensity = 0
    if (solo) {
      const u = ((beat % 4) + 4) % 4
      const power = sat(Math.min(u, 4 - u) * 2.4)
      const { x, z } = solo.position
      soloLight.position.set(Math.sign(x) * 3.29, 5.95, 2.35)
      soloLight.target.position.set(x, 0, z)
      soloLight.intensity = (34 + 10 * pulse) * power
      aim.subVectors(soloLight.position, soloLight.target.position)
      cone.scale.y = aim.length()
      cone.position.copy(soloLight.position).lerp(soloLight.target.position, 0.5)
      cone.quaternion.setFromUnitVectors(up, aim.normalize())
      shaft.uniforms.color.value.copy(b).lerp(soloLight.color, 0.62)
      shaft.uniforms.strength.value = power
    }
    for (let l of lamps) l(t, pulse, a, b, battle)
    for (let [j, f] of fog.entries()) {
      f.q.position.x = f.x + 0.73 * sin(j * 1.234 + t * 0.275)
      f.q.position.y = f.y + 0.24 * sin(t * 0.42 + j)
      f.q.material.color.copy(j % 2 ? a : b).lerp(new T.Color(0x9fabb7), 0.185)
      f.q.material.opacity = smoke * (0.037 + 0.018 * sin(j + 0.222 * t))
    }
    for (let i = 0; i < pool.length; i++) {
      pool[i].visible =
        pool[i].userData.shadow.visible =
        feet[i * 2].visible =
        feet[i * 2 + 1].visible =
          !!actors[i]
      if (!actors[i]) continue
      const { x, z } = actors[i].position
      pool[i].position.set(x, 0.008, z)
      const shadow = pool[i].userData.shadow
      shadow.position.set(x, 0.014, z)
      const low = actors[i].userData.floorWeight || 0
      shadow.scale.set(1 + low * 0.416, 1 + low * 0.373, 1)
      shadow.rotation.z = actors[i].rotation.y
      for (let k = 0; k < 2; k++) {
        const limb = actors[i].userData.feet[k]
        const spot = feet[i * 2 + k]
        shoeContact(sole,actors[i],limb,heelProbe,toeProbe)
        spot.position.set(sole.x, .021, sole.z)
        spot.rotation.z=sole.angle
        spot.scale.set(sole.width,sole.length,1)
        spot.material.opacity=sole.alpha
      }
      pool[i].material.color.copy(i % 2 ? a : b).addScalar(i === 0 || i === 7 ? 0.279 : 0.095)
      if (i === 8) pool[i].material.color.setHex(0x50d6aa)
      pool[i].material.opacity = 0.27 + 0.13 * pulse
      if (actors[i] === solo) {
        pool[i].material.color.lerp(soloLight.color, 0.56)
        pool[i].material.opacity += 0.011 * soloLight.intensity
      }
    }
    dust.position.y = 0.28 * sin(t * 0.32)
    dust.position.x = 0.33 * cos(t * 0.271)
    fans(t, pulse, a, lasers)
    crowd(t, level, a, b, production.marquees)
    auditorium(t, pulse, a, level)
    fire(burst, production.quality)
    return a
  }
}
