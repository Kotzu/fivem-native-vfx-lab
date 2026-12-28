import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import core from '../footsteps/trail-core.js';
const source=fs.readFileSync(new URL('./trail-preview.js',import.meta.url),'utf8');
const {createTrailPreview}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
class FakeTextureLoader {async loadAsync(){return new THREE.Texture();}}
const group=new THREE.Group(), preview=createTrailPreview({...THREE,TextureLoader:FakeTextureLoader},core,group);
preview.toggle(true);await preview.load('v2');const camera={position:new THREE.Vector3(3,3,-6)};
preview.sample({moving:true,phase:Math.PI/2,foot:s=>s==='L'?new THREE.Vector3(0,0,0):null,forward:new THREE.Vector3(0,0,1),now:0});
const f=preview.frame(.65,camera);assert(f.smokeCount>0&&f.sparks>0);assert(group.children.some(m=>m.visible&&m.userData.airborne));assert.equal(preview.frame(3,camera).smokeCount,0);
preview.setVariant('v1');await preview.load('v1');preview.sample({moving:true,phase:Math.PI/2,foot:s=>s==='L'?new THREE.Vector3(0,0,0):null,forward:new THREE.Vector3(0,0,1),now:4});assert.equal(preview.frame(4.5,camera).smokeCount,0);assert(!group.children.some(m=>m.visible&&m.userData.airborne));console.log('PASS: browser V2 smoke+sparks; V1 retained; airborne expiry.');
