const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('three');
const root=path.resolve(__dirname,'../..'),native=path.join(root,'native-tester/fivemro_native_vfx_tester/ember');
const core=require('../../footsteps/v3/trail-core.js'),styles=require('../../footsteps/styles.js'),kinetic=require('../../footsteps/kinetic.js');
globalThis.FiveMKinetic=kinetic;globalThis.FiveMBloodPeel=require('../../footsteps/blood-peel.js');
assert.equal(fs.readFileSync(native+'/kinetic.js','utf8'),fs.readFileSync(root+'/footsteps/kinetic.js','utf8'));
let time=0,tick,draws=[];const api={};function exp(name,fn){api[name]=fn;}exp.resource={emberShoeMetadata:()=>({valid:true,label:'Black Combat Boots'})};
const rest={pelvis:[0,0,1.0],chest:[0,0,1.38],neck:[0,0,1.60],Lshoulder:[-.22,0,1.48],Rshoulder:[.22,0,1.48],Lelbow:[-.30,0,1.18],Relbow:[.30,0,1.18],Lwrist:[-.33,.015,.94],Rwrist:[.33,.015,.94],Lfoot:[-.14,.0,.10],Rfoot:[.14,.0,.10],Ltoe:[-.14,.15,.05],Rtoe:[.14,.15,.05]};
const byId=Object.fromEntries(Object.entries(kinetic.BONES).map(([k,[id]])=>[id,k]));
const eye=[2,-4,2],points=structuredClone(rest),ctx=vm.createContext({console,exports:exp,GetCurrentResourceName:()=>'resource',
 GetGameTimer:()=>time*1000,PlayerPedId:()=>1,GetEntityModel:()=>1,DoesEntityExist:()=>true,IsEntityDead:()=>false,
 GetEntityCoords:()=>points.pelvis,GetEntitySpeed:()=>0,GetEntityForwardVector:()=>[0,1,0],GetGameplayCamCoord:()=>eye,
 GetPedDrawableVariation:()=>1,GetPedTextureVariation:()=>0,GetPedBoneIndex:(_p,id)=>byId[id]?id:-1,GetPedBoneCoords:(_p,id)=>points[byId[id]],
 IsPedInAnyVehicle:()=>false,IsPedRagdoll:()=>false,IsPedSwimming:()=>false,IsPedFalling:()=>false,IsPedJumping:()=>false,IsEntityInAir:()=>false,
 CreateRuntimeTxd:()=>1,CreateRuntimeTextureFromImage:(_d,_n,file)=>{assert(fs.existsSync(path.join(native,'..',file)));return 1;},
 DrawTexturedPoly:(...args)=>draws.push(args),setTick:fn=>{tick=fn;return 1;},clearTick(){},on(){},RegisterCommand(){},SendNUIMessage(){}});
for(const name of ['trail-core.js','styles.js','kinetic.js','blood-peel.js','auto-shoe.js','client.js'])vm.runInContext(fs.readFileSync(path.join(native,name),'utf8'),ctx);
(async()=>{
 const src=fs.readFileSync(root+'/footsteps/styles-preview.js','utf8');const {createTrailPreview}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 class Loader{async loadAsync(url){const t=new T.Texture();t.name=url.split('/').at(-1).split('.png')[0];return t;}}
 const group=new T.Group(),preview=createTrailPreview({...T,TextureLoader:Loader},core,group,styles);
 preview.setVariant('kinetic');preview.setProfile('combat');await preview.load('kinetic');preview.toggle(true);assert(api.emberPlay('v3','combat','kinetic'));
 let triangles=0,max=0;
 for(let i=0;i<180;i++){
  time=i/60;
  for(const key of Object.keys(rest)){points[key]=rest[key].slice();if(key.includes('wrist')||key.includes('elbow'))points[key][1]+=.035*Math.sin(time*4);}
  const vec=p=>new T.Vector3(p[0],p[2],-p[1]),bone=name=>{const key=Object.keys(kinetic.BONES).find(k=>kinetic.BONES[k][1]===name);return key?vec(points[key]):undefined;};
  preview.sample({moving:false,phase:0,foot:s=>vec(points[s+'foot']),toe:s=>vec(points[s+'toe']),bone,forward:new T.Vector3(0,0,-1),now:time});
  preview.frame(time,{position:vec(eye)});draws=[];tick();
  const meshes=group.children.filter(o=>o.visible),expected=[];
  for(const mesh of meshes){
   const pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,mat=mesh.material;
   for(const ids of [[0,1,2],[0,2,3]])expected.push({p:ids.flatMap(j=>[pos.getX(j),-pos.getZ(j),pos.getY(j)]),uv:ids.flatMap(j=>[uv.getX(j),uv.getY(j),1]),texture:mat.map.name,rgba:[mat.color.r,mat.color.g,mat.color.b,mat.opacity].map(v=>Math.round(v*255))});
  }
  assert.equal(draws.length,expected.length,'actual native draw count equals visible browser geometry');max=Math.max(max,draws.length);triangles+=draws.length;
  draws.forEach((g,j)=>{const e=expected[j];for(let k=0;k<9;k++)assert(Math.abs(g[k]-e.p[k])<1e-5,'native/browser world-space vertex');assert.deepEqual(g.slice(9,13),e.rgba);assert.equal(g[14],e.texture);assert.deepEqual(g.slice(15),e.uv);});
 }
 assert(max>50&&max<=kinetic.LIMIT*2);assert(triangles>5000);
 const aura=new kinetic.Aura(core);aura.sample(0,rest,[0,1,0]);aura.sample(.1,rest,[0,1,0]);assert(aura.frame(.1,eye).length);aura.clear();assert.equal(aura.frame(.1,eye).length,0);
 aura.sample(1,rest,[0,1,0]);aura.sample(2,{},[0,1,0]);assert.equal(aura.frame(2,eye).length,0,'hitch/missing bones clears stale particles');
 api.emberStop();draws=[];tick();assert.equal(draws.length,0);preview.toggle(false);assert(!group.children.some(o=>o.visible));
 for(const profile of Object.keys(core.PROFILES))for(const side of ['L','R']){
  const trail=new core.Trail({profileEnabled:true});trail.setProfile(profile);assert(trail.observe(side,{hit:true,pos:[0,0,0],normal:[0,0,1],forward:[0,1,0],height:.03,moving:true},0));
  const layers=styles.frame('kinetic',trail.frame(.2)[0],core),sole=layers.ground.find(x=>x.texture.startsWith('kinetic-'));
  assert.deepEqual(sole.uv,core.uv(side));assert.equal(layers.ground.length,2);assert(layers.airborne.length<=4);
 }
 vm.runInContext('globalThis.FiveMKinetic=undefined',ctx);vm.runInContext(fs.readFileSync(native+'/client.js','utf8'),ctx);assert(api.emberPlay('v3','combat','ember'));assert(!api.emberPlay('v3','combat','kinetic'));api.emberStop();
 console.log(JSON.stringify({pass:true,frames:180,comparedTriangles:triangles,maxNativeTriangles:max,tests:'actual adapters: vertices, UV, textures, quantized RGBA, Stop; six sole profiles and L/R'}));
})().catch(e=>{console.error(e);process.exit(1)});
