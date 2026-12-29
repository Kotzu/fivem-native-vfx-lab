const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../fivemro_native_vfx_tester'),catalog=require(root+'/html/catalog.json'),core=require(root+'/world/world-fx.js');
let tick,t=0,count=0,api={},loaded=new Set(),logs=[];
const ctx=vm.createContext({console:{log:s=>logs.push(s)},LoadResourceFile:(_,f)=>fs.readFileSync(root+'/'+f,'utf8'),CreateRuntimeTxd:()=>1,CreateRuntimeTextureFromImage:(_,n,f)=>{assert(fs.existsSync(root+'/'+f));loaded.add(n);return 1},
DrawTexturedPoly:(...args)=>{assert.equal(args.length,24);assert(args.slice(0,13).every(Number.isFinite));assert(loaded.has(args[14]));assert(args.slice(15).every(v=>v>=0&&v<=1));count++},
DrawLightWithRange(){},GetGameTimer:()=>t,PlayerPedId:()=>1,DoesEntityExist:()=>true,IsEntityDead:()=>false,GetOffsetFromEntityInWorldCoords:(_p,x,y,z)=>[x,y,z],GetEntityForwardVector:()=>[0,1,0],GetPedBoneIndex:()=>1,GetPedBoneCoords:(_,id)=>[id===18905?-.4:.4,0,1],GetGameplayCamCoord:()=>[4,4,3],setTick:f=>{tick=f;return 1},clearTick(){},exports:(n,f)=>api[n]=f,on(){},GetCurrentResourceName:()=>'vfxlab'});
for(const f of ['world-fx.js','client.js'])vm.runInContext(fs.readFileSync(root+'/world/'+f,'utf8'),ctx);
let clips=0,peak=0,frames=0;
for(const e of catalog.effects.filter(e=>e.clip)){
 const clip=require(root+'/world/clips/'+e.id+'.json');core.registerClip(e.id,clip);
 for(const phase of e.rules.length===2?['sequence','arrival','departure']:['sequence']){
  const bones=e.bone==='hands'?[18905,57005]:[];
  const o={effect:e.id,ped:1,bones,offset:[0,0,0],scale:1,phase,spread:0,light:true};
  t=0;assert(api.worldPlay(o),logs.at(-1));let seen=false;
  for(let i=0;i<=Math.ceil(core.duration(o)*60)+2;i++){
   count=0;t=i*1000/60;tick();const arr=core.frame(t/1000,o);assert.equal(count,arr.length*2*(bones.length||1),e.id+' '+phase+' '+i+' '+logs.at(-1));
   peak=Math.max(peak,count);if(count)seen=true;frames++;
  }
  assert(seen,e.id);assert.equal(count,0);
  assert(api.worldPlay({...o,bones:[18905,57005],scale:2.15,loop:true}));t+=150;count=0;tick();assert(count>0);api.worldStop();count=0;tick();assert.equal(count,0);
 }
 clips++;
}
assert.equal(clips,16);assert.equal(catalog.effects.length,22);assert(!logs.some(v=>v.includes('error')));console.log({clips,frames,peakTriangles:peak});
