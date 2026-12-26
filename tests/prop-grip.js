import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,Vector3} from 'three'
import {gripProfile,poseDigits,assignHandWeights,handBind,propSocket,contactPath} from '../src/prop-grip.js'
for (let i=0;i<10;i++) {
  const rig=JSON.parse(readFileSync('assets/rig'+i+'.json')), r=rig.arms, p=gripProfile(rig.joints[2]);
  const geo=new BufferGeometry(); geo.setAttribute('position',new Float32BufferAttribute(r.pos,3));geo.setAttribute('skinWeight',new Float32BufferAttribute(r.weights,4));geo.setAttribute('skinIndex',new Uint16BufferAttribute(r.bones,4));assignHandWeights(geo,rig);
  const g=geo.attributes;for(let v=0;v<g.position.count;v++){let sum=0;for(let j=0;j<4;j++)sum+=g.skinWeight.getComponent(v,j);assert(Math.abs(sum-1)<0.0001)}
  for(const [kind,side] of [['mic',-1],['cup',1],['card',1]]) {
    const attr=g.position.clone(),bind=handBind(p,kind,side),socket=propSocket(p,kind);assert(Math.abs(bind.length()-1)<1e-6);poseDigits(attr,p,side,kind);let count=0;
    for(let v=0;v<attr.count;v++) {const old=new Vector3().fromBufferAttribute(g.position,v),now=new Vector3().fromBufferAttribute(attr,v),dist=now.distanceTo(old);assert(Number.isFinite(dist)&&dist<.19);if(dist>1e-5){assert.equal(Math.sign(old.x),side);count++}}
    assert(count>100);for(let d=1;d<=4;d++){const a=contactPath(p,kind,d,.75);if(kind==='card'){assert(a.z<socket.z-.007);assert(contactPath(p,kind,0,1).z>socket.z+.007)}else{const axis=kind==='mic'?'x':'y';a.sub(socket);a[axis]=0;assert(a.length()>.014&&a.length()<.054)}}
  }
}
console.log('Microphone, opposite-face cue-card pinch, trophy grip, wrist weights and unchanged opposite arm passed on all ten source rigs.')
