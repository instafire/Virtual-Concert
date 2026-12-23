import { grounded, genreOf } from './genres.js'
import { mod, layouts, smooth } from './steps.js'

// The outer and inner pairs have different phrasing and movement ranges.
// The timing offsets are in beats and close completely for shared stops.
export const traits = [
  { name: 'Dash', power: 1.09, groove: 1.05, lag: -0.017, roll: 0.74 },
  { name: 'Lumi', power: 0.96, groove: 1.21, lag: 0.033, roll: 1.16 },
  { name: 'Knell', power: 1.04, groove: 0.91, lag: 0.015, roll: 0.94 },
  { name: 'Rin', power: 1, groove: 1.13, lag: -0.012, roll: 1.19 },
  { name: 'Ace', power: 1.11, groove: 1, lag: 0.025, roll: 0.85 },
  { name: 'Skye', power: 0.99, groove: 1.17, lag: 0.043, roll: 1.04 },
]
const answerBank = [
  [0, 8, 10, 147, 146, 148],
  [144, 157, 159, 0, 148, 9],
  [14, 18, 163, 166, 150, 147],
  [26, 170, 171, 145, 8, 33],
  [24, 27, 153, 168, 145, 34],
  [0, 8, 4, 27, 144, 157],
  [0, 8, 148, 156, 157, 10],
]
const solos = [2, 4, 0, 3, 1, 5]
export function section(beat, plan) {
  const bar = Math.floor(beat / 4)
  if (plan.spot != null) return { kind: 'Spotlight', bar, solo: plan.spot }
  const solo = solos[mod(Math.floor(bar / 4), 6)]
  const kind = plan.battle
    ? 'Exchange'
    : plan.dance !== 0
      ? 'Unison'
      : ['Unison', 'Ripple', 'Spotlight', 'Answer'][mod(bar, 4)]
  return { kind, bar, solo }
}
export function direct(i, k, beat, plan) {
  const { kind, bar, solo } = section(beat, plan)
  const artist = traits[i],
    side = i < 3 ? -1 : 1
  const phase = mod(beat, 4)
  // The ramps are longer than 1.5 times the maximum delay. Local time cannot reverse.
  const end = smooth((4 - phase) / 1.03) * smooth(phase / 1.03)
  const floor = grounded(k)
  const exchange = kind === 'Exchange'
  const spotlight = kind === 'Spotlight'
  const lead = exchange
    ? (mod(bar, 2) === 0) === side < 0
    : spotlight
      ? i === solo
      : kind === 'Answer'
        ? side === (mod(Math.floor(bar / 4), 2) ? 1 : -1)
        : true
  const follow = !lead && !floor
  let key = k
  if (follow) {
    const bank = answerBank[genreOf(k)]
    key = bank[mod(Math.floor(bar / 2) + (i === 1 || i === 4 ? 2 : 0), bank.length)]
  }
  // The hand-off resolves on the same downbeat on both sides.
  let lag = kind === 'Ripple' ? (mod(Math.floor(bar / 4), 2) ? 5 - i : i) * 0.112 : follow ? 0.128 : 0
  if (floor) lag = 0
  const time = floor ? beat : beat - (lag + artist.lag) * end
  return {
    key,
    time,
    lead,
    accent: spotlight && lead,
    follow,
    role: kind,
    profile: artist,
    watch: follow && spotlight ? solo : null,
  }
}
export function interpret(p, s, cue, beat, drive, air, space) {
  if (grounded(cue.key)) return
  const { profile, follow, accent } = cue
  const pulse = (0.5 + 0.5 * Math.cos(beat * Math.PI * 2)) ** 3
  const sway = Math.sin(beat * Math.PI)
  const hit = 0.5 + 0.5 * Math.sin(beat * Math.PI * 2 - 0.86)
  const energy = (drive - 0.5) * 0.13
  const size = Math.min(space, (follow ? 0.84 : accent ? 1.12 : 1) * profile.power + energy)
  p.arm.x = 0.21 * s + (p.arm.x - 0.21 * s) * size
  p.arm.z *= size
  p.arm.y =
    1.22 + (p.arm.y - 1.22) * (0.94 + 0.08 * profile.groove + (follow ? -0.18 : accent ? 0.1 : 0))
  p.hip *= Math.min(1.16, profile.groove)
  p.tilt += sway * (profile.groove - 1) * 0.149
  p.lean += pulse * (0.014 + 0.036 * drive)
  p.bend = Math.max(0.006, p.bend + 0.031 * drive * pulse + 0.017 * hit * (profile.power - 0.43))
  p.twist *= 0.95 + profile.groove * 0.084
  p.nod += 0.073 * pulse * (0.7 + air)
  p.elbow += 0.116 * sway * s * profile.groove
  p.wrist += 0.153 * Math.sin(beat * Math.PI * 2 - 0.66) * profile.roll
  p.roll += s * 0.182 * Math.cos(beat * Math.PI - 0.48) * profile.roll
}

// Uncrossed lanes, a two-count transfer between phrases, then a small separation pass.
// Keep stage center clear for the singer and the MC, and stay off the front monitors.
const patterns = [
  [
    [4.58, -0.8],
    [3.08, -0.07],
    [1.59, 0.53],
  ],
  [
    [4.37, 0.69],
    [3.01, -0.64],
    [1.41, 0.02],
  ],
  [
    [4.59, -0.69],
    [3.03, 0.2],
    [1.36, -0.86],
  ],
  [
    [4.43, 0.47],
    [3.06, -0.54],
    [1.51, -1.21],
  ],
  [
    [4.53, -1.42],
    [3.12, -0.39],
    [1.77, 0.81],
  ],
  [
    [4.28, 0.82],
    [3.01, -0.61],
    [1.39, 0.58],
  ],
]
export function positions(form, beat, plan, preview, battle) {
  const auto = form === layouts.length && !battle && !preview
  const { bar, solo, kind } = section(beat, plan)
  const block = Math.floor(bar / 2),
    w = smooth(mod(beat, 8) / 1.85)
  const targets = traits.map((_, i) => {
    const side = i < 3 ? -1 : 1,
      j = i < 3 ? i : 5 - i
    const base = layouts[form] || layouts[0]
    let [x, z] = base[j]
    if (battle && j === 2) {
      x = 0.76
      z = -0.83
    }
    if (auto) {
      const prev = patterns[mod(block - 1, patterns.length)][j],
        next = patterns[mod(block, patterns.length)][j]
      x = prev[0] + (next[0] - prev[0]) * w
      z = prev[1] + (next[1] - prev[1]) * w
      if (plan.mode === 4 && kind === 'Spotlight') {
        const step = smooth(mod(beat, 4) / 1.18) * smooth((4 - mod(beat, 4)) / 1.31)
        if (i === solo) {
          z += (1.37 - z) * step
          x += 0.15 * step
        } else z -= 0.24 * step
      }
    }
    return { x: x * side, z, space: 1.22 }
  })
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < 6; i++)
      for (let j = i + 1; j < 6; j++) {
        const a = targets[i],
          b = targets[j],
          dx = b.x - a.x,
          dz = b.z - a.z
        const d = Math.max(0.001, Math.hypot(dx, dz))
        if (auto && d < 1.59) {
          const shift = ((1.59 - d) / d) * 0.5
          a.x -= dx * shift
          b.x += dx * shift
          a.z -= dz * shift
          b.z += dz * shift
        }
        if (pass === 2) {
          const cap = Math.max(0.75, Math.min(1.22, (d - 0.29) / 1.14))
          a.space = Math.min(a.space, cap)
          b.space = Math.min(b.space, cap)
        }
      }
  return targets
}
