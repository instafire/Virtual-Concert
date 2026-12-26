// Rehearsal-only overhead blocking monitor. Read the positions used in this
// rendered frame, not a planned formation; the crew may still be in transit.
const history = new WeakMap()
export function projectMark(x,z) {
  return [Math.max(12,Math.min(348,180+x*27)),Math.max(17,Math.min(114,57+z*16))]
}
export function formationPlot(canvas, actors, sec) {
  if (!canvas || !canvas.isConnected || actors.length < 7) return
  let s=history.get(canvas)
  if(!s){s={time:-Infinity,trails:Array.from({length:7},()=>[])};history.set(canvas,s)}
  if(sec>=s.time && sec-s.time<.09)return
  if(sec<s.time || sec-s.time>.6)for(const trail of s.trails)trail.length=0
  s.time=sec
  const g=canvas.getContext('2d'), w=360, h=126
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  g.clearRect(0,0,w,h)
  g.fillStyle='#101820';g.fillRect(0,0,w,h)
  g.strokeStyle='#25313a';g.lineWidth=.8;g.beginPath()
  for(let x=18;x<w;x+=27){g.moveTo(x,6);g.lineTo(x,h-8)}
  for(let y=9;y<h;y+=16){g.moveTo(8,y);g.lineTo(w-8,y)}
  g.stroke()
  g.fillStyle='#8aada9';g.font='bold 8px sans-serif';g.textAlign='left'
  g.fillText('UPSTAGE',8,11);g.fillText('FRONT ROW',8,h-4)
  actors.slice(0,7).forEach((a,i)=>{
    const [x,y]=projectMark(a.position.x,a.position.z), trail=s.trails[i]
    trail.push([x,y]);if(trail.length>10)trail.shift()
    const accent=!i?'#ffcd72':a.userData.featured?'#f5a6f0':'#84dec9'
    g.strokeStyle=accent;g.lineWidth=2
    for(let j=1;j<trail.length;j++){
      g.globalAlpha=.12+.46*j/trail.length;g.beginPath();g.moveTo(...trail[j-1]);g.lineTo(...trail[j]);g.stroke()
    }
    g.globalAlpha=1
    g.beginPath();g.arc(x,y,!i?7.3:6.5,0,Math.PI*2);g.fillStyle=accent;g.fill()
    const yaw=a.rotation.y, dx=Math.sin(yaw),dy=Math.cos(yaw)
    g.beginPath();g.moveTo(x+dx*7,y+dy*7);g.lineTo(x+dx*11,y+dy*11);g.stroke()
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#101820';g.font='bold 9px sans-serif';g.fillText(i?String(i):'L',x,y+.5);g.textBaseline='alphabetic'
  })
}
