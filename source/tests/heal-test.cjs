'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const w=path.resolve(__dirname,'../web'),smooth=require(path.join(w,'custom-textures.js')),create=require(path.join(w,'ragekit-lab.js')),nativeExport=require(path.join(w,'native-export.js'));
(async()=>{
 const texture=smooth.paint('medplus'),alpha=(x,y)=>texture[(y*128+x)*4+3];
 assert(alpha(64,64)>230);assert(alpha(64,30)>225);assert(alpha(30,64)>225);assert(alpha(30,30)<25);assert(alpha(2,2)===0);
 const m=await create({wasmBinary:fs.readFileSync(path.join(w,'ragekit-lab.wasm'))});
 let counts=[];
 for(const kind of ['bandage','medkit']){
  const p=require(path.join(w,'heal-'+kind+'-preset.js')),data=fs.readFileSync(path.join(w,p.name+'.ypt'));
  assert.equal(p.playback,'heal');assert.equal(p.healKind,kind);assert.equal(p.blink.enabled,false);
  assert.equal(data.subarray(0,4).toString(),'RSC7');assert.equal(data.readUInt32LE(4),68);
  const raw=zlib.inflateRawSync(data.subarray(16));for(const l of p.layers)assert(raw.includes(Buffer.from(smooth.paint(l.sprite))),'original smooth pixels embedded');
  const ptr=m._malloc(data.length);m.HEAPU8.set(data,ptr);assert(m._rk_load(ptr,data.length));m._free(ptr);
  const names=JSON.parse(m.UTF8ToString(m._rk_names()));assert.deepEqual(new Set(names),new Set([p.name+'_departure',p.name+'_arrival']));
  const sample=(rule,t)=>{if(t<0)return [];assert(m.ccall('rk_select','number',['string'],[rule]));assert(m._rk_seek(t,1));return JSON.parse(m.UTF8ToString(m._rk_frame()))};
  const frames=Array.from({length:85},(_,i)=>i/50).map(t=>sample(p.name+'_departure',t).concat(sample(p.name+'_arrival',t-p.sequenceDelay)));
  const crosses=rows=>rows.filter(r=>r[9]>.08&&p.layers[Number(r[15].split('_t').at(-1))]?.sprite==='medplus');
  assert(frames.slice(15,50).every(f=>crosses(f).length>0),'continuous visible pluses');
  const max=Math.max(...frames.map(f=>crosses(f).length));counts.push(max);assert(max>=4&&max<=16);
  assert(frames.flat().every(r=>r.slice(0,15).every(Number.isFinite)));
  assert.equal(new Set(frames.flat().map(r=>r[15])).size,p.layers.length);
  assert.equal(sample(p.name+'_departure',2.8).length+sample(p.name+'_arrival',2.8).length,0);
  const e=nativeExport(p);assert(e.lua.includes("RegisterNetEvent('fivemro:healVfx:"+kind+"'"));assert(e.lua.includes("source ~= 65535"));assert(e.lua.includes('StartParticleFxNonLoopedOnEntity'));assert(!e.lua.includes('SetEntityHealth'));assert(!e.lua.includes('TriggerServerEvent'));assert(!e.lua.includes('SetEntityCoords'));assert(!e.lua.includes('rewardVfx:play'));assert(e.lua.includes('104,255,158'));assert(e.readme.includes('NO health'));
  const patched=await smooth.patch(new Uint8Array(data),p.name,p.layers);assert.deepEqual(zlib.inflateRawSync(patched.slice(16)),raw);
  console.log('PASS '+kind+': '+p.layers.length+' emitters, '+max+' concurrent visible medical crosses in sampled frames, exact texture pixels, clean dissipation, distinct native visual-only trigger.');
 }
 assert(counts[1]>counts[0],'medkit stronger visual');
})().catch(err=>{console.error(err);process.exit(1)});
