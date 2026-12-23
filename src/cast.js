import { artists, dancers, announcer } from './artists.js'
import { head, complexion, bust } from './faces.js'
export { loadFaces } from './faces.js'
import { dress } from './wardrobe.js'
import { bodyDetails } from './details.js'
import * as T from 'three'
import {
  V,
  sin,
  cos,
  PI,
  TAU,
  abs,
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
  sat,
} from './parts.js'
const coal = 0x11111a,
  black = 0x090810,
  white = 0xeeeef6,
  grey = 0x545563,
  ice = metal(0xdedceb),
  gold = metal(0xffc04d)
const original = [
  {
    name: 'Kairo',
    track: 'Aftershock',
    bpm: 96,
    skin: 0,
    hair: 'twists',
    top: 0xe81a2c,
    trim: white,
    leg: 0x181724,
    accent: 0xff2442,
    style: 'varsity',
    glasses: true,
  },
  {
    name: 'Vesper',
    track: 'Glass Ceiling',
    bpm: 108,
    skin: 1,
    hair: 'tails',
    top: 0xe7e3ff,
    trim: 0xfc308e,
    leg: 0x212031,
    accent: 0xff28a1,
    style: 'crop',
    glasses: true,
  },
  {
    name: 'Rook',
    track: 'Block Heat',
    bpm: 90,
    skin: 3,
    hair: 'cap',
    top: 0x151825,
    trim: 0xff9a0a,
    leg: 0x443e38,
    accent: 0xff9a0a,
    style: 'jersey',
    glasses: true,
  },
  {
    name: 'Nyx',
    track: 'Night Drive',
    bpm: 100,
    skin: 2,
    hair: 'braids',
    top: 0x14c4df,
    trim: 0x181623,
    leg: 0xe9e8f6,
    accent: 0x28e6ed,
    style: 'crop',
    glasses: false,
  },
]

