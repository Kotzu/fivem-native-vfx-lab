const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{const web=path.resolve(__dirname,'../web'),create=require(path.join(web,'ragekit-lab.js')),m=await create({wasmBinary:fs.readFileSync(path.join(web,'ragekit-lab.wasm'))});
 assert.equal(m._rk_demo(),1);assert.deepEqual(JSON.parse(m.UTF8ToString(m._rk_names())),['Original void demo']);
 assert.equal(m._rk_seek(.15,1),1);let p=JSON.parse(m.UTF8ToString(m._rk_frame()));assert.equal(p.length,140);assert(p[0].slice(0,15).every(Number.isFinite));
 assert.equal(m._rk_seek(.05,1),1);assert.equal(JSON.parse(m.UTF8ToString(m._rk_frame())).length,140);
 assert.equal(m._rk_seek(1.40,1),1);assert.equal(JSON.parse(m.UTF8ToString(m._rk_frame())).length,0);
 const b=m._malloc(16);m.HEAPU8.fill(0,b,b+16);assert.equal(m._rk_load(b,16),0);assert.match(m.UTF8ToString(m._rk_error()),/RSC7/);assert.equal(m._rk_model_convert(b,16,0,0),0);assert.equal(m._rk_model_convert(b,16,1,0),0);assert.equal(m._rk_model_add_texture(b,16),0);assert.equal(m._rk_map_read(b,16,0),0);assert.equal(m._rk_map_read(b,16,1),0);m._free(b);assert.equal(m.ccall('rk_model_hash','number',['string'],['adder'])>>>0,3078201489);
 console.log('PASS RageKit WASM: demo, particles, seek backwards, completion, invalid YPT rejection.');
})().catch(e=>{console.error(e);process.exit(1)});
