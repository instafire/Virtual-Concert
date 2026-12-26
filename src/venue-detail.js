// Static shop details are baked with the host object. All venue plates share one neutral, mipmapped atlas.
import * as T from 'three'
import { box, group, rod, metal, canvas, tube, PI } from './parts.js'
const pewter = metal(0x91949c),
  steel = metal(0x4c525c),
  dark = 0x10131a,
  reflector = 0xe4c78a
const plateText = [
  ['RF  /  SYSTEM', 'ARRAY', 'FLY  ·  IN  /  OUT'],
  ['STAGE  /  L', 'MON 01', 'PATCH  /  A1'],
  ['STAGE  /  R', 'MON 02', 'PATCH  /  A2'],
  ['AUDIO  /  RACK', 'CYPHER LIVE', 'CONTROL  /  48 kHz'],
  ['ROAD  /  CASE', 'TOUR AUDIO', 'CONTENTS  ·  FRAGILE'],
  ['CONTROL  /  DESK', 'FOH', 'STAGE NETWORK'],
  ['LIVE  /  ACCESS', 'TIER 01', 'PIT  +  FLOOR'],
  ['LIVE  /  ACCESS', 'TIER 02', 'UPPER GALLERY'],
]
let atlas, plateMat
function plateMaterial() {
  if (plateMat) return plateMat
  atlas = canvas(1024, 512, (g) => {
    for (let i = 0; i < 8; i++) {
      const x = (i % 2) * 512,
        y = Math.floor(i / 2) * 128
      g.save()
      g.translate(x, y)
      g.fillStyle = '#242a2d'
      g.fillRect(0, 0, 512, 128)
      g.fillStyle = '#ced1c2'
      g.fillRect(7, 7, 498, 114)
      g.fillStyle = i < 3 ? '#b57425' : '#404c4d'
      g.fillRect(13, 13, 140, 102)
      g.fillStyle = '#fcf1d6'
      g.font = 'bold 13px Arial'
      g.fillText('STUDIO 11', 28, 44)
      for (let k = 0; k < 22; k++) g.fillRect(28 + k * 4, 58, 1 + ((k * 5) % 3), 30 + (k % 3) * 2)
      g.fillStyle = '#242a2d'
      g.font = 'bold 16px Arial'
      g.fillText(plateText[i][0], 167, 37)
      g.font = 'bold 38px Arial'
      g.fillText(plateText[i][1], 164, 77, 328)
      g.font = 'bold 13px Arial'
      g.fillText(plateText[i][2], 167, 102)
      g.fillStyle = '#777e78'
      for (const yy of [14, 113])
        for (const xx of [11, 501]) {
          g.beginPath()
          g.arc(xx, yy, 2.4, 0, Math.PI * 2)
          g.fill()
        }
      g.restore()
    }
  })
  plateMat = new T.MeshStandardMaterial({ map: atlas, roughness: 0.62, metalness: 0.12 })
  return plateMat
}
export function markPlate(parent, id, x, y, z, w, h, back = false) {
  const n = group(parent, x, y, z)
  if (back) n.rotation.y = Math.PI
  n.userData.plate = { id, w, h }
}
export function packPlates(parent) {
  parent.updateWorldMatrix(true, true)
  const inv = parent.matrixWorld.clone().invert(),
    v = new T.Vector3()
  const positions = [],
    uv = [],
    ids = []
  parent.traverse((n) => {
    const a = n.userData.plate
    if (!a) return
    const j = positions.length / 3,
      mtx = new T.Matrix4().multiplyMatrices(inv, n.matrixWorld)
    const left = (a.id % 2) * 0.5,
      top = Math.floor(a.id / 2) * 0.25
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(
        ...v
          .set(x * a.w * 0.5, y * a.h * 0.5, 0)
          .applyMatrix4(mtx)
          .toArray(),
      )
      uv.push(left + (x < 0 ? 0.003 : 0.497), 1 - top - (y < 0 ? 0.247 : 0.003))
    }
    ids.push(j, j + 1, j + 2, j, j + 2, j + 3)
  })
  if (!ids.length) return
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, plateMaterial())
  mesh.name = 'Venue service plates'
  parent.add(mesh)
}
export function stackHardware(q) {
  for (const s of [-1, 1]) {
    box(q, steel, s * 0.423, 0.054, 0.323, 0.019, 0.145, 0.012)
    for (const y of [-0.101, 0.092]) {
      box(q, pewter, s * 0.403, y, 0.324, 0.026, 0.013, 0.011)
      box(q, dark, s * 0.403, y, 0.331, 0.013, 0.0028, 0.003)
    }
  }
}
export function wedgeHardware(q, side) {
  markPlate(q, side < 0 ? 1 : 2, -0.15, -0.018, 0.247, 0.202, 0.055)
  for (const s of [-1, 1]) {
    box(q, steel, s * 0.352, 0.015, 0.244, 0.062, 0.105, 0.012)
    for (let j = -1; j < 2; j++) box(q, dark, s * 0.352, 0.015 + j * 0.024, 0.252, 0.042, 0.008, 0.005)
    for (const z of [-0.15, 0.14]) box(q, pewter, s * 0.376, 0.186, z, 0.018, 0.004, 0.017)
  }
}
export function flightHardware(q, w, h) {
  markPlate(q, 4, -0.19 * w, h * 0.57, 0.33, 0.24 * w, 0.063 * w)
  for (const s of [-1, 1]) {
    box(q, steel, s * w * 0.283, h - 0.129, 0.388, 0.048, 0.021, 0.01)
    for (const dy of [-0.043, 0.044])
      box(q, pewter, s * w * 0.282, h - 0.119 + dy, 0.388, 0.012, 0.008, 0.003)
    for (let j = 0; j < 5; j++)
      box(q, pewter, s * w * 0.475, h * (0.2 + j * 0.135), 0.351, 0.011, 0.011, 0.007)
  }
}
export function deckTrim(stage) {
  for (let s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (1.5 + i * 1.65),
        z = 3.98
      // White cloth spike tape, intentionally behind the front lip and clear of the performers.
      box(stage, 0xa6a391, x, 0.007, z, 0.157, 0.003, 0.022)
      box(stage, 0xa6a391, x, 0.0074, z - 0.041, 0.022, 0.003, 0.092)
    }
    for (let [x, z] of [
      [5.91, -4.19],
      [7.98, -2.95],
      [7.05, 0.545],
      [8.56, 3.5],
    ]) {
      const deck = group(stage, s * x, 0.025, z)
      box(deck, steel, 0, 0, 0, 0.59, 0.048, 0.58)
      for (let a of [-1, 1])
        for (let b of [-1, 1]) {
          box(deck, pewter, a * 0.238, 0.03, b * 0.233, 0.048, 0.024, 0.047)
          box(deck, dark, a * 0.238, 0.044, b * 0.233, 0.019, 0.004, 0.016)
        }
      for (let h of [0.27, 1.62]) {
        for (let a of [-1, 1]) {
          box(deck, pewter, a * 0.18, h, 0, 0.054, 0.058, 0.4)
          box(deck, steel, 0, h, a * 0.18, 0.38, 0.044, 0.05)
        }
      }
    }
    // Bound cable looms and strain relief next to the front light positions.
    for (let i = 0; i < 2; i++) {
      const z = 3.5 + i * 0.034
      tube(
        stage,
        dark,
        [
          [s * 3.23, 0.035, z],
          [s * 3.57, 0.023, z - 0.04],
          [s * 3.9, 0.02, z + 0.18],
          [s * 4.28, 0.022, z + 0.25],
          [s * 4.63, 0.024, z + 0.19],
        ],
        0.009,
        13,
        5,
      )
    }
    for (let i = 0; i < 3; i++)
      box(stage, reflector, s * (3.6 + i * 0.42), 0.034, 3.52 + i * 0.083, 0.029, 0.003, 0.072)
    for (let i = 0; i < 4; i++) {
      let x = s * (1.1 + i * 1.68)
      for (let z of [3.89, 4.27]) {
        box(stage, pewter, x, 0.005, z, 0.024, 0.004, 0.024)
        box(stage, dark, x, 0.008, z, 0.016, 0.002, 0.004)
      }
    }
  }
}
export function deckConsole(q) {
  markPlate(q, 3, 0, 0.35, 0.391, 0.31, 0.079)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) box(q, steel, s * (0.3 + j * 0.048), 0.79, 0.393, 0.025, 0.064, 0.016)
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * 2 * j) / 12
      box(
        q,
        j % 3 ? pewter : reflector,
        s * 0.61 + 0.206 * Math.sin(a),
        1.049,
        0.206 * Math.cos(a),
        0.008,
        0.004,
        0.016,
      ).rotation.y = a
    }
    // Routed headphone jack, connector ferrule and the strain-relief collar.
    rod(q, pewter, [s * 0.24, 0.79, 0.398], [s * 0.24, 0.79, 0.438], 0.024, 0.021, 10)
  }
}
export function lampHousing(q) {
  for (const s of [-1, 1]) {
    box(q, steel, s * 0.377, 0, 0.008, 0.023, 0.22, 0.256)
    for (let j = -1; j <= 1; j++) box(q, dark, s * 0.388, j * 0.045, 0.014, 0.008, 0.018, 0.14)
    box(q, pewter, s * 0.328, 0.086, 0.125, 0.021, 0.017, 0.005)
    box(q, pewter, s * 0.328, -0.086, 0.125, 0.021, 0.017, 0.005)
  }
}
export function tierTrim(q, j, t, y, z, w) {
  for (const s of [-1, 1]) {
    box(q, steel, s * w * 0.447, y + 0.434, z - 0.025, 0.064, 0.055, 0.062)
    box(q, pewter, s * w * 0.447, y + 0.915, z - 0.023, 0.072, 0.045, 0.063)
    if (j % 2 === 0) box(q, reflector, s * w * 0.44, y - 0.147, z - 0.105, 0.077, 0.019, 0.017)
  }
  if (j % 3 === 0) markPlate(q, t ? 7 : 6, 0, y - 0.405, z - 0.104, w * 0.38, 0.14, true)
}
