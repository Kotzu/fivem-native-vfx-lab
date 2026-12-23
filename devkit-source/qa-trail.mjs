import assert from 'node:assert/strict';
import * as THREE from 'three';
import core from '../footsteps/trail-core.js';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('./trail-preview.js',import.meta.url),'utf8');
const {createTrailPreview}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
for(const [speed,frequency] of [[1.75,6],[4.7,10]]){
 const group=new THREE.Group(), preview=createTrailPreview(THREE,core,group);
 preview.toggle(true);
 let t=0,last=0;
 for(;t<12;t+=.05){
  preview.sample({moving:true,phase:t*frequency,forward:new THREE.Vector3(0,0,1),foot:side=>new THREE.Vector3(side==='L'?.15:-.15,0,-6+t*speed%17),now:t});
  const f=preview.frame(t);assert(f.count<=10); last=f.contacts;
 }
 assert(last>=15,'contact cadence');
 assert(preview.frame(t).count>0);preview.sample({moving:false,now:t});assert.equal(preview.frame(t+7.3).count,0);
 preview.reset();assert.equal(preview.frame(t+7.3).contacts,0);
 console.log('speed',speed,'contacts',last,'limit/fade/reset PASS');
}
const t=new core.Trail();t.observe('L',{hit:true,pos:[0,0,0],normal:[0,0,1],forward:[0,1,0],height:.03,moving:true},0);
const p=t.frame(0)[0];assert(p.heat>0&&p.scorch>0);assert(t.frame(6.8)[0].scorch<p.scorch);assert.equal(t.frame(7.21).length,0);
