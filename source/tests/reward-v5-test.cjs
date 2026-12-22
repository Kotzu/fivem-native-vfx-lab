'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const w=path.resolve(__dirname,'../web'),p=require(path.join(w,'reward-beacon-preset.js')),v4=require(path.join(w,'reward-flow-preset.js')),smooth=require(path.join(w,'custom-textures.js')),create=require(path.join(w,'ragekit-lab.js'));
(async()=>{const m=await create({wasmBinary:fs.readFileSync(path.join(w,'ragekit-lab.wasm'))});const data=fs.readFileSync(path.join(w,p.name+'.ypt'));
 assert.equal(data.subarray(0,4).toString(),'RSC7');assert.equal(data.readUInt32LE(4),68);
 assert.deepEqual(p.layers.slice(0,10),v4.layers,'body V4 layers unmodified');
 const raw=zlib.inflateRawSync(data.subarray(16));for(const l of p.layers)assert(raw.includes(Buffer.from(smooth.paint(l.sprite))),'sprite pixels embedded');
 const a=m._malloc(data.length);m.HEAPU8.set(data,a);assert(m._rk_load(a,data.length));m._free(a);
 const names=JSON.parse(m.UTF8ToString(m._rk_names()));assert.deepEqual(new Set(names),new Set([p.name+'_departure',p.name+'_arrival']));
 const sample=(rule,t)=>{if(t<0)return [];assert(m.ccall('rk_select','number',['string'],[rule]));assert(m._rk_seek(t,1));return JSON.parse(m.UTF8ToString(m._rk_frame()))};
 const first=t=>sample(p.name+'_departure',t),second=t=>sample(p.name+'_arrival',t-p.sequenceDelay);
 const beam=t=>first(t).filter(r=>r[15]===p.name+'_t10'||r[15]===p.name+'_t11');
 assert.equal(beam(.09).length,0);
 for(const t of [.20,.30,.45,.60,.85,1.10,1.40,1.60]){
  const rows=beam(t);assert.equal(rows.length,2);
  assert(rows.every(r=>Math.abs(r[2]-9.75)<.05&&Math.abs(r[4]-19.5)<.05&&Math.abs(r[2]-r[4]/2)<.05&&Math.abs(r[0])<.1&&Math.abs(r[1])<.1),'beam starts at ground, rises 19.5m');
  assert(Math.abs(rows[0][3]-1.8525)<.001);assert(Math.abs(rows[1][3]-.6045)<.001);
  assert(rows.every(r=>r.slice(0,15).every(Number.isFinite)));
 }
 assert(beam(.45)[1][9]>beam(.20)[1][9]);assert(beam(.45)[1][9]>beam(1.40)[1][9]);
 assert.equal(first(2.2).length+second(2.2).length,0);
 const patched=await smooth.patch(new Uint8Array(data),p.name,p.layers);assert.deepEqual(zlib.inflateRawSync(patched.slice(16)),raw,'idempotent named graph patch');
 const invalid=structuredClone(p.layers);invalid.at(-1).size0=100;await assert.rejects(smooth.patch(new Uint8Array(data),p.name,invalid),/size range/);
 console.log('PASS V5: actual native YPT decoded: 19.5m height, anchored near ground, 1.8525m sheath, 0.6045m core, same V4 layers, clean fade and no persistent particles.');
})().catch(err=>{console.error(err);process.exit(1)});
