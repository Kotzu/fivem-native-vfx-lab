import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import core from '../fivemro_ember_steps_v2_preview/trail-core.js';
const source=fs.readFileSync(new URL('./trail-preview.js',import.meta.url),'utf8');
const {createTrailPreview}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
class FakeTextureLoader {async loadAsync(url){const t=new THREE.Texture();t.name=url;return t;}}
const group=new THREE.Group(), preview=createTrailPreview({...THREE,TextureLoader:FakeTextureLoader},core,group);
preview.toggle(true);preview.setVariant('v3');await preview.load('v3');const camera={position:new THREE.Vector3(3,3,-6)};
const sample=(side,x,t,stance)=>preview.sample({moving:true,phase:stance?(side==='L'?Math.PI/2:-Math.PI/2):(side==='L'?-Math.PI/2:Math.PI/2),foot:s=>s===side?new THREE.Vector3(x,0,0):null,forward:new THREE.Vector3(0,0,1),now:t});
preview.setProfile('sport');sample('L',0,0,true);preview.setProfile('combat');sample('R',.6,.5,true);
const f=preview.frame(.85,camera);assert.equal(f.count,2);assert(f.smokeCount>0);
const names=group.children.filter(m=>m.visible).map(m=>m.material.map.name);assert(names.some(x=>x.endsWith('ember-combat-heat.png')));assert(names.some(x=>x.endsWith('ember-heat-v2.png')));assert(names.some(x=>x.endsWith('ember-smoke-v2.png')));
assert.equal(preview.frame(8,camera).count,0);
for(const v of ['v1','v2']){preview.setVariant(v);await preview.load(v);sample('L',0,10,true);assert.equal(preview.frame(10.5,camera).count,1);assert.equal(preview.frame(10.5,camera).smokeCount>0,v==='v2');}
assert.equal(preview.setProfile('nonexistent'),false);
const t=new core.Trail({profileEnabled:true});t.setProfile('combat');t.observe('L',{hit:true,pos:[0,0,0],normal:[0,0,1],forward:[0,1,0],height:.03,moving:true},0);t.setProfile('formal');t.observe('R',{hit:true,pos:[.5,.5,0],normal:[0,0,1],forward:[0,1,0],height:.03,moving:true},.5);
const prints=t.frame(.7);assert.equal(prints[0].profile,'formal');assert.equal(prints[1].profile,'combat');
for(const p of prints)assert(Math.abs(core.math.length(core.math.sub(p.quad[0],p.quad[1]))-core.PROFILES[p.profile].width)<1e-8);
console.log('PASS: V3 mixed profiles persist and use matching world-space textures, geometry, smoke and expiry; V1/V2 retained.');
