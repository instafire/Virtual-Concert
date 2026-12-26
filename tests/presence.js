import assert from 'node:assert/strict'
import { Object3D, Vector3, BoxGeometry, MeshStandardMaterial, InstancedMesh } from 'three'
import {presence,cardRead,shoeContact} from '../src/presence.js'
import {balconyLife} from '../src/balcony-life.js'
for(let i=0;i<=16;i++){
 let closures=0,old=0
 for(let frame=0;frame<1800;frame++){
 const t=frame/60, o=presence({},t,i,1,0,0,.2)
 assert(Object.values(o).every(Number.isFinite));assert(o.blink+o.lid>=0&&o.blink+o.lid<=1.00001)
 if(o.blink>.9&&old<=.9)closures++;old=o.blink
 assert(Math.abs(o.breath)<.008&&Math.abs(o.tilt)<.03)
 }
 assert(closures>=5&&closures<=12)
 assert(presence({},5,i,0,1).smile>presence({},5,i,1).smile)
}
assert(cardRead(1.1,0,0,true)>.7);assert.equal(cardRead(1.1,1,0,true),0);assert.equal(cardRead(1.1,0,0,false),0)
const r=new Object3D(),s=new Object3D(),near=new Vector3(),far=new Vector3(),o={}
s.position.y=.106;shoeContact(o,r,s,near,far);assert.equal(o.alpha,.98);assert(Math.abs(o.angle)<1e-6)
r.rotation.y=Math.PI/2;shoeContact(o,r,s,near,far);assert(Math.abs(o.angle-Math.PI/2)<1e-6);assert(o.x>0&&Math.abs(o.z)<1e-8)
s.position.y+=.5;shoeContact(o,r,s,near,far);assert.equal(o.alpha,0)
s.position.y=.106;s.rotation.x=.3;shoeContact(o,r,s,near,far);assert(o.alpha>.9&&o.length<.94)
const actors=[0,1,2].map(()=>new InstancedMesh(new BoxGeometry(),new MeshStandardMaterial(),2))
const advance=balconyLife([[0,0,0],[1,0,1]],...actors);advance(3,2)
for(const a of actors){const shader={vertexShader:'#include <project_vertex>',uniforms:{}};a.material.onBeforeCompile(shader);assert.equal(shader.uniforms.houseLevel.value,1);assert.equal(shader.uniforms.houseClock.value,3);assert(shader.vertexShader.includes('mvPosition.y+=w'));assert.equal(a.geometry.attributes.seatLife.count,2)}
console.log('Stage presence: sampled 17 identities over 30 seconds; blink, acting, cue-card, sole grounding and balcony instancing passed.')