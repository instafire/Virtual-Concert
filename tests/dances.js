import { positions, direct } from '../src/director.js'
import { genres, indices, grounded } from '../src/genres.js'
import assert from 'node:assert/strict'
import { move, steps, layouts } from '../src/steps.js'
import { score, cue, defaults, sampleDancer } from '../src/score.js'
const sequences = new Set()
for (let k = 0; k < steps.length; k++) {
  let path = []
  for (let j = 0; j < 16 * 60; j++) {
    const t = j / 60
    const poses = [-1, 1].map((s) => move(k, t, s, 1))
    for (const [i, p] of poses.entries()) {
      const prev = move(k, t - 1 / 60, i ? 1 : -1, 1)
      const values = [...Object.values(p).filter((v) => typeof v === 'number'), ...p.arm.toArray()]
      assert(values.every(Number.isFinite))
      if (!(j % 11)) path.push(values.map((v) => v.toFixed(2)))
      assert(p.y >= 0 && p.y < (k < 36 ? 0.56 : 1.89))
      assert(p.arm.distanceTo(prev.arm) < 0.23, steps[k] + ' has a wrist discontinuity')
      assert(
        Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z) < (k >= 36 ? 0.075 : 0.064),
        steps[k] + ' has a foot discontinuity',
      )
    }
    assert(
      Math.abs(poses[1].hip - poses[0].hip) < 1e-6 && Math.abs(poses[1].lean - poses[0].lean) < 1e-6,
      steps[k] + ' posture mismatch',
    )
    if (k >= 36 && poses[0].jump === 0 && Math.min(...poses.map((p) => p.y)) > 0.06)
      assert(poses.some((p) => p.support > 0.5) || k === 133, steps[k] + ' has no support at ' + t)
    if (k < 36 && k !== 25 && k !== 31)
      assert(Math.min(...poses.map((p) => p.y)) <= 0.06, steps[k] + ' has no planted foot at ' + t)
  }
  sequences.add(JSON.stringify(path))
}
assert.equal(sequences.size, 180)
assert.equal(new Set(steps).size, 180)
for (let g = 0; g < genres.length; g++) {
  const set = score({ ...defaults(), dance: 0, mode: 0, set: g }, 0)
  const ids = indices(g)
  assert.equal(ids.length, 20)
  assert.deepEqual(
    ids,
    ids.map((_, i) => cue(i * 4, set).k),
  )
  assert.equal(cue(80, set).k, ids[0])
  for (let i = 0; i < 20; i++) {
    const lead = sampleDancer({ lead: true, i: 0 }, i * 4 + 0.5, set, false, 0)
    assert(!grounded(lead.key))
    for (let j = 0; j < 6; j++) {
      const pose = sampleDancer({ lead: false, i: j }, i * 4 + 0.5, set, false, 0)
      assert.equal(pose.key, ids[i])
    }
  }
}
const battle = score(defaults(), 15, true)
assert.deepEqual(
  Array.from({ length: 8 }, (_, i) => cue(i * 4, battle).k),
  indices(5).slice(-8),
)
for (let artist = 0; artist < 16; artist++) {
  const plan = score({ ...defaults(), dance: 0 }, artist)
  const set = new Set(steps.map((_, i) => cue(i * 8, plan).k))
  assert.equal(set.size, steps.length)
  for (let mode = 0; mode < 5; mode++) {
    plan.mode = mode
    for (let i = 0; i < 6; i++) {
      const o = { i, lead: false }
      for (let n = 0; n < 300; n++) {
        const q = sampleDancer(o, n * 0.23, plan, false, 1 / 30)
        assert(q.poses.every((p) => p.arm.toArray().every(Number.isFinite)))
      }
    }
  }
}
for (const arr of layouts) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < i; j++) {
      assert(Math.hypot(arr[i][0] - arr[j][0], arr[i][1] - arr[j][1]) > 1.35)
    }
}

const crewPlan = score({ ...defaults(), dance: 0, set: 5 }, 0)
const spotlights = new Set()
const ids = indices(6)
assert.deepEqual(
  ids,
  Array.from({ length: 36 }, (_, i) => cue(i * 4, crewPlan).k),
)
assert.equal(cue(144, crewPlan).k, 144)
const previous = Array(6).fill(-1)
let closest = 10
for (let n = 0; n < 144 * 32; n++) {
  const t = n / 32,
    key = cue(t, crewPlan).k
  const points = positions(layouts.length, t, crewPlan, false, false)
  const assignments = points.map((_, i) => direct(i, key, t, crewPlan))
  const leaders = assignments.filter((a) => a.lead).length
  assert.equal(leaders, [6, 6, 1, 3][Math.floor(t / 4) % 4])
  for (const [i, p] of points.entries()) {
    const a = assignments[i]
    assert(a.time >= previous[i], 'A dancer reversed time at ' + t)
    previous[i] = a.time
    if (a.accent) spotlights.add(i)
    if (t % 4 === 0) assert.equal(a.time, t)
    assert(Math.abs(p.x) < 4.95 && Math.abs(p.x) > 1.13 && Math.abs(p.z) < 1.75)
    for (const q of points.slice(i + 1)) closest = Math.min(closest, Math.hypot(p.x - q.x, p.z - q.z))
  }
}
assert(closest > 1.55, 'Spacing ' + closest)
assert.equal(spotlights.size, 6)
for (let i = 0; i < 6; i++) {
  for (let t = 0; t < 16; t += 0.25) {
    const fixed = score({ ...defaults(), dance: 179 }, 0)
    assert.equal(sampleDancer({ i }, t, fixed, false, 0).key, 178)
    assert.equal(direct(i, 136, t, battle).lead, i < 3 === (Math.floor(t / 4) % 2 === 0))
  }
}
const hit = (drive) => sampleDancer({ i: 1 }, 1, { ...crewPlan, drive, air: drive }, false, 0).poses[1]
assert(hit(1).bend > hit(0).bend && hit(1).nod > hit(0).nod)
console.log(
  '180 distinct moves, support and continuity, six shows, freestyle, nine layouts, adaptive roles, audio accents and spacing passed. Closest target distance',
  closest.toFixed(2),
)
