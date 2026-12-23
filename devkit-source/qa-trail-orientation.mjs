import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import core from '../footsteps/trail-core.js';
const source=fs.readFileSync(new URL('./trail-preview.js',import.meta.url),'utf8');
const {createTrailPreview}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
class FakeTextureLoader {async loadAsync(){return new THREE.Texture();}}
for(const forward of [new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,-1),new THREE.Vector3(-1,0,0)]){
 const group=new THREE.Group(), preview=createTrailPreview({...THREE,TextureLoader:FakeTextureLoader},core,group);
 preview.toggle(true);await preview.load();
 for(let side of ['L','R']){
  preview.reset();
  preview.sample({moving:true,phase:side==='L'?Math.PI/2:-Math.PI/2,foot:s=>s===side?new THREE.Vector3(0,0,0):null,forward,now:0});
  assert.equal(preview.frame(0).count,1);
  for(const mesh of group.children.filter(x=>x.visible)){
   assert.equal(mesh.material.map.flipY,false,'image top must map to v0');
   const uv=mesh.geometry.attributes.uv, pos=mesh.geometry.attributes.position;
   const front=new THREE.Vector3(),back=new THREE.Vector3();
   for(let i=0;i<4;i++){const p=new THREE.Vector3().fromBufferAttribute(pos,i);if(uv.getY(i)===0)front.add(p);else back.add(p);}
   assert(front.sub(back).dot(forward)>1,'toe points in movement direction');
   assert.equal(uv.getX(0),side==='L'?0:1);
  }
 }
}
console.log('PASS: both feet, all cardinal directions, toe forward, image-space UV and mirror.');
