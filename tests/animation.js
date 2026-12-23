import assert from 'node:assert/strict'
import { Vector3, Group, BufferGeometry, Float32BufferAttribute } from 'three'
import { readFileSync } from 'node:fs'
import { dolly } from '../src/dolly.js'
import { articulate, delivery, followThrough } from '../src/performance.js'
import { handShapes } from '../src/hands.js'
for (const battle of [false, true]) {
  let prev = dolly(-1 / 120, 0.11, battle)
  for (let j = 0; j <= 32 * 120; j++) {
    const f = dolly(j / 120, 0.11, battle)
    assert.equal(f.length, 7)
    assert(f.every(Number.isFinite))
    assert(f[1] > 0.83 && f[1] < 6.1 && f[2] > 4.8 && f[6] > 30)
    assert(f.every((v, k) => Math.abs(prev[k] - v) < 0.068))
    prev = f
  }
  assert.deepEqual(dolly(32, 0, battle), dolly(0, 0, battle))
}
for (let i = 0; i < 16; i++) {
  const o = {
    root: new Group(),
    torso: new Group(),
    neck: new Group(),
    face: { userData: { hairSwing: new Vector3(), earrings: [] } },
  }
  const motions = new Set()
  for (let k = 0; k < 64 * 30; k++) {
    const t = k / 30
    const phrase = delivery(t, i, 0.61)
    if (k % 120 === 60) motions.add(phrase.hand.toArray().join())
    assert(phrase.hand.toArray().every(Number.isFinite))
    if (k % 120 === 0) assert(phrase.cue === 0)
    articulate(o, t, 0.03, phrase, 1, false, 0)
    const fingers = o.root.userData.gesture
    assert(fingers.every((v) => v >= 0 && v <= 1))
    assert(fingers.reduce((a, b) => a + b, 0) <= 1.001)
    o.torso.position.x = phrase.twist
    o.neck.rotation.z = phrase.tilt
    followThrough(o, k % 31 === 0 ? 0.11 : 1 / 60, false, true)
    assert(o.face.userData.hairSwing.length() <= 0.06701)
  }
  assert.equal(motions.size, 8)
  followThrough(o, 0, true, true)
  assert.equal(o.face.userData.hairSwing.length(), 0)
}
for (let model = 0; model < 10; model++) {
  const rig = JSON.parse(readFileSync('assets/rig' + model + '.json'))
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(rig.arms.pos, 3))
  g.setIndex(rig.arms.indices)
  handShapes(g, rig.joints[2], true)
  const counts = []
  for (const target of g.morphAttributes.position) {
    let moved = 0
    for (let i = 0; i < target.count; i++) {
      const src = new Vector3().fromBufferAttribute(g.attributes.position, i)
      const diff = src.distanceTo(new Vector3().fromBufferAttribute(target, i))
      assert(diff < 0.14)
      if (diff > 1e-6) {
        moved++
        assert(src.x > 0)
      }
    }
    counts.push(moved)
  }
  assert(counts[0] > counts[1] && counts[1] > counts[2] && counts[2] > 50)
}
console.log(
  'Camera loop, all eight gestures across 16 performers, spring stability and hand shapes on ten rigs passed.',
)
