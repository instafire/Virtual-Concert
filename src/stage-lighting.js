import * as T from 'three'
import {lampHousing} from './venue-detail.js'
import { group, box, cyl, rod, bake, metal, sin, cos, PI, TAU } from './parts.js'

// The same LED driver runs the stepped meters on both DJ booths, the top
// light bars, the facing on each riser and both rows of woofer rings.
export function stageLighting(scene) {
  const mounts = group(scene),
    leds = group(scene)
  const steel = metal(0x474452),
    dark = 0x100e16
  for (const sign of [-1, 1]) {
    // Tie the rhythm displays to the local turntable transform.
    const panel = group(leds, 5.35 * sign, 0.19, -2.45)
    panel.rotation.y = -sign * 0.268
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const x = side * (0.35 + i * 0.055)
        for (let k = 0; k < 10; k++) {
          const a = box(panel, 0xffffff, x, 0.166 + 0.058 * k, 0.397, 0.043, 0.038, 0.008)
          a.userData.kind = 1
          a.userData.ratio = k / 10
        }
      }
    }
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const x = sign * (5.98 + j * 1.07),
          y = 0.425 + i * 0.832
        for (let k = 0; k < 28; k++) {
          const t = (k * TAU) / 28
          const a = box(
            leds,
            0xffffff,
            x + 0.339 * sin(t),
            y + 0.339 * cos(t),
            0.55,
            0.058,
            0.012,
            0.009,
          )
          a.rotation.z = -t
          a.userData.kind = 2
          a.userData.ratio = k / 28
        }
        for (let side of [-1, 1])
          for (let direction of [-1, 1]) {
            cyl(
              mounts,
              steel,
              x + 0.36 * side,
              y + 0.353 * direction,
              0.53,
              0.018,
              0.022,
              0.019,
              8,
            ).rotation.x = PI / 2
            box(mounts, dark, x + 0.37 * side, y + 0.388 * direction, 0.528, 0.25, 0.037, 0.035)
          }
      }
    // Staggered, lamp battens above the upstage truss.
    for (let k = 0; k < 7; k++) {
      const x = sign * (0.42 + k * 0.827)
      const pair = group(mounts, x, 6.035, -3.51)
      lampHousing(pair)
      rod(pair, steel, [0, 0.045, -0.59], [0, 0, 0], 0.024)
      box(pair, dark, 0, 0, 0, 0.79, 0.25, 0.23, 0.019)
      for (let j = 0; j < 5; j++) {
        const a = box(leds, 0xffffff, x + 0.146 * (j - 2), 6.035, -3.373, 0.077, 0.077, 0.031)
        a.userData.kind = 3
        cyl(pair, steel, 0.146 * (j - 2), 0, 0.115, 0.069, 0.036, 0.07, 12).rotation.x = PI / 2
      }
    }
    // A segmented strip along each vertical lighting tower.
    for (let k = 0; k < 38; k++) {
      const y = 0.65 + k * 0.132
      const a = box(leds, 0xffffff, sign * 5.73, y, -3.89, 0.046, 0.119, 0.046)
      a.userData.kind = 4
    }
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 60; j++) {
        const a = box(
          leds,
          0xffffff,
          sign * (0.048 + j * 0.096),
          0.063 + 0.169 * k,
          -3.168 - 0.225 * k,
          0.083,
          0.039,
          0.02,
        )
        a.userData.kind = 5
      }
  }
  bake(mounts)
  const parts = []
  leds.updateWorldMatrix(true, true)
  leds.traverse((m) => {
    if (m.isMesh) parts.push(m)
  })
  const attributes = new T.InstancedBufferAttribute(new Float32Array(parts.length * 2), 2)
  const geo = new T.BoxGeometry()
  geo.setAttribute('kind', attributes)
  const uniforms = {
    accent: { value: new T.Color() },
    tint: { value: new T.Color() },
    beat: { value: 0 },
    bass: { value: 0.4 },
    pulse: { value: 0 },
    treble: { value: 0.5 },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
    attribute vec2 kind;
    uniform float beat,bass,pulse,treble;
    uniform vec3 accent,tint;
    varying vec3 bulb;
    void main(){
      vec3 p=instanceMatrix[3].xyz;
      float x=abs(p.x);
      float wave=.5+.5*cos(x*2.7-beat*1.57);
      float amount=pow(wave,5.);
      float glint=0.;
      if(kind.x==1.){
         float power=.22+.46*bass+.26*sin(beat*3.14+x*13.)+.12*cos(beat*1.8-x*26.)+.13*treble;
         amount=.042+smoothstep(-.02,.04,power-kind.y);
         glint=step(.79,kind.y);
      }else if(kind.x==2.){
        amount=.092+smoothstep(.6,1.,.5+.5*sin(kind.y*12.566+beat*1.57))*(.81+1.52*pulse);
      }else if(kind.x==3.){
        amount=.32+amount*(1.8+1.1*pulse);
        glint=.8*pow(wave,3.);
      }else if(kind.x==4.){
        amount=.16+2.4*pow(.5+.5*cos(p.y*2.17-beat*1.57),7.);
      }else {
        amount=.09+(.85+1.46*bass)*pow(.5+.5*cos(p.y*6.1-x*3.58+beat*3.14),4.);
      }
      bulb=amount*(mix(accent,tint,.16+.45*wave)+glint*.69);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec3 bulb; void main(){
      gl_FragColor=vec4(bulb,1.);
      #include <colorspace_fragment>
    }`,
  })
  const pixels = new T.InstancedMesh(geo, mat, parts.length)
  parts.forEach((p, i) => {
    attributes.setXY(i, p.userData.kind, p.userData.ratio || 0)
    pixels.setMatrixAt(i, p.matrixWorld)
  })
  scene.remove(leds)
  scene.add(pixels)
  return (color, t, pulse, tint, { marquees, drive, air }) => {
    pixels.visible = marquees
    uniforms.accent.value.copy(color)
    uniforms.tint.value.copy(tint)
    uniforms.beat.value = t
    uniforms.bass.value = drive
    uniforms.treble.value = air
    uniforms.pulse.value = pulse
  }
}
