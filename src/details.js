// Additive character detail layer. Everything here only ADDS small meshes on
// top of the existing builds — no existing geometry, material, animation or
// behaviour is touched. Choices are driven by each character's own definition
// (hair, tint, accent, ear, cap, beard…) plus a deterministic seeded rng keyed
// to the character's name, so artists and their dancer counterparts differ.
import * as T from 'three'
import { PI, rng, group, box, egg, cyl, torus, tube, std, metal, bake } from './parts.js'

const gold = metal(0xffc04d),
  ice = metal(0xdedceb)
const seedOf = (d) => {
  let h = 2166136261
  const key = (d.name || '?') + '|' + (d.hair || '') + '|' + (d.dancer || 0)
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return rng(h >>> 0)
}
const shadeOf = (hex, f) => new T.Color(hex).multiplyScalar(f)

// Head-local detail, called from faces.head() just before its bake() so the
// pieces merge into the head's existing draw calls. Positions mirror the
// anchors faces.js already uses (eyes x ±0.032 y≈0, earring anchor
// ±0.081 / -0.042 / -0.071, cap group at z -0.081).
export function headDetails(g, d, skin) {
  const rand = seedOf(d)
  const alloy = (d.id || 0) % 2 ? ice : gold
  const skinTone = skin ?? new T.Color(0xffffff)
  const earSkin = std(0xffffff)
  earSkin.color.copy(skinTone).multiplyScalar(0.93)
  const earInner = std(0xffffff)
  earInner.color.copy(skinTone).multiplyScalar(0.76)
  // Ear shells under the existing earring anchors.
  for (const s of [-1, 1]) {
    const outer = egg(g, earSkin, s * 0.0775, -0.04, -0.062, 0.0115, 0.023, 0.018)
    outer.rotation.set(0, s * 0.38, s * -0.1)
    const inner = egg(g, earInner, s * 0.0835, -0.041, -0.06, 0.005, 0.0115, 0.0095)
    inner.rotation.set(0, s * 0.38, s * -0.1)
  }
  if (d.ear) {
    // A second, smaller stud above each existing earring.
    for (const s of [-1, 1]) egg(g, alloy, s * 0.0805, -0.0195, -0.0655, 0.0028)
  } else if (rand() < 0.5) {
    // Characters defined without earrings: a single subtle stud, seeded side.
    const s = rand() < 0.5 ? -1 : 1
    egg(g, rand() < 0.5 ? gold : ice, s * 0.0825, -0.042, -0.0705, 0.0032)
  }
  // Fine wisps along the front hairline where the hair system leaves the
  // hairline bare (mesh hair only — curls, ponytails and headwear excluded,
  // they already carry their own strand work).
  const bare =
    !d.cap &&
    !d.beanie &&
    d.hair &&
    !['afro01', 'ponytail01'].includes(d.hair) &&
    ![0, 5, 13].includes(d.id)
  if (bare) {
    for (let j = 0; j < 6; j++) {
      const t = j / 5 - 0.5,
        x = t * 0.082
      const c = shadeOf(d.tint, 0.5 + rand() * 0.32)
      tube(
        g,
        c,
        [
          [x, 0.062 + 0.013 * (1 - 4 * t * t), 0.021 - 0.012 * Math.abs(t)],
          [x + 0.004 * Math.sign(t || 1), 0.05 + 0.011 * (1 - 4 * t * t), 0.03 - 0.01 * Math.abs(t)],
          [x + 0.007 * Math.sign(t || 1), 0.037 + 0.008 * (1 - 4 * t * t), 0.033 - 0.008 * Math.abs(t)],
        ],
        0.0011,
        6,
        4,
      )
    }
  }
  // A small clip for the longer straight styles, seeded side and finish.
  if (['bob01', 'bob02', 'long01', 'braid01'].includes(d.hair) && rand() < 0.72) {
    const s = rand() < 0.5 ? -1 : 1
    const clip = box(g, rand() < 0.5 ? gold : ice, s * 0.071, 0.05, -0.002, 0.017, 0.005, 0.003)
    clip.rotation.set(0.1, s * 0.42, s * 0.5)
    egg(g, metal(d.accent), s * 0.0735, 0.0505, 0.0015, 0.0026)
  }
  // Nose stud for the makeup looks — a pin head on the seeded nostril wing.
  if (d.makeup && rand() < 0.62) {
    const s = rand() < 0.5 ? -1 : 1
    egg(g, ice, s * 0.0155, -0.0435, 0.0365, 0.0016)
  }
  if (d.cap) {
    // Back strap and buckle on the cap band (band back sits at z ≈ -0.210).
    const strap = shadeOf(d.cap, 0.68)
    box(g, strap, 0, 0.05, -0.2105, 0.058, 0.021, 0.004)
    box(g, alloy, 0, 0.05, -0.2135, 0.021, 0.0135, 0.003)
    box(g, strap, 0, 0.05, -0.2145, 0.013, 0.006, 0.002)
  }
  if (d.beanie) {
    // Woven label patch on the front of the beanie rim.
    box(g, shadeOf(d.accent ?? 0x888888, 0.9), 0, 0.03, 0.0528, 0.023, 0.013, 0.0025)
    box(g, 0xf2ead8, 0, 0.03, 0.0542, 0.015, 0.0022, 0.0012)
  }
}

// Body detail, called from cast.person() once the limbs exist. The belt is
// built in its own group and baked; cuff rings ride the forearm groups the
// animation already drives. Nothing here alters the outfit meshes.
export function bodyDetails(torso, limbs, d, lead, i) {
  const alloy = (d.id || i || 0) % 2 ? ice : gold
  const style = d.fits?.[0]?.style
  // Belt + buckle at the waist (torso origin is the hip). Skipped over the
  // puffer hem, the tailored suit's own waist piece and the overalls bib.
  if (![0, 5, 6].includes(style)) {
    const belt = group(torso)
    const leather = std(0x1a140f, { roughness: 0.58 })
    const band = torus(belt, leather, 0, 0.045, 0, 1, 0.085, 48)
    band.rotation.x = PI / 2
    band.scale.set(0.152, 0.118, 0.16)
    for (const a of [0.7, 1.85, 3.44, 4.59]) {
      const loop = box(belt, leather, 0.152 * Math.sin(a), 0.045, 0.118 * Math.cos(a), 0.013, 0.037, 0.005)
      loop.rotation.y = a
    }
    box(belt, alloy, 0, 0.045, 0.1175, 0.052, 0.034, 0.006)
    box(belt, leather, 0, 0.045, 0.1185, 0.037, 0.02, 0.006)
    box(belt, alloy, 0.004, 0.045, 0.1195, 0.003, 0.016, 0.004)
    bake(belt)
  }
  // A slim cuff ring just above the wrist on each forearm — trim colour for
  // the artists, the source artist's accent for the dancers.
  const cuff = std(lead ? (d.fits?.[0]?.trim ?? 0xcccccc) : (d.accent ?? 0xcccccc), { roughness: 0.5 })
  for (const l of limbs) cyl(l.lower, cuff, 0, -0.238, 0, 0.0405, 0.007, 0.0405, 20)
}
