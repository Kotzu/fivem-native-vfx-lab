const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{const web=path.resolve(__dirname,'../web'),create=require(path.join(web,'ragekit-lab.js')),m=await create({wasmBinary:fs.readFileSync(path.join(web,'ragekit-lab.wasm'))});
const color=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const rows=new Float32Array([
0,64,.53,0,.9,1.84,.95,.9,.30,.80,...color('#06100a'),.98,...color('#010302'),.78,1,
1,110,.32,.025,1.1,1.96,.95,1.4,.085,.025,...color('#2cdf60'),.92,...color('#075b24'),.5,1,
2,24,.31,0,.65,1.65,.95,.55,.2,.44,...color('#22a746'),.6,...color('#0b381a'),.23,1,
2,3,.18,0,.22,.8,.95,.10,1.16,.35,...color('#58fa7d'),.48,...color('#126a38'),.15,1]);
let p=m._malloc(rows.byteLength);m.HEAPU8.set(new Uint8Array(rows.buffer),p);
const n=m.ccall('rk_create','number',['string','number','number','number'],['fivemro_owner_void',p,4,.8]);assert(n>1024,m.UTF8ToString(m._rk_error()));let data=m.HEAPU8.slice(m._rk_created_data(),m._rk_created_data()+n);assert.equal(Buffer.from(data.slice(0,4)).toString(),'RSC7');assert.equal(new DataView(data.buffer).getUint32(4,true),68);assert.equal(m.UTF8ToString(m._rk_names()),'["fivemro_owner_void"]');assert.equal(m._rk_seek(.12,1),1);let particles=JSON.parse(m.UTF8ToString(m._rk_frame()));assert.equal(particles.length,201);assert(particles.every(row=>row.slice(0,15).every(Number.isFinite)));assert.equal(new Set(particles.map(row=>row[15])).size,4);let zs=particles.map(row=>row[2]);assert(Math.max(...zs)-Math.min(...zs)>1.3,'full-body height');
for(let i=0;i<4;i++){let size=m.ccall('rk_texture','number',['string'],['fivemro_owner_void_t'+i]);assert(size>100);let png=m.HEAPU8.slice(m._rk_image(),m._rk_image()+size);assert.deepEqual(Array.from(png.slice(0,4)),[137,80,78,71]);}
let ptr=m._malloc(data.length);m.HEAPU8.set(data,ptr);assert.equal(m._rk_load(ptr,data.length),1);m._free(ptr);m._rk_seek(.12,1);assert.deepEqual(JSON.parse(m.UTF8ToString(m._rk_frame())),particles);
rows[1]=7;m.HEAPU8.set(new Uint8Array(rows.buffer),p);assert(m.ccall('rk_create','number',['string','number','number','number'],['fivemro_owner_void',p,4,.8])>0);m._rk_seek(.12,1);assert.equal(JSON.parse(m.UTF8ToString(m._rk_frame())).length,144);assert.equal(m.ccall('rk_create','number',['string','number','number','number'],['bad/path',p,4,.8]),0);m._free(p);
fs.writeFileSync(path.join(web,'fivemro_owner_void.ypt'),data);
console.log('PASS: native RSC7 68, 4 layers, 201 particles, full-body Z coverage, 4 textures, byte reimport deterministic, edited count 144, validation. '+n+' bytes. No GTA runtime test.');
})().catch(e=>{console.error(e);process.exit(1)});
