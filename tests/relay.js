import assert from 'node:assert/strict'
import { relayScore, validLineup } from '../src/relay-score.js'
import { relayPlan, relayPhrases, sampleDancer } from '../src/score.js'
import { steps } from '../src/steps.js'
for (const input of [[], [1], [1, 1], [1, NaN], [-1, 2], [15, 16], [1, 2.1], null, '12'])
  assert.equal(validLineup(input), false)
for (let n = 2; n <= 16; n++) {
  const ids = Array.from({ length: n }, (_, i) => i)
  const q = []
  const run = relayScore(ids, false, (item) => q.push(item))
  assert.equal(run.frame(0).part, 'intro')
  assert.deepEqual(q, [{ beat: 8, artist: 0 }])
  const order = []
  for (let i = 0; i < n; i++) {
    const t = 8 + 16 * i
    const d = run.frame(t)
    assert.equal(d.part, 'verse')
    assert.equal(d.index, i)
    assert.equal(d.canVote, i < n - 2)
    assert.equal(d.phase, 0)
    order.push(d.current)
    run.receive(d.id, [0, 12])
    assert.equal(run.frame(t + 13.99).locked, false)
    const lock = run.frame(t + 14)
    assert.equal(lock.locked, true)
    assert.equal(run.pin(lock.id, 0), false)
    const next = i < n - 2 ? d.options[1] : (d.options[0] ?? null)
    assert.equal(lock.next, next)
    assert.equal(run.frame(t + 15.91).current, d.current)
    assert.deepEqual(q.at(-1), { beat: t + 16, artist: next })
  }
  assert.deepEqual(
    order.slice().sort((a, b) => a - b),
    ids,
  )
  assert.equal(run.frame(8 + n * 16).part, 'outro')
  assert.equal(run.frame(12 + n * 16).part, 'done')
  assert.equal(q.length, n + 1)
}
const breaks = relayScore([1, 3, 5, 7], false, () => {}, { breaks: true })
const seenSolos = new Set()
for (let j = 0; j < 4; j++) {
  const start = 8 + j * 32
  const singer = breaks.frame(start)
  assert.equal(singer.spot, null)
  assert.equal(singer.remaining, 30)
  for (const beat of [start + 16, start + 24]) {
    const solo = breaks.frame(beat)
    assert.equal(solo.current, singer.current)
    assert.equal(solo.id, singer.id)
    seenSolos.add(solo.spot)
    const plan = relayPlan(solo)
    for (let i = 0; i < 6; i++) {
      const dancer = { i, lead: false }
      sampleDancer(dancer, beat, plan, false, 1 / 30)
      assert.equal(dancer.role.accent, i === solo.spot)
    }
  }
  if (j === 0) breaks.receive(singer.id, [1, 3])
  assert.equal(breaks.frame(start + 29.9).locked, false)
  assert.equal(breaks.frame(start + 30).locked, true)
  if (j === 0) assert.equal(breaks.frame(start + 31).next, 5)
}
assert.equal(seenSolos.size, 6)
assert.equal(breaks.frame(140).part, 'done')
const forced = relayScore([2, 7, 6, 9], false, () => {})
const slot = forced.frame(8)
forced.receive(slot.id, [10, 25])
assert(forced.pin(slot.id, 0))
assert.equal(forced.frame(22).decision, 'host')
assert.equal(forced.frame(24).current, 7)
assert.equal(forced.pin(slot.id, 1), false)
assert.equal(forced.frame(40).current, 6)
const ties = relayScore([2, 4, 6], false, () => {})
ties.receive(ties.frame(8).id, [1, 1])
assert.equal(ties.frame(24).current, 4)
assert.equal(ties.frame(40).current, 6)
const loop = relayScore([0, 1, 2, 3], true, () => {}, { random: () => 0.4 })
let prev = -1
for (let group = 1; group <= 36; group++) {
  const seen = new Set()
  for (let j = 0; j < 4; j++) {
    const entry = loop.frame(8 + ((group - 1) * 4 + j) * 16)
    assert.equal(entry.lap, group)
    assert.notEqual(prev, entry.current)
    prev = entry.current
    seen.add(prev)
    loop.receive(entry.id, [group % 3, j + 2])
  }
  assert.equal(seen.size, 4)
}
assert.equal(new Set(relayPhrases.map((x) => x.join())).size, 16)
for (let i = 0; i < 16; i++) {
  assert(relayPhrases[i].length === 4 && relayPhrases[i].every((id) => steps[id]))
  const plan = relayPlan({ part: 'verse', current: i })
  for (let j = 0; j < 6; j++) {
    const dancer = { i: j, lead: false }
    for (let t = 8; t < 24; t += 0.125) {
      const sample = sampleDancer(dancer, t, plan, false, 1 / 30)
      for (const pose of sample.poses) assert(pose.arm.toArray().every(Number.isFinite))
    }
  }
}
console.log(
  'Relay lineups 2–16, vote locks, ties, host priority, timing, choreography and 36 repeat sets passed.',
)
