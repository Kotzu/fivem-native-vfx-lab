'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../fivemro_native_vfx_tester/world'),core=require(root+'/world-fx.js');
for(const phase of ['departure','arrival','sequence'])for(let i=0;i<165;i++){
 const t=i/60,f=core.frame(t,{phase,scale:1,origin:[0,0,0],destination:[0,3.5,0]});
 assert(f.length<=core.MAX);for(const p of f){assert(core.TEXTURES.includes(p.texture)&&p.alpha>=0&&p.alpha<=1);assert(core.quad(p,[4,-7,3]).flat().every(Number.isFinite));}
}
assert(core.frame(.3).some(p=>p.texture==='void-smoke'));
assert(core.frame(.3).some(p=>p.texture==='void-mist'));
assert.equal(core.frame(3).length,0);
for(const scale of [.1,1,2.15,4])for(let i=0;i<165;i++){
 const t=i/60,f=core.frame(t,{effect:'reward-ascension-v7-world',scale,origin:[3,4,0]});
 assert(f.length<=core.MAX);for(const p of f){assert(core.TEXTURES.includes(p.texture)&&p.alpha>=0&&p.alpha<=1);const q=core.quad(p,[4,-7,3]);assert(q.flat().every(Number.isFinite));if(p.texture==='reward-core'||p.texture==='reward-halo')assert(Math.min(...q.map(v=>v[2]))>=1.9-1e-8);}
}
assert(core.frame(.8,{effect:'reward-ascension-v7-world'}).some(p=>p.texture==='reward-core'&&p.height>=17.49));
assert.equal(core.frame(2.66,{effect:'reward-ascension-v7-world'}).length,0);
let t=0,tick,counts=0,frame=[],extra={},stopHandler;
const ctx=vm.createContext({console,CreateRuntimeTxd:()=>1,CreateRuntimeTextureFromImage:()=>2,DrawTexturedPoly:(...a)=>{assert(a.slice(0,9).every(Number.isFinite));frame.push(a);counts++;},DrawLightWithRange(){},GetGameTimer:()=>t,PlayerPedId:()=>1,DoesEntityExist:()=>true,IsEntityDead:()=>false,GetOffsetFromEntityInWorldCoords:(_p,x,y,z)=>[x,y,z],GetEntityForwardVector:()=>[0,1,0],GetPedBoneIndex:()=>1,GetPedBoneCoords:()=>[0,0,1],GetGameplayCamCoord:()=>[4,4,3],setTick:f=>{tick=f;return 1},clearTick(){},exports:(n,f)=>extra[n]=f,on:(n,f)=>stopHandler=f,GetCurrentResourceName:()=>'vfxlab'});
for(const f of ['world-fx.js','client.js'])vm.runInContext(fs.readFileSync(root+'/'+f,'utf8'),ctx);
assert(extra.worldPlay({ped:1,bones:[],offset:[0,0,0],scale:1,phase:'sequence',spread:0,light:true}));
for(let k=0;k<200;k++){t=k*16.67;frame=[];tick();assert(frame.length<=core.MAX*2)}
assert(counts>0);assert.equal(frame.length,0);
t=4000;assert(extra.worldPlay({effect:'reward-ascension-v7-world',ped:1,bones:[],offset:[0,0,0],scale:1,phase:'sequence',light:true}));
t=4800;frame=[];tick();assert(frame.some(a=>a.includes('reward-core')));t=7000;frame=[];tick();assert.equal(frame.length,0);
extra.worldStop();stopHandler('vfxlab');
console.log('PASS: shared Blink graph, native textured-quad adapter, finite coords, triangle budget, expiry and stop; no YPT native called.');
