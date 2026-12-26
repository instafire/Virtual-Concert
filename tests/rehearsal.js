import assert from 'node:assert/strict'
import { readRoutine, packRoutine, nextCue, maxRoutineFile } from '../src/routine-file.js'
import { steps } from '../src/steps.js'
import { mcStep, frontMark, backMark } from '../src/host-step.js'
import { cue, score, defaults } from '../src/score.js'
import { routineID } from '../src/steps.js'

const moves = Array.from({length:48},(_,i)=>(i*47+31)%steps.length)
const fx=moves.map((_,i)=>i%4)
for(const n of [1,6,48])for(const counts of [4,8,16]){
  const dump=packRoutine(moves.slice(0,n),counts,fx,steps)
  assert.deepEqual(readRoutine(dump,steps),{moves:moves.slice(0,n),counts,fx:fx.slice(0,n)})
}
const base=JSON.parse(packRoutine(moves,8,fx,steps))
for(const mutate of [d=>d.format='wrong',d=>d.version=2,d=>d.cues=[],d=>d.cues.push(d.cues[0]),d=>d.beatsPerMove=6,
  d=>d.cues[0].fx=-1,d=>d.cues[0].name='<not a move>',d=>d.cues[0].id=null,d=>d.cues[2]=null]){
  const bad=structuredClone(base);mutate(bad);assert.throws(()=>readRoutine(JSON.stringify(bad),steps))
}
assert.throws(()=>readRoutine('{',steps));assert.throws(()=>readRoutine(' '.repeat(maxRoutineFile+1),steps))
const reordered=JSON.parse(JSON.stringify(base));reordered.cues[0].id=0
assert.deepEqual(readRoutine(JSON.stringify(reordered),steps).moves,moves)
for (const rate of [.5,1,1.5,2]) for(const n of [1,6,48]) {
  const plan=score({...defaults(),routine:moves.slice(0,n),dance:routineID,counts:8,rate},0)
  for(let j=0;j<n;j++)for(const phase of [0,.5,7,7.999]){
    const c=cue((j*plan.per+phase)/rate,plan)
    const next=nextCue(c,plan,false)
    assert.equal(c.index,j);assert.equal(next.index,(j+1)%n);assert.equal(next.move,moves[(j+1)%n])
    assert.equal(next.beats,Math.ceil(8-phase))
  }
}
// World-space ankle stays fixed in support; feet never teleport, cross below
// the deck, or leave both soles airborne. Reverse samples the same footprint.
const prev=[null,null];let travel=0,support=0
for(let i=0;i<=1800;i++){
  const z=backMark+(frontMark-backMark)*i/1800
  const states=[-1,1].map((s)=>mcStep({},z,s))
  assert(states.some(s=>s.weight<.00001))
  for(const [j,s] of states.entries()){
    assert(Number.isFinite(s.pitch)&&s.lift>=0&&s.lift<=.118001)
    if(i===0||i===1800){assert(Math.abs(s.z-z)<1e-8);assert(s.lift<.00001)}
    const a=prev[j];if(a){
      assert(Math.abs(s.z-a.z)<.004);assert(Math.abs(s.lift-a.lift)<.002);assert(Math.abs(s.pitch-a.pitch)<.01)
      if(s.weight<1e-8 && a.weight<1e-8){assert(Math.abs(s.z-a.z)<1e-7);support++}
      if(s.lift>.05)travel++
    }
    assert.deepEqual(mcStep({},z,j===0?-1:1),s);prev[j]=s
  }
}
assert(travel>400&&support>1000)
console.log('PASS portable cues (1–48), validation, cue countdown and 1,801 grounded MC gait samples.')
