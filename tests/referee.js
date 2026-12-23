import { strict as assert } from 'node:assert'
import { beat, corner, judge, draw, pairFor, linesFor, rating } from '../src/referee.js'
import fs from 'node:fs'
const calls = JSON.parse(fs.readFileSync('assets/knox.json'))
assert.equal(Object.keys(calls).length, 88)
for (let i = 0; i < 16; i++) {
  for (const kind of ['a', 'b', 'win', 'lead']) {
    const c = calls[kind + i]
    assert(c.len > 0.3 && c.len < 4 && c.mouth.length > c.len * 160)
  }
  assert(fs.statSync('assets/verse' + i + '.mp3').size > 100000)
}
for (let i = 0; i < 300; i++) assert.equal(new Set(draw(4, 16)).size, 4)
const deck = [4, 0, 7, 12]
assert.deepEqual(pairFor(deck, []), [4, 0])
assert.deepEqual(pairFor(deck, [{}]), [7, 12])
assert.deepEqual(
  pairFor(deck, [
    { pair: [4, 0], winner: 1 },
    { pair: [7, 12], winner: 0 },
  ]),
  [0, 7],
)
assert.deepEqual([0.086, 0.087, 0.168, 0.169, 0.249, 0.25].map(rating), [100, 72, 72, 42, 42, 0])
const roles = [0, 0],
  card = judge()
assert.equal(card.tap(0, -1, roles), undefined)
assert.equal(card.tap(1, 0, roles), undefined)
for (let i = 0; i < 32; i++) {
  const side = corner(i)
  assert.equal(card.tap(side, i - (side ? 0.19 : 0.02) / beat, roles).points, side ? 42 : 100)
  assert.equal(card.tap(side, i, roles), undefined)
}
assert.equal(card.winner(), 0)
assert.deepEqual(
  card.stats.map((s) => s.total),
  [1600, 672],
)
assert.deepEqual(card.stats[0].rounds, [400, 400, 400, 400])
assert.equal(card.stats[0].perfect, 16)
assert.deepEqual(linesFor('decision', card, [4, 0], 2, deck, 3), ['perfect', 'crown', 'win4'])
const miss = judge()
miss.advance(32, [0, 0])
assert.equal(miss.stats[1].miss, 16)
assert.equal(miss.winner(), -1)
assert.equal(linesFor('decision', miss, [0, 1], 0, deck, 1)[0], 'again')
const change = judge()
change.advance(3.8, [2, 1])
change.advance(7.8, [0, 0])
assert.equal(change.marks.filter((x) => x !== null).length, 8)
assert.equal(change.stats[1].miss, 4)
console.log(
  'Host lines, sixteen verses, timing windows, turn locks, handoffs, judging and bracket checks passed.',
)
