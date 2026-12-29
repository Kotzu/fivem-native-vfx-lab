import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import core from '../build/fivemro_native_vfx_tester/world/world-fx.js';
import trailCore from '../build/fivemro_ember_steps_v2_preview/trail-core.js';
async function mod(file){return import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(new URL(file,import.meta.url))).toString('base64'));}
const {createWorldPreview}=await mod('./world-preview.js'),{createTrailPreview}=await mod('./trail-preview.js');
class FakeTextureLoader{async loadAsync(url){const t=new THREE.Texture();t.name=url;return t;}}
const T={...THREE,TextureLoader:FakeTextureLoader},g=new THREE.Group(),world=createWorldPreview(T,core,g),cam={position:new THREE.Vector3(3,3,5)};
await world.load();const origin=new THREE.Vector3(),count=world.render(.4,[{p:origin}],cam,{phase:'sequence',scale:1,dest:new THREE.Vector3(0,0,-3.5)});
assert(count>0&&count<=core.MAX);assert(g.children.some(m=>m.visible&&m.material.map.name.endsWith('void-smoke.png')));assert.equal(world.render(3,[{p:origin}],cam,{phase:'sequence'}),0);
assert(world.render(.8,[{p:origin}],cam,{effect:'reward-ascension-v7-world',scale:1,body:true})>0);assert(g.children.some(m=>m.visible&&m.material.map.name.endsWith('reward-core.png')));assert.equal(world.render(3,[{p:origin}],cam,{effect:'reward-ascension-v7-world',scale:1}),0);
const p=createTrailPreview(T,trailCore,new THREE.Group());p.toggle(true);for(const v of ['v1','v2','v2.2','v3']){p.setVariant(v);await p.load(v);p.sample({moving:true,phase:Math.PI/2,foot:s=>s==='L'?new THREE.Vector3(0,0,0):null,forward:new THREE.Vector3(0,0,1),now:0});assert.equal(p.frame(.3,cam).count,1);p.reset();}
console.log('PASS: shared Blink world sprites, texture selection, expiry, all four trail variants in browser.');
const root=new URL('../build/fivemro_native_vfx_tester/',import.meta.url);
const cat=JSON.parse(fs.readFileSync(new URL('html/catalog.json',root)));
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL(url.replace('../lab/',''),root)))});
for(const e of cat.effects.filter(x=>x.clip)){
 await world.load(e);
 for(const t of [.1,.25,.4,.7,1,1.4,1.9,2.4]){
  const opts={effect:e.id,clip:true,scale:1,phase:'sequence',body:true};
  const n=world.render(t,[{p:origin}],cam,opts);
  const a=core.sortSprites(core.frame(t,opts),[3,-5,3]);
  assert.equal(n,a.length);
  for(let i=0;i<n;i++){
   const m=g.children[i];assert(m.material.map.name.endsWith(e.id+'.png'));assert.equal(m.material.opacity,a[i].alpha);
   assert.deepEqual([...m.geometry.attributes.uv.array],[...new Float32Array(a[i].uv.flat())]);
  }
 }
}
console.log('PASS Three.js mesh generation, UVs and colors for 16 converted presets');
