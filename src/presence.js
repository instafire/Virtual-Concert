// Small acting cues, sampled from time rather than frame count. They layer on top of the authored pose.
const clamp = x => Math.min(1, Math.max(0,x))
const ramp = x => { x = clamp(x); return x*x*(3-2*x) }
function wink(t, center) {
  const q=t-center
  return q < 0 ? ramp(1+q/.073) : 1-ramp((q-.014)/.126)
}
export function presence(out, clock, id, listener=0, winner=0, still=0, speaking=0, card=0) {
  const seed = id*.743, period=3.61+.17*(id%5)
  const span=period*3
  const phase=(((clock+seed)%span)+span)%span
  // Not a metronome: quick closure, slightly slower opening, occasional softer follow-up.
  let lid=Math.max(wink(phase,1.15),wink(phase,period*1.29),wink(phase,period*2.42))
  if(id%3===1) lid=Math.max(lid,.71*wink(phase,period*2.42+.32))
  const wave=Math.sin(clock*(1.49+.048*(id%4))+seed*3.1)
  const sway=Math.sin(clock*.93+seed*2)
  const fix=clock/(1.8+.14*(id%4))+seed, n=Math.floor(fix)
  const gaze=k=>Math.sin(k*12.347+seed*8.391)
  const turn=ramp((fix-n)*10)
  const look=gaze(n)+(gaze(n+1)-gaze(n))*turn
  const quiet=clamp(1-speaking), interest=.5+.5*Math.sin(1.86*clock+seed)
  out.blink=lid
  out.lid=(.19+.07*listener+.03*still-.045*winner)*(1-lid)
  out.gazeX=look*(.14-.086*listener)+.11*card
  out.gazeY=.034*sway+.22*card+.023*wave
  out.brow=.19*listener*interest+.13*winner+.085*speaking
  out.smile=.25*winner-.19*listener+.039*interest
  out.breath=wave*(.004+.003*quiet)
  out.tilt=(.013*wave+.015*sway)*(still+.82*listener)
  out.lean=.014*wave*(.42+.58*quiet)
  out.nod=.048*listener*ramp((interest-.61)/.39)+.11*card
  return out
}
export function cardRead(clock, pointing, speaking, raised) {
  if(!raised) return 0
  const p=(clock+.37)%4.65
  return ramp((p-1.01)/.22)*(1-ramp((p-1.78)/.32))*(1-clamp(Math.abs(pointing)*1.9))*(1-.62*clamp(speaking))
}
// Existing sole shadows, corrected for both the shoe's pitch/yaw and the artist's proportions.
export function shoeContact(out, root, shoe, near, far) {
  near.set(0,-.106,-.067).applyQuaternion(shoe.quaternion).add(shoe.position).multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
  far.set(0,-.106,.185).applyQuaternion(shoe.quaternion).add(shoe.position).multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
  const height=Math.max(0,Math.min(near.y,far.y)), shift=Math.max(-.29,Math.min(.29,(near.y-far.y)*3))
  const t=.48+shift
  out.x=near.x+(far.x-near.x)*t
  out.z=near.z+(far.z-near.z)*t
  out.angle=Math.atan2(far.x-near.x,far.z-near.z)
  out.alpha=.98*(1-ramp(height/.34))
  out.width=root.scale.x*(.87+.4*ramp(height/.26))
  out.length=root.scale.z*(.94+.16*ramp(height/.26)-Math.abs(shift)*.32)
  return out
}
