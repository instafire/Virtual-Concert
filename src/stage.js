import * as T from 'three'
import {markPlate,packPlates,stackHardware,wedgeHardware,flightHardware,deckTrim,deckConsole} from './venue-detail.js'
import { stageLighting } from './stage-lighting.js'
import { screenTop, screenBase, screenWidth, screenHeight } from './video-frame.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import {
  V,
  sin,
  cos,
  PI,
  TAU,
  rng,
  group,
  box,
  egg,
  cyl,
  torus,
  mesh,
  rod,
  tube,
  bake,
  std,
  metal,
  basic,
  canvas,
  sheet,
  glowMap,
} from './parts.js'
const iron = metal(0x65687d),
  black = 0x0e1019,
  coal = 0x20202b,
  cap = 0x11131c,
  chrome = metal(0xacb0bb)
const led = basic(0xffefe2),
  trim = basic(0xffffff),
  diode = basic(0x47ff94)
trim.name = 'accent'
function truss(p, a, b, r = 0.31) {
  const v = V(...a),
    w = V(...b).sub(v),
    h = w.length(),
    n = Math.round(h / 0.54)
  const q = group(p, ...a)
  q.quaternion.setFromUnitVectors(V(0, 1, 0), w.normalize())
  for (let s of [-1, 1])
    for (let i of [-1, 1]) {
      rod(q, iron, [(i * r) / 2, 0, (s * r) / 2], [(i * r) / 2, h, (s * r) / 2], 0.029)
      for (let k = 0; k < n; k++) {
        const x = (i * r) / 2,
          y = (k * h) / n,
          d = ((k % 2 ? 1 : -1) * r) / 2
        if (s < 0) rod(q, iron, [x, y, d], [x, y + h / n, -d], 0.014)
        else rod(q, iron, [d, y, x], [-d, y + h / n, x], 0.014)
        if (k % 4 === 0) rod(q, iron, [x, y, (s * r) / 2], [x, y, (-s * r) / 2], 0.023)
      }
    }
}
function driver(p, x, y, z, r) {
  const a = group(p, x, y, z)
  a.rotation.x = PI / 2
  cyl(a, black, 0, 0, 0, r, 0.05, r, 28)
  torus(a, iron, 0, 0.032, 0, r * 0.94, 0.012).rotation.x = PI / 2
  torus(a, 0x131521, 0, 0.033, 0, r * 0.79, 0.019).rotation.x = PI / 2
  cyl(a, 0x262836, 0, 0.031, 0, r * 0.78, 0.02, r * 0.7)
  egg(a, black, 0, 0.04, 0, r * 0.32, 0.033, r * 0.32)
}
function array(p, x) {
  const a = group(p, x, 5.86, -1.21)
  for (let i of [-1, 1]) rod(a, iron, [i * 0.33, 0.012, 0], [i * 0.36, 1.33, 0], 0.016)
  let z = 0
  for (let j = 0; j < 8; j++) {
    z += 0.037 * j
    let q = group(a, 0, -j * 0.347, -z * 0.36)
    q.rotation.x = 0.022 + j * j * 0.007
    stackHardware(q); if(j===6)markPlate(q,0,0,-.055,.327,.276,.072)
    box(q, black, 0, 0, 0, 0.91, 0.333, 0.57)
    box(q, 0x272832, 0, 0, 0.294, 0.867, 0.277, 0.02)
    for (let i = -4; i <= 4; i++) box(q, black, 0, i * 0.029, 0.31, 0.852, 0.014, 0.016)
    box(q, 0x595967, 0, -0.074, 0.321, 0.067, 0.043, 0.012)
    for (let s of [-1, 1]) {
      box(q, iron, s * 0.45, 0, 0, 0.023, 0.31, 0.149)
      box(q, black, s * 0.44, 0, 0.311, 0.026, 0.323, 0.025)
    }
  }
}
function wedge(p, x, z, side) {
  const a = group(p, x, 0.195, z)
  a.rotation.y = side * 0.12
  const q = group(a)
  q.rotation.x = -0.35
  wedgeHardware(q,side)
  box(q, black, 0, 0, 0, 0.858, 0.325, 0.479, 0.04)
  box(q, coal, 0, 0.167, 0, 0.795, 0.03, 0.421)
  for (let j = -6; j <= 6; j++) box(q, cap, 0, 0.19, j * 0.03, 0.796, 0.009, 0.014)
  for (let s of [-1, 1]) box(q, iron, s * 0.41, 0.02, 0.207, 0.029, 0.241, 0.04)
  box(q, iron, 0, 0, 0.247, 0.107, 0.044, 0.009)
  box(q, diode, 0.327, -0.042, 0.244, 0.02, 0.017, 0.009)
  tube(
    p,
    black,
    [
      [x, 0.03, z - 0.168],
      [x + 0.61, 0.015, z - 0.328],
      [x + side, 0.015, z - 0.213],
      [x + side * 1.41, 0.015, z - 0.641],
      [x + side * 1.73, 0.012, z - 0.719],
    ],
    0.013,
    18,
  )
}
function dj(p, s) {
  const q = group(p, s * 5.35, 0.19, -2.45)
  q.rotation.y = -s * 0.268
  deckConsole(q)
  box(q, black, 0, 0.475, 0, 1.89, 0.869, 0.76)
  for (let i of [-1, 1]) {
    box(q, iron, i * 0.87, 0.483, 0.387, 0.052, 0.91, 0.06)
    box(q, coal, i * 0.951, 0.52, 0.07, 0.04, 0.176, 0.325)
    cyl(q, black, i * 0.61, 0.952, 0, 0.269, 0.143)
    cyl(q, iron, i * 0.61, 1.03, 0, 0.233, 0.02)
    torus(q, trim, i * 0.61, 1.044, 0, 0.206, 0.008).rotation.x = PI / 2
    tube(
      q,
      black,
      [
        [0.18 * i, 0.955, 0.25],
        [0.205 * i, 0.676, 0.397],
        [0.27 * i, 0.618, 0.41],
        [0.35 * i, 0.651, 0.39],
        [0.49 * i, 0.925, 0.32],
      ],
      0.013,
    )
  }
  box(q, iron, 0, 0.888, 0, 1.938, 0.064, 0.816)
  box(q, coal, 0, 0.963, 0, 0.544, 0.093, 0.673)
  for (let k = -4; k < 5; k++)
    for (let i = -3; i <= 3; i++) cyl(q, i % 3 ? black : trim, k * 0.05, 1.025, i * 0.074, 0.013, 0.036)
  const screen = box(q, 0x323341, -0.54, 1.217, 0, 0.551, 0.364, 0.029, 0.009)
  screen.rotation.x = 0.22
  box(q, led, -0.54, 1.217, 0.018, 0.063, 0.041, 0.007)
  for (let i = -3; i <= 3; i++)
    box(
      q,
      i % 2 ? trim : led,
      i * 0.083,
      0.441,
      0.392,
      0.04,
      0.412 - 0.086 * Math.abs(i),
      0.013,
    ).rotation.z = -0.235
}
function wings(parent, s) {
  const p = group(parent)
  // Flight cases, cable looms, ballast, backstage rails and stair access.
  for (const [x, z, h, w] of [
    [7.15, -1.57, 0.725, 1.21],
    [7.93, 1.52, 0.82, 1.3],
    [6.53, -1.87, 1.27, 0.791],
  ]) {
    const a = group(p, s * x, 0, z)
    a.rotation.y = -s * 0.49
    flightHardware(a,w,h)
    box(a, cap, 0, h * 0.5 + 0.08, 0, w, h, 0.64)
    for (let d of [-1, 1]) {
      box(a, iron, d * (w / 2 - 0.01), h * 0.5 + 0.08, 0.31, 0.04, h, 0.044)
      for (let y of [0.071, h + 0.08, h - 0.133]) {
        box(a, iron, 0, y, 0.328, w, 0.034, 0.035)
        box(a, iron, w * 0.5 * d, y, 0, 0.042, 0.03, 0.64)
        box(a, chrome, d * w * 0.458, y, 0.354, 0.083, 0.066, 0.02)
      }
      box(a, chrome, d * w * 0.28, h - 0.115, 0.363, 0.075, 0.14, 0.021)
      box(a, black, d * w * 0.28, h - 0.115, 0.377, 0.036, 0.096, 0.019)
      cyl(a, black, d * w * 0.38, 0.059, 0.197, 0.056, 0.042).rotation.z = PI / 2
    }
    box(a, iron, 0, h * 0.435, 0.333, 0.29, 0.122, 0.01)
    box(a, black, 0, h * 0.435, 0.34, 0.235, 0.079, 0.008)
    for (let i = 0; i < 3; i++)
      torus(a, black, 0, h + 0.124 + i * 0.035, 0.004, 0.269, 0.021).rotation.x = PI * 0.5
  }
  for (let j = 0; j < 8; j++) {
    box(p, coal, s * (9 + 0.249 * j), -0.075 - 0.165 * j, 1.772, 0.25, 0.15, 1.22)
    box(p, iron, s * (9.114 + 0.249 * j), -0.165 * j, 1.772, 0.021, 0.017, 1.22)
  }
  for (let z of [1.16, 2.38]) {
    rod(p, iron, [s * 8.94, 0.896, z], [s * 10.89, -0.344, z], 0.032)
    for (let i of [0, 1, 2])
      rod(
        p,
        iron,
        [s * (8.94 + 0.974 * i), 0.9 - 0.62 * i, z],
        [s * (8.94 + 0.974 * i), -0.04 - 0.62 * i, z],
        0.029,
      )
  }
  for (let y of [1.2, 4.21]) {
    box(p, coal, s * 9.016, y, -0.5, 0.918, 0.361, 10.3)
    for (let j = -5; j <= 5; j++) {
      box(p, iron, s * 8.57, y + 0.51, j - 0.5, 0.047, 1.038, 0.042)
      box(p, black, s * 8.59, y + 0.27, j - 0.5, 0.125, 0.138, 0.957)
      box(p, trim, s * 8.52, y + 0.218, j - 0.5, 0.015, 0.023, 0.856)
    }
    for (let b of [0.45, 0.72, 1.004])
      rod(p, iron, [s * 8.57, y + b, -5.54], [s * 8.57, y + b, 4.97], 0.022)
  }
  truss(p, [s * 8.893, 3.71, -5.91], [s * 8.893, 3.71, 5.21])
  for (let z of [-3.74, -0.76, 2.22]) {
    truss(p, [s * 8.58, 0.069, z], [s * 8.58, 7.014, z])
    for (let j = -1; j <= 1; j++) {
      const x = 8.43 + j * 0.058
      tube(
        p,
        black,
        [
          [s * x, 6.85, z],
          [s * x, 5.024, z + 0.166],
          [s * x, 4.576, z],
          [s * x, 3.29, z],
          [s * x, 0.34, z],
        ],
        0.017,
        24,
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = -2.01 + i * 0.04
    tube(
      p,
      black,
      [
        [s * 5.56, 0.046, z],
        [s * 6.55, 0.016, z + 0.136],
        [s * 6.68, 0.02, z + 1.247],
        [s * 6.182, 0.017, z + 1.895],
        [s * 7.06, 0.019, z + 1.72],
        [s * 7.12, 0.018, z + 2.73],
      ],
      0.015,
      32,
    )
  }
  for (let i = 0; i < 6; i++) {
    const x = s * (1.03 + i * 1.45)
    tube(
      p,
      black,
      [
        [x, 6.66, -2],
        [x + 0.24 * s, 6.301, -2.06],
        [x + 0.54 * s, 6.266, -2.08],
        [x + 0.89 * s, 6.67, -2.05],
      ],
      0.015,
    )
  }
  // Crowd control barrier and on-stage uplight tape.
  for (let i = 0; i < 7; i++) {
    let x = s * (0.65 + 1.3 * i)
    box(p, black, x, -0.813, 5.12, 1.31, 0.947, 0.061)
    rod(p, iron, [x, -1.28, 5.12], [x, -0.294, 5.12], 0.033)
    for (let k = -6; k <= 6; k++) box(p, iron, x + k * 0.097, -0.78, 5.165, 0.013, 0.86, 0.026)
  }
  rod(p, iron, [0, -0.284, 5.123], [s * 9.15, -0.284, 5.123], 0.036)
}
function floor(scene) {
  let shader = Reflector.ReflectorShader
  let mirror = new Reflector(new T.PlaneGeometry(18, 10.2), {
    textureWidth: 1280,
    textureHeight: 720,
    clipBias: 0.001,
    multisample: 0,
    shader: {
      ...shader,
      uniforms: {
        ...shader.uniforms,
        accent: { value: new T.Color() },
        secondary: { value: new T.Color() },
        phase: { value: 0 },
        pulse: { value: 0 },
        deckMode: { value: 1 },
        drive: { value: 0.4 },
      },
      vertexShader: shader.vertexShader
        .replace('void main()', 'varying vec2 pos; void main()')
        .replace('vUv =', 'pos=position.xy;vUv ='),
      fragmentShader: `uniform vec3 accent,secondary;uniform float phase,pulse,deckMode,drive;varying vec2 pos;varying vec4 vUv;uniform sampler2D tDiffuse;
 float noise(vec2 p){return fract(sin(dot(p,vec2(57.481,13.923)))*34531.54);}
 void main(){
  vec2 uv=vUv.xy/vUv.w;
  float n=noise(floor(pos*vec2(290.,112.)));
  float streak=noise(floor(pos*vec2(587.,9.)));
  vec2 off=vec2(n-.5,streak-.5)*vec2(.00135,.0067);
  vec3 reflectance=vec3(0.);
  for(int i=-3;i<=3;i++)reflectance+=texture2D(tDiffuse,uv+off+vec2(0.,.00255*float(i))).rgb/7.;
  vec2 cell=abs(fract((pos+vec2(.75,0.))/vec2(1.5,1.02))-.5);
  float edge=smoothstep(.493,.498,max(cell.x,cell.y));
  float grain=(n+streak)*.5;
  vec3 c=vec3(.005,.006,.010)*(.66+grain*.72)+reflectance*(.211+.129*grain)*(1.-.78*edge);
  vec2 radial=pos+vec2(0.,3.25);float r=length(radial);
  float theta=atan(radial.y,radial.x)/6.2831853;
  float aa=max(fwidth(r),.007);
  float tick=1.-smoothstep(.24,.47,abs(fract(theta*96.+.5)-.5));
  float arc=step(.13,fract(theta*4.+phase*.017));
  float inner=1.-smoothstep(.009,.009+aa,abs(r-1.16));
  float outer=1.-smoothstep(.008,.008+aa,abs(r-1.303));
  float scale=(1.-smoothstep(.027,.027+aa,abs(r-1.237)))*tick;
  c+=(accent+.008)*(.51+1.44*pulse)*(inner*arc+outer*.68+exp(-abs(r-1.16)*14.)*.162);
  c+=vec3(.65,.6,.49)*scale*(.46+.35*sin(phase*.46+theta*19.));
  c+=accent*max(0.,1.-abs(r-.95)/.4)*.038;
  // Inlaid light tracks: stagger the chases along the sides and the inner arc.
  vec2 deck=vec2(abs(pos.x),pos.y+.46);
  float track=deck.y+.54*deck.x;
  float d=abs(track-1.02);
  float width=max(.008,fwidth(track)*.64);
  float inside=smoothstep(1.1,1.77,deck.x)*(1.-smoothstep(5.34,5.64,deck.x));
  float run=length(vec2(deck.x,deck.y-1.02));
  float gate=smoothstep(.034,.13,abs(fract(run*1.62)-.5));
  float flow=.26+.74*pow(.5+.5*cos(run*2.38+phase*1.57),4.);
  float ribbon=(1.-smoothstep(.012,.012+width,d))*gate;
  float hairline=1.-smoothstep(.004,.004+width,abs(d-.101));
  vec3 ice=mix(accent,secondary,.5+.38*sin(run+phase*.33));
  c+=inside*(ice*(.16+.25*pulse)*exp(-d*9.)+ribbon*flow*(ice*1.45+.18)+hairline*accent*.21);
  float fanR=length(vec2(pos.x,radial.y*.8));
  float fan=abs(fanR-3.11);
  float dist=max(fwidth(fanR),.013);
  float mask=smoothstep(1.46,1.96,radial.y)*(1.-smoothstep(2.92,3.28,abs(pos.x)));
  float joint=abs(fract(theta*54.)-.5);
  float chase=pow(.5+.5*cos(theta*37.7-phase*1.57),5.);
  c+=mask*secondary*(.13+.41*pulse+.45*chase)*((1.-smoothstep(.011,.011+dist,fan))*smoothstep(.035,.14,joint)+.14*exp(-fan*11.));
// Recessed LED modules sit below the glossy top coat. Their patterns
  // are evaluated in metres, so they stay in register as the camera moves.
  if(deckMode>0.5){
    vec2 tile=vec2(abs(pos.x),pos.y);
    vec2 p=tile*4.;
    vec2 loc=abs(fract(p)-.5);
    vec2 grad=max(fwidth(p),vec2(.004));
    vec2 center=floor(p)+.5;
    float d=length(center*.25+vec2(0.,3.25));
    float t=phase*1.570796;
    float speed=1.-smoothstep(.3,1.15,max(grad.x,grad.y));
    float zone=smoothstep(1.25,1.52,r)*(1.-smoothstep(5.86,6.9,abs(pos.x)));
    float frame=max(loc.x,loc.y);
    float boxAA=max(grad.x,grad.y)*.49;
    float plate=1.-smoothstep(.396-boxAA,.465+boxAA,frame);
    float border=1.-smoothstep(.014,.036+boxAA,abs(frame-.407));
    float rise=.5+.5*cos(d*3.56-t);
    float crest=pow(rise,6.);
    float spark=.5+.5*cos(center.x*.82+center.y*.6+t);
    vec3 cool=mix(accent,secondary,.5+.5*cos(d*1.42-t*.5));
    float led=0.;
    if(deckMode<1.5){
       led=plate*(.008+.048*rise+.157*crest*pow(spark,3.));
       led+=border*(.024+.18*crest)*speed;
       led+=(1.-smoothstep(.038,.10+boxAA,length(loc)))*speed*(.12+.32*rise);
    }else if(deckMode<2.5){
       float ring=abs(fract(fanR*.946-t*.134)-.5);
       float beam=pow(.5+.5*cos(18.85*theta+t*1.3),4.);
       float notch=smoothstep(.05,.27,abs(fract(theta*86.)-.5));
       led=(1.-smoothstep(.008,.03+dist,ring))*(.12+.8*beam)*notch+exp(-ring*14.)*.22;
       led+=.04*plate*beam;
    }else{
       float strip=tile.x+.37*tile.y;
       float rail=abs(fract(strip)-.5);
       float stream=pow(.5+.5*cos(pos.y*3.6+t*2.-floor(strip)*.51),3.);
       led=.65*(1.-smoothstep(.013,.029+fwidth(strip),rail))*(.22+stream);
       led+=exp(-rail*9.)*(.06+.34*stream);
       led+=plate*.038*stream;
    }
    c+=zone*(cool+vec3(.026,.016,.014))*led*(.9+drive*.9+pulse*.28)*(.68+.39*grain);
    // Sweeping chase on the main artist's light ring.
    float band=abs(r-1.073);
    float chase2=pow(.5+.5*sin(theta*18.85+t),6.);
    c+=mix(accent,secondary,chase2)*(.15+1.25*chase2)*(1.-smoothstep(.022,.031+aa,band))*tick;
    c+=vec3(.89,.72,.45)*pow(chase2,4.)*(1.-smoothstep(.004,.019+aa,abs(r-1.34)));
    c+=.04*secondary*pulse*exp(-abs(r-.63)*7.);
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
    },
  })
  mirror.rotation.x = -PI * 0.5
  mirror.position.set(0, -0.006, -0.46)
  scene.add(mirror)
  return mirror
}
export function stage(scene) {
  const p = group(scene)
  const roof = group(scene)
  const cabinet = group(scene, 0, 0.68, 0)
  const extension = group(scene)
  const lift = screenTop - 5.621
  for (const side of [-1, 1]) {
    const x = side * (screenWidth / 2 + 0.048)
    box(extension, trim, x, screenBase + screenHeight / 2, -4.332, 0.032, screenHeight, 0.018)
  }
  for (const y of [screenBase - 0.049, screenTop + 0.049]) {
    box(extension, black, 0, y, -4.385, screenWidth, 0.096, 0.048)
    box(extension, trim, 0, y, -4.354, screenWidth, 0.026, 0.019)
  }
  const mirror = floor(scene)
  const lights = stageLighting(scene)
  box(p, 0x10111b, 0, -0.68, -0.46, 18, 1.29, 10.21)
  box(cabinet, black, 0, 2.51, -4.55, 11.48, 5.02, 0.26)
  box(p, 0x090911, 0, 4.3, -6.3, 29, 12, 0.2)
  box(roof, 0x0c0c11, 0, 7.95, 0.075, 25, 0.216, 24)
  for (let i = -9; i <= 9; i++) box(roof, coal, i, 7.69, 0, 0.09, 0.245, 21)
  box(p, iron, 0, 0.732, -4.388, 11.5, 0.058, 0.106)
  box(roof, iron, 0, 5.693, -4.388, 11.5, 0.058, 0.106)
  for (let x of [-5.713, 5.713]) box(cabinet, iron, x, 2.525, -4.387, 0.064, 4.97, 0.11)
  truss(roof, [-9, 6.14, -4.25], [9, 6.14, -4.25])
  for (let z of [-2.07, 0.815, 3.85]) truss(roof, [-10, 6.73, z], [10, 6.73, z], 0.48)
  for (let x = -9; x <= 9; x += 3) truss(roof, [x, 7.06, -6], [x, 7.06, 5.6])
  for (let s of [-1, 1]) {
    for (let [x, z] of [
      [5.91, -4.19],
      [7.98, -2.95],
      [7.05, 0.545],
      [8.56, 3.5],
    ]) {
      truss(p, [x * s, 0.005, z], [x * s, 6.98, z], 0.355)
      truss(extension, [x * s, 6.98, z], [x * s, 6.98 + lift, z], 0.355)
    }
    for (let i = 0; i < 7; i++) {
      let x = (9 + i * 0.105) * s
      box(p, i % 2 ? 0x171325 : 0x0b0a15, x, 3.22, 0, 0.14, 7.54, 14)
      box(p, trim, 8.92 * s, 0.84 + i * 0.203, -1, 0.028, 0.048, 9)
    }
    array(p, s * 6.609)
    wings(p, s)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const q = group(p, s * (5.98 + 1.07 * j), 0.425 + i * 0.832, 0.141)
        box(q, black, 0, 0, 0, 1.052, 0.827, 0.753, 0.029)
        driver(q, 0, 0, 0.372, 0.327)
        for (let a of [-1, 1]) {
          box(q, coal, a * 0.459, 0, 0.389, 0.065, 0.711, 0.027)
          box(q, iron, a * 0.459, 0.269, 0.408, 0.043, 0.031, 0.013)
        }
      }
    dj(p, s)
    for (let x of [2.16, 4.967]) wedge(p, x * s, 3.693, s)
    for (let z of [-1.97, 1.25])
      for (let j = 0; j < 3; j++) {
        const strip = box(
          p,
          j === 0 ? led : trim,
          s * (4.864 + j * 0.163),
          0.002,
          z,
          0.051,
          0.008,
          3.169,
        )
        strip.rotation.y = s * 0.36
      }
    for (let j = 0; j < 2; j++) {
      box(p, coal, s * 3.27, 0.125, 3.84, 0.255, 0.266, 0.237, 0.024)
      cyl(p, iron, s * 3.27, 0.27, 3.84, 0.088, 0.042)
    }
    for (let j = 0; j < 8; j++) {
      box(p, black, 7.15 * s, 0.274 + j * 0.71, -2.67, 0.377, 0.411, 0.291)
      for (let d of [-1, 1])
        cyl(
          p,
          d > 0 ? led : trim,
          7.15 * s,
          0.274 + j * 0.71 + 0.096 * d,
          -2.498,
          0.111,
          0.03,
        ).rotation.x = PI / 2
    }
  }
  for (let i = 0; i < 3; i++) {
    box(p, coal, 0, 0.084 + i * 0.169, -3.955 + i * 0.225 * -1, 11.88, 0.17, 1.545)
    box(p, i % 2 ? led : trim, 0, 0.112 + i * 0.169, -3.18 - i * 0.225, 11.89, 0.034, 0.024)
  }
  for (let x = -8; x <= 8; x++) {
    box(p, 0x252332, x, -0.289, 4.655, 0.985, 0.522, 0.035)
    for (let j = 0; j < 5; j++)
      box(p, j === 0 ? led : trim, x, -0.058 - j * 0.091, 4.689, 0.965, 0.026, 0.025)
  }
  for (let i = -15; i <= 15; i++) {
    const x = i * 0.541
    box(roof, 0x232134, x, 5.85, -4.073, 0.509, 0.133, 0.109)
    for (let j = -2; j <= 2; j++)
      box(roof, i % 3 ? trim : led, x + 0.091 * j, 5.85, -4.01, 0.079, 0.073, 0.025)
  }
  for (let s of [-1, 1]) {
    // Tensioned fly bars and the return edges of the video cabinet.
    for (let i = 0; i < 6; i++) {
      const x = s * (1.52 + i * 1.52)
      rod(roof, iron, [x, 6.07, -2.08], [x, 6.65, -2.08], 0.041)
    }
    for (let i = 0; i < 27; i++) {
      const x = s * (0.137 + i * 0.21)
      box(p, coal, x, 0.647, -4.27, 0.197, 0.18, 0.136)
      for (let k = -1; k <= 1; k++) box(p, trim, x + k * 0.061, 0.647, -4.198, 0.038, 0.082, 0.011)
    }
    for (let i = 0; i < 10; i++) {
      const x = s * (5.79 + 0.19 * i)
      rod(p, iron, [x, 5.86, -4.2], [x, 6.16, -4.2], 0.018)
    }
    for (let z of [1.66, 2.03, 2.4]) {
      box(p, black, s * 4.96, 0.015, z, 0.94, 0.03, 0.198)
      for (let k = 0; k < 7; k++)
        box(p, k === 0 ? led : trim, s * (4.597 + k * 0.12), 0.033, z, 0.063, 0.011, 0.132)
    }
  }
  deckTrim(p)
  packPlates(p)
  bake(p)
  bake(roof)
  bake(cabinet)
  bake(extension)
  const dynamic = p.children.find((o) => o.isMesh && o.material.name === 'accent')
  return function (color, t, pulse, secondary, production, streaming) {
    extension.visible = streaming
    roof.position.y = streaming ? lift : 0
    cabinet.scale.y = 1 + roof.position.y / 5.02
    lights(color, t, pulse, secondary, production)
    const u = mirror.material.uniforms
    u.accent.value.copy(color)
    u.secondary.value.copy(secondary)
    u.pulse.value = pulse
    u.phase.value = t
    u.deckMode.value = production.deck
    u.drive.value = production.drive
    if (dynamic) dynamic.material.color.copy(color).multiplyScalar(1.22 + pulse * 1.27)
  }
}
