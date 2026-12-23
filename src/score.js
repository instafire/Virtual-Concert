import { direct, interpret } from './director.js'
import { firstCrew, crewSteps } from './crew.js'
import { genres, indices, grounded, exchanges, exchangesStart } from './genres.js'
import { move, steps, mod, smooth, routineID } from './steps.js'
export const rhythms = ['Together', 'Ripple', 'Call & response', 'Split crews', 'Adaptive']
export const matches = ['Solo lead', 'Groove', 'Match crew']
// Zero-based indices. Each set travels across all six families before repeating.
const legacy = [
  24, 6, 12, 20, 31, 9, 1, 33, 4, 26, 18, 35, 14, 8, 3, 29, 15, 34, 10, 23, 2, 17, 27, 30, 13, 19, 5, 16,
  25, 7, 21, 0, 28, 11, 22, 32,
]
const classic = genres.map((_, i) => indices(i))
const sets = [...classic, indices(6)]
const battleSet = exchanges.map((_, i) => exchangesStart + i)
const sequence = indices(0).flatMap((_, i) => [
  ...legacy.slice(i * 2, i * 2 + 2),
  ...sets[5].slice(i * 2, i * 2 + 2),
  ...classic.map((group, j) => group[(i + 4 * j) % 20]),
  ...(i % 2 === 0 && i / 2 < battleSet.length ? [battleSet[i / 2]] : []),
])
const starts = [0, 11, 23, 37]
export const defaults = () => ({
  counts: 8,
  set: -1,
  mode: 4,
  match: 1,
  anchor: 0,
  rate: 1,
  routine: [24, 6, 12, 20, 30, 35],
  offset: 0,
})
export function score(state, artist, battle = false) {
  const dance = battle ? 0 : state.dance
  const routine = dance === routineID
  const themed = !battle && dance === 0 && !!sets[state.set]
  const per = battle || themed ? 4 : state.counts
  const list = battle ? battleSet : routine ? state.routine : themed ? sets[state.set] : sequence
  const offset = battle || routine || themed ? 0 : starts[artist % 4]
  return {
    dance,
    per,
    list,
    offset,
    artist,
    mode: battle ? 4 : state.mode,
    battle,
    mix: battle ? 0.52 : [0, 0.53, 1][state.match],
    anchor: routine || themed ? state.anchor : 0,
    rate: battle ? 1 : state.rate,
  }
}
export function cue(t, plan, delay = 0) {
  const beat = (t - plan.anchor) * plan.rate - delay
  const phrase = Math.floor(beat / plan.per)
  const phase = mod(beat, plan.per)
  const index = mod(phrase + plan.offset, plan.list.length)
  const fixed = plan.dance > 0 && plan.dance !== routineID
  const k = fixed ? plan.dance - 1 : plan.list[index]
  return { beat, phase, k, index }
}
function mixPose(p, q, a) {
  for (const key in p) {
    if (key === 'arm') p.arm.lerp(q.arm, 1 - a)
    else if (key === 'turn' || key === 'lean' || key === 'pitch')
      p[key] = q[key] + Math.atan2(Math.sin(p[key] - q[key]), Math.cos(p[key] - q[key])) * a
    else p[key] = p[key] * a + q[key] * (1 - a)
  }
  return p
}
export function sampleDancer(o, t, plan, preview, dt) {
  const { i, lead } = o
  const f = lead ? 1 : i < 3 ? -1 : 1
  const index = i < 3 ? i : 5 - i
  const delay = lead ? 0 : plan.mode === 1 ? i * 0.25 : plan.mode === 2 && f === 1 ? 0.5 : 0
  const { k, beat } = cue(t, plan, delay)
  const style = plan.mode
  let key = k,
    time = beat
  let assignment = null
  if (!lead) {
    if (preview) key = [4, 3, 0][index]
    else if (style === 4) {
      assignment = direct(i, k, beat, plan)
      key = assignment.key
      time = assignment.time
    } else if (style === 3 && f === 1)
      key =
        k >= firstCrew
          ? firstCrew + mod(k - firstCrew + 6, crewSteps.length)
          : k >= exchangesStart
            ? exchangesStart + mod(k - exchangesStart + 4, battleSet.length)
            : k < 36
              ? (k + 6) % 36
              : 36 + 20 * Math.floor((k - 36) / 20) + ((k - 36 + 6) % 20)
    else if (style === 2 && (Math.floor(t / 4) % 2 === 0) !== f < 0) key = 8
    if (!preview && key === 4 && style === 0) time -= 0.155 * i
  }
  if (lead && grounded(key)) key = key === 98 ? 97 : 116 + ((key - 121) % 5)
  const sample = (s) => move(key, time, s, f)
  const poses = [sample(-1), sample(1)]
  o.role = assignment
  if (assignment)
    poses.forEach((p, j) =>
      interpret(p, j ? 1 : -1, assignment, time, plan.drive ?? 0.5, plan.air ?? 0.4, o.room ?? 1.12),
    )
  // Capture the outgoing pose once. Crossfade from it on a cut, even if the new cue
  // came from the keyboard halfway through a bar. Seeking skips the old blend.
  const mark = [key, style, plan.rate, preview].join('/')
  const seek = o.lastBeat !== undefined && Math.abs(t - o.lastBeat) > 1.12
  if (dt < 0 || seek) o.blendSource = null
  else if (o.mark !== mark && o.lastPose) {
    o.blendSource = o.lastPose
    o.transition = 0
  }
  if (o.blendSource) {
    const changeLevel = poses[1].ground || o.blendSource[1].ground
    o.transition += Math.max(0, dt) / (changeLevel ? 0.426 : 0.29)
    if (o.transition >= 1) o.blendSource = null
    else for (let j = 0; j < 2; j++) mixPose(poses[j], o.blendSource[j], smooth(o.transition))
  }
  o.mark = mark
  o.lastBeat = t
  o.lastPose = poses.map((p) => ({ ...p, arm: p.arm.clone() }))
  return { poses, beat, key }
}

// Each relay performer has a four-bar signature. The sequence resets at the
// handoff, while the six crew members keep rotating their solo assignments.
export const relayPhrases = [
  [36, 145, 170, 34],
  [56, 66, 158, 75],
  [40, 8, 152, 46],
  [77, 144, 165, 86],
  [13, 148, 53, 137],
  [57, 69, 161, 74],
  [102, 99, 171, 103],
  [64, 82, 160, 68],
  [105, 168, 172, 102],
  [76, 84, 167, 88],
  [44, 155, 150, 37],
  [18, 21, 157, 22],
  [144, 157, 156, 71],
  [104, 109, 169, 173],
  [61, 72, 163, 70],
  [24, 27, 176, 178],
]
// Two signature bars for each dancer. Other dancers face the soloist and answer.
const solos = [
  [152, 170],
  [165, 166],
  [159, 157],
  [161, 167],
  [171, 173],
  [154, 163],
]
export function relayPlan(pass) {
  const plan = score({ ...defaults(), dance: 0 }, pass.current)
  plan.per = 4
  plan.offset = 0
  plan.mix = 0.31
  plan.list = relayPhrases[pass.current]
  plan.anchor = 8
  if (pass.spot != null) {
    plan.spot = pass.spot
    plan.list = solos[pass.spot]
    plan.mix = 0.14
  }
  if (pass.part !== 'verse') {
    plan.anchor = 0
    plan.list = pass.part === 'intro' ? [8, 148] : [179]
    plan.mode = 0
  }
  return plan
}
