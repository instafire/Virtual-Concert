// One shared motion attribute for the instanced upper tiers. Heads, bodies and arms use
// the same seat phase; fixed legs anchor the shift. No per-seat updates or new render passes.
import * as T from 'three'
export function balconyLife(seats, body, heads, arms) {
  const phase = new Float32Array(seats.length*2)
  seats.forEach(([x,y,z],i)=>{phase[2*i]=((i*37)%89)*.137;phase[2*i+1]=x*.45+z*.36})
  const attr=new T.InstancedBufferAttribute(phase,2)
  const time={value:0}, energy={value:0}
  for(const [mesh,part] of [[body,0],[heads,1],[arms,2]]) {
    mesh.geometry.setAttribute('seatLife',attr)
    mesh.material.onBeforeCompile=s=>{
      s.uniforms.houseClock=time;s.uniforms.houseLevel=energy
      s.vertexShader='attribute vec2 seatLife;uniform float houseClock,houseLevel;\n'+s.vertexShader
      s.vertexShader=s.vertexShader.replace('#include <project_vertex>',T.ShaderChunk.project_vertex.replace(
        'mvPosition = modelViewMatrix * mvPosition;',
        `float beat=houseClock*1.52+seatLife.x, wave=.5+.5*sin(houseClock*1.07-seatLife.y);
         float cheer=houseLevel*wave*wave*(.55+.45*sin(beat));
         float w=${part===0?'clamp(.5+position.y/.65,0.,1.)':'1.'};
         mvPosition.x+=w*(.014*sin(beat*.61)+.031*cheer);
         mvPosition.y+=w*(.006*sin(beat)+.042*cheer);
         ${part===2?'mvPosition.y+=.084*cheer*clamp(.5+position.y/.56,0.,1.);':''}
         mvPosition=modelViewMatrix*mvPosition;`))
    }
    mesh.material.customProgramCacheKey=()=>'balcony-life-'+part
  }
  return (t,level)=>{time.value=t;energy.value=Math.max(0,Math.min(1,level))}
}
