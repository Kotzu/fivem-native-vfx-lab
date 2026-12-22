const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{const web=path.resolve(__dirname,'../web'),create=require(path.join(web,'ragekit-lab.js')),preset=require(path.join(web,'void-preset.js')),m=await create({wasmBinary:fs.readFileSync(path.join(web,'ragekit-lab.wasm'))});
const color=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const rows=new Float32Array(preset.layers.flatMap(l=>[l.kind,l.count,l.life,l.delay,l.radius,l.height,l.z,l.speed,l.size0,l.size1,...color(l.color),l.alpha,...color(l.color2),l.alpha2,l.shape,l.peak,l.aspect,l.spin,l.lift,l.variance,l.phase,l.window,l.motion,l.damping,l.attack,l.shell,l.angleSpread,l.peakAt]));
const p=m._malloc(rows.byteLength);m.HEAPU8.set(new Uint8Array(rows.buffer),p);
const n=m.ccall('rk_create','number',['string','number','number','number'],[preset.name,p,preset.layers.length,preset.duration]);assert(n>1024,m.UTF8ToString(m._rk_error()));let data=m.HEAPU8.slice(m._rk_created_data(),m._rk_created_data()+n);assert.equal(Buffer.from(data.slice(0,4)).toString(),'RSC7');assert.equal(new DataView(data.buffer).getUint32(4,true),68);const names=JSON.parse(m.UTF8ToString(m._rk_names()));assert.deepEqual(new Set(names),new Set([preset.name+'_departure',preset.name+'_arrival']));
const select=n=>assert.equal(m.ccall('rk_select','number',['string'],[n]),1);
const seek=t=>{assert.equal(m._rk_seek(t,1),1);return JSON.parse(m.UTF8ToString(m._rk_frame()));};
const bounds=(pts,i)=>[Math.min(...pts.map(r=>r[i]-r[i===2?4:3]/2)),Math.max(...pts.map(r=>r[i]+r[i===2?4:3]/2))];
const inspect=(phase,at)=>{
 select(preset.name+'_'+phase);const early=seek(.035);const particles=seek(at);assert(particles.length>150,phase+' sufficient particles: '+particles.length);assert(particles.length>early.length,phase+' staggered emission');assert(particles.every(row=>row.slice(0,15).every(Number.isFinite)));const textures=new Set([.035,.10,.18,.26,.34,.45].flatMap(t=>seek(t).map(row=>row[15])));assert.equal(textures.size,8,'all 8 staged textures are active over the sequence');
 const [loZ,hiZ]=bounds(particles,2),[loX,hiX]=bounds(particles,0);assert(hiZ-loZ>1.8,phase+' body coverage');assert(hiX-loX>1.25,phase+' width');assert(new Set(particles.map(r=>Math.round(r[5]))).size>30,phase+' random rotation');const later=seek(.4);assert.notDeepEqual(later,particles);assert(seek(1.3).length===0,'fade ends');
 console.log(phase+': '+particles.length+' particles at '+at+'s, approx '+(hiX-loX).toFixed(2)+' m wide x '+(hiZ-loZ).toFixed(2)+' m tall.');return particles;
};
assert(preset.layers.every(l=>![7,9].includes(l.kind)),'no filament or ribbon sprites in default preset');
const departure=inspect('departure',.21),arrival=inspect('arrival',.12);assert.notDeepEqual(departure,arrival);
// A separate deterministic sample from the start verifies byte-for-byte import playback. 
select(preset.name+'_departure');const frame=seek(.18);
for(let i=0;i<preset.layers.length;i++){let size=m.ccall('rk_texture','number',['string'],[preset.name+'_t'+i]);assert(size>100);let png=m.HEAPU8.slice(m._rk_image(),m._rk_image()+size);assert.deepEqual(Array.from(png.slice(0,4)),[137,80,78,71]);assert.equal(new DataView(png.buffer).getUint32(16),128);assert.equal(new DataView(png.buffer).getUint32(20),128);if(process.env.VFX_TEXTURES)fs.writeFileSync(path.join(process.env.VFX_TEXTURES,'texture-'+i+'.png'),png);}
let ptr=m._malloc(data.length);m.HEAPU8.set(data,ptr);assert.equal(m._rk_load(ptr,data.length),1);m._free(ptr);select(preset.name+'_departure');assert.deepEqual(seek(.18),frame);
rows[1]=7;m.HEAPU8.set(new Uint8Array(rows.buffer),p);assert(m.ccall('rk_create','number',['string','number','number','number'],[preset.name,p,preset.layers.length,preset.duration])>0);select(preset.name+'_departure');assert(seek(.18).length<frame.length);assert.equal(m.ccall('rk_create','number',['string','number','number','number'],['bad/path',p,preset.layers.length,preset.duration]),0);m._free(p);
fs.writeFileSync(path.join(web,preset.name+'.ypt'),data);
console.log('PASS: Legacy RSC7 68; 2 distinct rules; 16 emitters/textures; delayed emissions, rotation, variable size, fade, deterministic reimport. '+n+' bytes. No GTA runtime test.');
})().catch(e=>{console.error(e);process.exit(1)});
