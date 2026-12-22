'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const w=path.resolve(__dirname,'../web'),p=require(path.join(w,'heal-bandage-hands-preset.js')),smooth=require(path.join(w,'custom-textures.js')),create=require(path.join(w,'ragekit-lab.js')),nativeExport=require(path.join(w,'native-export.js'));
(async()=>{
 const data=fs.readFileSync(path.join(w,p.name+'.ypt'));assert.equal(data.subarray(0,4).toString(),'RSC7');assert.equal(data.readUInt32LE(4),68);
 const raw=zlib.inflateRawSync(data.subarray(16));for(const l of p.layers)assert(raw.includes(Buffer.from(smooth.paint(l.sprite))));
 const m=await create({wasmBinary:fs.readFileSync(path.join(w,'ragekit-lab.wasm'))});
 const ptr=m._malloc(data.length);m.HEAPU8.set(data,ptr);assert(m._rk_load(ptr,data.length));m._free(ptr);
 const sample=(rule,t)=>{if(t<0)return [];assert(m.ccall('rk_select','number',['string'],[p.name+'_'+rule]));assert(m._rk_seek(t,1));return JSON.parse(m.UTF8ToString(m._rk_frame()))};
 const frames=Array.from({length:105},(_,i)=>i/60).map(t=>sample('departure',t).concat(sample('arrival',t-p.sequenceDelay)));
 const visible=frames.flat().filter(r=>r[9]>.08);assert(visible.length);
 const extent=Math.max(...visible.map(r=>Math.hypot(...r.slice(0,3))+Math.max(r[3],r[4])*.5));
 const crossMax=Math.max(...frames.map(f=>f.filter(r=>r[9]>.08&&p.layers[Number(r[15].split('_t').at(-1))]?.sprite==='medplus').length));
 assert(extent<.40,'compact palm-space particle extent: '+extent);assert(crossMax>=2&&crossMax<=5);assert(!sample('departure',2.2).length&&!sample('arrival',2.2).length);
 const e=nativeExport(p);assert(e.lua.includes('StartParticleFxNonLoopedOnPedBone'));assert(e.lua.includes('0x49D9'));assert(e.lua.includes('0xDEAD'));assert(e.lua.includes('localPalmOffset'));assert(e.lua.includes('DrawLightWithRange(pos.x,pos.y,pos.z,52,255,100,0.28*scale,power)'));assert(!e.lua.includes('StartParticleFxNonLoopedOnEntity'));assert(!e.lua.includes('SetEntityHealth'));assert(!e.lua.includes('TriggerServerEvent'));assert(e.lua.includes("fivemro:healVfx:bandagehands"));
 const thumb=process.argv[2];if(thumb){fs.mkdirSync(thumb,{recursive:true});const local=sample('departure',.62).concat(sample('arrival',.62-p.sequenceDelay));const rows=[-.318,.318].flatMap(x=>local.map(r=>{let a=r.slice();a[0]+=x;a[1]-=.023;a[2]+=.861;return a}));fs.writeFileSync(path.join(thumb,'frames.json'),JSON.stringify(rows));for(const tex of new Set(rows.map(r=>r[15]))){let n=m.ccall('rk_texture','number',['string'],[tex]);fs.writeFileSync(path.join(thumb,tex+'.png'),m.HEAPU8.slice(m._rk_image(),m._rk_image()+n));}}
 console.log('PASS: palm envelope '+extent.toFixed(3)+'m, '+crossMax+' simultaneous visible crosses per hand, native bone-specific Lua export, finite native YPT and cleanup.');
})().catch(err=>{console.error(err);process.exit(1)});