export const roster = artists.map((d, i) => ({
  ...d,
  id: i,
  track: original[i]?.track,
  bpm: original[d.model].bpm,
}))
const crew = dancers.map((d, i) => ({ ...d, id: [2, 1, 10, 3, 8, 7][i] }))
function neckChain(p, metallic, y, sz, lead) {
  const pts = []
  for (let i = 0; i <= 24; i++) {
    let t = (i / 24) * 2 - 1
    pts.push([0.101 * t, y + (0.482 - y) * Math.pow(abs(t), 1.34), sz - 0.034 * t * t - 0.055 * t ** 6])
  }
  pts.unshift([-0.054, 0.506, -0.019], [-0.077, 0.507, 0.043])
  pts.push([0.077, 0.507, 0.043], [0.054, 0.506, -0.019])
  tube(p, metallic, pts, lead ? 0.0034 : 0.00235, 54)
  if (lead) {
    for (let i = 0; i < pts.length; i++)
      torus(p, metallic, ...pts[i], 0.0056, 0.00157, 9).rotation.y = (i % 2) * 1.1
    torus(p, metallic, 0, y - 0.024, sz + 0.003, 0.022, 0.0032)
    mesh(p, new T.OctahedronGeometry(0.014), ice, 0, y - 0.024, sz + 0.004)
    for (let j = 0; j < 12; j++)
      egg(
        p,
        ice,
        0.022 * sin((j * TAU) / 12),
        y - 0.024 + 0.022 * cos((j * TAU) / 12),
        sz + 0.006,
        0.00197,
      )
  }
}
// Woven wire windscreen. Use spherical UVs so the lattice follows the
// capsule and fades smoothly to gunmetal outside of the close-up shots.
function microphone(p, d) {
  const mic = group(p, 0, -0.014, 0.044)
  const alloy = d.id % 2 ? ice : gold
  const handle = d === announcer ? gold : metal(0x353642)
  const grip = metal(0x191925)
  const accent = basic(d.accent)
  cyl(mic, handle, 0, -0.021, 0, 0.021, 0.217, 0.017, 28).rotation.z = PI / 2
  for (let k = 0; k < 7; k++)
    cyl(mic, grip, -0.105 + k * 0.004, -0.021, 0, 0.0188, 0.0025, 0.019, 24).rotation.z = PI / 2
  const grille = std(0x85818c, { roughness: 0.43, metalness: 0.61 })
  grille.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 meshPattern;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmeshPattern=uv;')
    s.fragmentShader =
      'varying vec2 meshPattern;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 grid=meshPattern*vec2(52.,26.);
     float area=max(fwidth(grid.x),fwidth(grid.y));
     float screen=max(cos(6.283*(grid.x+grid.y)),cos(6.283*(grid.x-grid.y)));
     float wire=smoothstep(.05,.59,screen);
     diffuseColor.rgb*=mix(.083+1.55*wire,.38,smoothstep(.24,.95,area));
   `,
      )
  }
  const head = mesh(mic, new T.SphereGeometry(1, 36, 24), grille, 0.128, -0.021, 0)
  head.rotation.z = PI / 2
  head.scale.set(0.038, 0.043, 0.038)
  head.userData.keep = true
  for (let [x, width, radius, mat] of [
    [-0.109, 0.005, 0.0182, alloy],
    [-0.103, 0.003, 0.0189, accent],
    [-0.076, 0.009, 0.0195, alloy],
    [0.067, 0.004, 0.022, accent],
    [0.075, 0.007, 0.022, alloy],
    [0.087, 0.014, 0.023, grip],
    [0.095, 0.005, 0.026, alloy],
    [0.127, 0.004, 0.0387, alloy],
  ])
    cyl(mic, mat, x, -0.021, 0, radius, width, radius, 28).rotation.z = PI / 2
  for (const side of [-1, 1]) {
    box(mic, black, -0.059, -0.021, side * 0.018, 0.028, 0.013, 0.004)
    box(mic, basic(0x67f7ef), -0.061, -0.021, side * 0.0205, 0.012, 0.004, 0.001)
    for (let k = 0; k < 3; k++)
      box(mic, accent, 0.047 + 0.004 * k, -0.021, side * 0.0207, 0.002, 0.014 - 0.002 * k, 0.001)
  }
}
function hand(p, d, holding) {
  const skin = complexion(d)
  egg(p, skin, 0, 0, 0, 0.042, 0.048, 0.032)
  egg(p, skin, 0, 0.025, 0, 0.038, 0.046, 0.033)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.019
    if (holding)
      tube(
        p,
        skin,
        [
          [x, -0.014, 0.003],
          [x, -0.047, 0.018],
          [x, -0.057, 0.055],
          [x, -0.031, 0.075],
        ],
        0.0093,
        10,
      )
    else {
      const end = [x * 1.29, -0.107 + 0.009 * Math.abs(j - 1), 0.036 + 0.004 * j]
      tube(p, skin, [[x, -0.014, 0.003], [x, -0.05, 0.001], [x * 1.16, -0.082, 0.016], end], 0.0105, 8)
      egg(p, skin, ...end, 0.0105)
    }
  }
  tube(
    p,
    skin,
    holding
      ? [
          [-0.033, 0.017, 0],
          [-0.05, 0.006, 0.031],
          [-0.041, -0.016, 0.067],
          [-0.019, -0.034, 0.075],
        ]
      : [
          [-0.033, 0.017, 0],
          [-0.05, 0.006, 0.018],
          [-0.061, -0.043, 0.031],
        ],
    0.014,
  )
  if (holding) {
    // The finger pads wrap around the shaft. Round the last phalanges and
    // inset a nail into the thumb so it reads correctly in a tight shot.
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.019
      egg(p, skin, x, -0.031, 0.075, 0.0094, 0.0095, 0.0091)
      egg(p, skin, x, -0.049, 0.027, 0.0104, 0.0114, 0.013)
    }
    egg(p, skin, -0.019, -0.034, 0.075, 0.0144, 0.013, 0.014)
    egg(p, skin, -0.046, -0.012, 0.061, 0.015, 0.014, 0.015)
    egg(
      p,
      skin.clone().lerp(new T.Color(0xbd8878), 0.32),
      -0.023,
      -0.029,
      0.086,
      0.0098,
      0.0066,
      0.003,
    ).rotation.z = -0.52
    microphone(p, d)
  }
}
// The MC has a gold broadcast mic, isolated monitor headphones and a branded cue card.
function boothKit(neck, torso, palm) {
  const h = group(neck, 0, 0.14, -0.012)
  const pad = std(0x10111b, { roughness: 0.82 })
  const rim = metal(0x383842)
  const arc = Array.from({ length: 26 }, (_, j) => {
    const a = (PI * j) / 25
    return [0.109 * cos(a), 0.014 + 0.139 * sin(a), -0.013]
  })
  tube(h, pad, arc, 0.012, 36, 7)
  tube(
    h,
    gold,
    arc.map(([x, y, z]) => [x * 1.065, y * 1.047, z + 0.003]),
    0.004,
    36,
    7,
  )
  for (const s of [-1, 1]) {
    egg(h, pad, s * 0.095, -0.009, 0, 0.0215, 0.052, 0.04)
    egg(h, rim, s * 0.112, -0.009, 0, 0.012, 0.042, 0.036)
    torus(h, gold, s * 0.121, -0.009, 0, 0.027, 0.0024, 32).rotation.y = PI / 2
    for (let j = -2; j <= 2; j++)
      box(h, gold, s * 0.124, -0.009, j * 0.006, 0.002, 0.032 - 0.009 * abs(j), 0.0034)
  }
  bake(h)
  const pin = group(torso, 0.098, 0.398, 0.146)
  pin.rotation.y = 0.28
  for (let j = -2; j <= 2; j++)
    box(pin, gold, j * 0.005, 0, 0, 0.003, 0.027 - 0.007 * abs(j), 0.003).rotation.z = -0.26
  bake(pin)
  const ink = canvas(512, 288, (g, w, h) => {
    g.fillStyle = '#101319'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#88ffcb'
    g.lineWidth = 6
    g.strokeRect(12, 12, w - 24, h - 24)
    g.textAlign = 'center'
    g.fillStyle = '#79ffcc'
    g.font = 'bold 30px Inter'
    g.fillText('M C   /   0 1', 256, 74)
    g.fillStyle = 'white'
    g.font = '125px Anton'
    g.fillText('CYPHER', 256, 220)
  })
  const skin = complexion(announcer)
  // Palm and curled fingers support the back, thumb wraps across the lower rim.
  egg(palm, skin, 0, 0.006, 0, 0.045, 0.05, 0.035)
  for (let j = -1.5; j < 2; j++) {
    const x = j * 0.019
    tube(
      palm,
      skin,
      [
        [x, 0, 0.007],
        [x, 0.042, 0.014],
        [x, 0.081 - 0.003 * j, 0.027],
        [x, 0.088 - 0.004 * j, 0.037],
      ],
      0.0094,
      9,
    )
  }
  tube(
    palm,
    skin,
    [
      [-0.028, 0.007, 0.018],
      [-0.047, 0.021, 0.039],
      [-0.037, 0.054, 0.064],
      [-0.018, 0.079, 0.068],
    ],
    0.014,
    10,
  )
  const card = group(palm, -0.051, 0.104, 0.052)
  box(card, black, 0, 0, 0, 0.246, 0.141, 0.007)
  sheet(card, basic(0xffffff, { map: ink }), 0, 0, 0.0043, 0.245, 0.14)
  for (let i = 0; i < 4; i++) box(card, 0xcfcfdc, 0, 0.039 - 0.023 * i, -0.004, 0.166, 0.004, 0.001)
}
export function trophy(scene) {
  const cup = group(scene)
  const base = metal(0x292126)
  const gleam = metal(0xffdf8e)
  cyl(cup, base, 0, 0.046, 0, 0.097, 0.08, 0.117, 12)
  cyl(cup, gold, 0, 0.011, 0, 0.119, 0.015, 0.119, 12)
  cyl(cup, gleam, 0, 0.088, 0, 0.099, 0.012, 0.099, 12)
  box(cup, gleam, 0, 0.05, 0.107, 0.13, 0.044, 0.005)
  const plaque = canvas(384, 100, (g) => {
    g.fillStyle = '#ffcf67'
    g.fillRect(0, 0, 384, 100)
    g.fillStyle = '#171413'
    g.textAlign = 'center'
    g.font = '66px Anton'
    g.fillText('CYPHER CUP', 192, 79)
  })
  sheet(cup, basic(0xffffff, { map: plaque }), 0, 0.051, 0.111, 0.127, 0.04)
  for (let j = 0; j < 4; j++) {
    const angle = j * PI * 0.5
    const path = Array.from({ length: 24 }, (_, i) => {
      const q = i / 23,
        a = angle + q * PI * 0.84,
        r = 0.055 + 0.045 * sin(q * PI)
      return [cos(a) * r, 0.093 + q * 0.194, sin(a) * r]
    })
    tube(cup, j % 2 ? gleam : gold, path, 0.01, 24, 6)
  }
  cyl(cup, gold, 0, 0.194, 0, 0.035, 0.21, 0.018, 24)
  egg(cup, gleam, 0, 0.338, 0, 0.087, 0.089, 0.087)
  for (let i = -5; i <= 5; i++)
    torus(
      cup,
      gold,
      0,
      0.338 + 0.013 * i,
      0,
      0.087 * Math.sqrt(1 - (i / 6.94) ** 2),
      i ? 0.0036 : 0.008,
      28,
    ).rotation.x = PI / 2
  for (let k = 0; k < 17; k++)
    torus(cup, gold, 0, 0.338, 0, 0.088, 0.00185, 24).rotation.y = (k * PI) / 17
  bake(cup)
  cup.traverse((o) => {
    o.layers.enable(1)
    o.castShadow = true
  })
  cup.visible = false
  return cup
}
export function person(parent, i, lead = false) {
  const d = lead ? (i === announcer.id ? announcer : roster[i]) : crew[i],
    rand = rng(436 + i),
    root = group(parent),
    torso = group(root),
    neck = group(torso, 0, 0.518, 0)
  const face = head(neck, d, lead, rand)
  const skin = complexion(d)
  const collar = group(torso)
  bust(collar, d)
  const chains = []
  root.userData.accessories = (k) => {
    if (!lead) return
    if (!chains[k]) {
      const part = (chains[k] = group(torso))
      const style = d.fits[k].style,
        depth = [0.203, 0.177, 0.153, 0.147, 0.171, 0.191, 0.181, 0.18, 0.153, 0.144][style]
      if (style !== 5 && d.links) neckChain(part, i % 2 ? ice : gold, 0.277, depth, true)
      if (style !== 5 && d.links === 2) neckChain(part, ice, 0.321, depth + 0.003, false)
      bake(part)
    }
    root.userData.necklace = chains[k]
    chains.forEach((part, j) => (part.visible = k === j))
  }
  root.userData.accessories(0)
  if (!lead) {
    const jewelry = group(torso)
    neckChain(jewelry, i < 3 ? gold : ice, 0.344, [0.166, 0.162, 0.194, 0.158, 0.218, 0.15][i], false)
    torus(jewelry, ice, 0, 0.329, [0.17, 0.169, 0.201, 0.167, 0.222, 0.159][i], 0.013, 0.0033, 16)
    bake(jewelry)
  }
  const limbs = [-1, 1].map((s) => {
    let [thigh, shin, foot, upper, lower, palm] = Array.from({ length: 6 }, () => group(root))
    if (lead && s < 0) hand(palm, d, true)
    if (!lead) {
      const accent = i < 3 ? gold : ice
      cyl(lower, coal, 0, -0.259, 0, 0.039, 0.041, 0.036, 23)
      for (let j = -1; j <= 1; j++)
        cyl(
          lower,
          j ? accent : basic(d.fits[0].trim),
          0,
          -0.258 + j * 0.015,
          0,
          0.0395 + j * 0.001,
          0.005,
          0.0395 + j * 0.001,
          23,
        )
    }
    if (lead) {
      const alloy = d.id % 2 ? ice : gold
      cyl(lower, metal(0x635f66), 0, -0.273, 0, 0.0375, 0.021, 0.0375, 24)
      for (let j = 0; j < 18; j++) {
        const a = (j * TAU) / 18
        box(
          lower,
          alloy,
          0.037 * sin(a),
          -0.273,
          0.037 * cos(a),
          0.011,
          0.021,
          0.004,
          0.001,
        ).rotation.y = a
      }
      if (s === 1) {
        const watch = group(lower, 0.038, -0.273, 0)
        watch.rotation.z = -PI * 0.5
        cyl(watch, alloy, 0, 0, 0, 0.021, 0.011, 0.021, 24)
        cyl(watch, 0x1a1c2a, 0, 0.006, 0, 0.017, 0.002, 0.017, 24)
        for (let j = 0; j < 12; j++) {
          const a = (j * TAU) / 12
          egg(watch, ice, 0.014 * sin(a), 0.007, 0.014 * cos(a), 0.0012)
        }
        rod(watch, ice, [0, 0.008, 0], [0.003, 0.008, 0.01], 0.00087)
        rod(watch, ice, [0, 0.008, 0], [-0.012, 0.008, -0.006], 0.00083)
      } else {
        egg(lower, skin, 0, -0.296, 0, 0.035, 0.034, 0.032)
        for (let j of [-1, 1])
          torus(palm, alloy, j * 0.022, -0.043, 0.015, 0.0116, 0.0022, 17).rotation.y = PI / 2
      }
    }
    for (const p of [thigh, shin, foot, upper, lower, palm]) bake(p)
    return { thigh, shin, foot, upper, lower, palm, s }
  })
  bodyDetails(torso, limbs, d, lead, i)
  if (d === announcer) boothKit(neck, torso, limbs[1].palm)
  root.userData.updateRig = dress(root, torso, limbs, d, i, lead, skin)
  root.userData.feet = limbs.map((l) => l.foot)
  root.scale.set(d.height * d.width, d.height, d.height)
  root.userData.face = face
  root.traverse((o) => {
    if (o.isMesh) {
      o.layers.enable(1)
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  return { root, torso, neck, face, limbs, lead, i, d }
}
