import assert from 'node:assert/strict'
import { readEvent, fanDesk } from '../src/audience.js'
let fx = []
const fans = fanDesk({
  enabled: () => true,
  sparks: () => fx.push('spark'),
  confetti: () => fx.push('confetti'),
})
const vote = (id, comment) =>
  readEvent(JSON.stringify({ event: 'chat', data: { user: { uniqueId: id }, comment } }))
const frame = (beat, battle = false, key = 'a') =>
  fans.frame({ key, beat, battle, enabled: true, accept: true })
for (const broken of ['[]', '{', null, 'null', 'x'.repeat(70000), '{"event":"unknown","data":{}}'])
  assert.equal(readEvent(broken), undefined)
for (const text of ['', 'hello', '<a>', 42, '!stomp', 'A B']) assert.equal(vote('x', text), undefined)
assert.equal(vote(null, 'a'), undefined)
frame(0)
fans.receive(vote('u', ' a '))
fans.receive(vote('u', 'a'))
fans.receive(vote('v', '1'))
fans.receive(vote('w', 'B'))
assert.deepEqual(frame(1).votes, [2, 1])
fans.receive(vote('v', '2'))
assert.deepEqual(frame(2).votes, [1, 2])
for (let b = 3; b <= 15; b++) frame(b)
assert.equal(frame(16).pick, 1)
assert.deepEqual(frame(17).votes, [0, 0])
assert.equal(frame(20).pick, -1)
fans.receive(vote('x', 'A'))
assert.deepEqual(frame(1).votes, [0, 0])
frame(1, true, 'match')
fans.receive(vote('1', 'B'))
assert.equal(frame(16, true, 'match').pick, -1)
assert.deepEqual(frame(31, true, 'match').votes, [0, 1])
assert.deepEqual(frame(0, true, 'next').votes, [0, 0])
const like = readEvent(JSON.stringify({ event: 'like', data: { likeCount: 100 } }))
fans.receive(like, 500)
fans.receive({ type: 'celebrate' }, 502)
fans.receive({ type: 'celebrate' }, 7800)
assert.deepEqual(fx, ['spark', 'confetti'])
fans.clear()
fans.receive(vote('x', 'B'))
assert.deepEqual(frame(1).votes, [0, 0])
console.log(
  'Audience voting, switching sides, seek, match boundaries, payload checks and FX cooldown passed.',
)
