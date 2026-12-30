'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const packaged=path.resolve(__dirname,'../fivemro_native_vfx_tester/ember');
const root=fs.existsSync(packaged)?packaged:path.resolve(__dirname,'../../native-tester/fivemro_native_vfx_tester/ember');
const auto=require(root+'/auto-shoe.js');
for(const [label,id] of [['Black Combat Boots','combat'],['Brown Work Boots','work'],['White Sneakers','sport'],['Black Oxfords','formal'],['Barefoot','barefoot'],['Bocanci tactici','combat'],['Desculț','barefoot'],['Black High Heels','formal'],['Blue Hiking Boots','combat']])assert.equal(auto.classify({valid:true,label}).id,id,label);
assert.equal(auto.classify({valid:false,label:'Combat Boots'}).id,'neutral');
assert.equal(auto.classify({valid:true,label:'Custom Shoe 99'}).id,'neutral');
let time=0,ray=0,frame=[],hook,stopHook,drawable=10,texture=0,collection='',model=-1,vehicle=false,stopped=false,teleport=0,metadataCalls=0;
let metadata={valid:true,label:'Black Combat Boots'};
const api={},messages=[],rays=new Map(),commands={},textureLoads=[];
function exp(name,fn){api[name]=fn;}
exp.resource={emberShoeMetadata(){metadataCalls++;return metadata;}};
const period=.94,speed=1.28;
function foot(bone){
 const side=bone===0x3779||bone===0x083c?0:.5,phase=time/period+side,cycle=Math.floor(phase),u=phase-cycle,base=(cycle-side)*period;
 let y=speed*base+.29*period*speed,h=.035;
 if(u>.58){const k=(u-.58)/.42;y+=period*speed*k*k*(3-2*k);h+=.235*Math.sin(Math.PI*k);}
 const toe=bone===0x83c||bone===0x512d;
 return [side===0?-.135:.135,y+(toe?.1:0)+teleport,.12*(y+teleport)+h+(toe?0:.06)];
}
const ctx=vm.createContext({console,GetEntityModel:()=>model,GetPedDrawableVariationCollectionName:()=>collection,GetPedDrawableVariationCollectionLocalIndex:()=>drawable,GetPedTextureVariation:()=>texture,GetPedDrawableVariation:()=>drawable,
 GetGameTimer:()=>Math.round(time*1000),PlayerPedId:()=>1,DoesEntityExist:()=>true,IsEntityDead:()=>false,GetEntityCoords:()=>[0,speed*time+teleport,.12*(speed*time+teleport)],GetEntitySpeed:()=>stopped?0:speed,
 IsPedInAnyVehicle:()=>vehicle,IsPedRagdoll:()=>false,IsPedSwimming:()=>false,IsPedFalling:()=>false,IsPedJumping:()=>false,IsEntityInAir:()=>false,
 GetPedBoneIndex:()=>1,GetPedBoneCoords:(_p,b)=>foot(b),GetEntityForwardVector:()=>[0,1,0],GetGameplayCamCoord:()=>[3,speed*time-5,2.4],
 StartShapeTestLosProbe:(x,y,z)=>{rays.set(++ray,[x,y,z]);return ray;},
 GetShapeTestResult:id=>{const p=rays.get(id);rays.delete(id);return [2,true,[p[0],p[1],.12*p[1]],[0,-.119145,.992876],0];},
 CreateRuntimeTxd:()=>123,CreateRuntimeTextureFromImage:(_d,_n,file)=>{assert(fs.existsSync(path.join(root,'..',file)));textureLoads.push(file);return 456;},
 DrawTexturedPoly:(...a)=>{assert(a.slice(0,9).every(Number.isFinite));frame.push(a);},
 setTick:fn=>{hook=fn;return 5;},clearTick(){},RegisterCommand:(n,fn)=>commands[n]=fn,exports:exp,on:(_n,fn)=>stopHook=fn,GetCurrentResourceName:()=>'resource',SendNUIMessage:m=>messages.push(m)});
for(const n of ['trail-core.js','styles.js','kinetic.js','blood-peel.js','auto-shoe.js','client.js'])vm.runInContext(fs.readFileSync(path.join(root,n),'utf8'),ctx);
assert.equal(textureLoads.length,16,'only Ember profile textures load at startup');
function advance(seconds,limit=160){let seen=new Set();for(let i=0;i<Math.ceil(seconds*60);i++){time+=1/60;frame=[];hook();assert(frame.length<=limit);for(const a of frame)seen.add(a[14]);}return seen;}
assert(api.emberPlay('v3','auto'));
assert(advance(3).has('ember-combat-heat'));assert.equal(api.emberStatus().profile,'combat');assert.equal(metadataCalls,1);
drawable=11;metadata={valid:true,label:'Brown Oxfords'};
assert(advance(2).has('ember-formal-heat'));assert.equal(api.emberStatus().profile,'formal');
texture=1;metadata={valid:true,label:'Steel Toe Work Boots'};
assert(advance(2).has('ember-work-heat'));assert.equal(api.emberStatus().profile,'work');
collection='custom_pack';metadata={valid:false};advance(1);assert.equal(api.emberStatus().profile,'neutral');
metadata={valid:true,label:'Barefoot'};assert(advance(3).has('ember-barefoot-heat'),'retry metadata that was not loaded at first');
model=42;metadata={valid:true,label:'Blue Running Sneakers'};assert(advance(2).has('ember-sport-heat'));assert.equal(api.emberStatus().profile,'sport');
delete ctx.GetPedDrawableVariationCollectionName;delete ctx.GetPedDrawableVariationCollectionLocalIndex;
advance(1);assert.equal(api.emberStatus().shoe.collection,'@global');
assert(messages.some(m=>m.type==='emberShoe'&&m.profile==='work'));
stopped=true;advance(8);assert.equal(frame.length,0);stopped=false;advance(2);teleport=40;advance(1/60);assert.equal(frame.length,0);
for(const variant of ['v1','v2','v2.2','v3']){
 assert(api.emberPlay(variant,'auto'));const seen=advance(3);
 assert(seen.has(variant==='v1'?'heat':variant==='v3'?'ember-sport-heat':'ember-heat-v2'));
 if(variant==='v1')assert(!seen.has('ember-smoke-v2'));
 api.emberStop();advance(.1);assert.equal(frame.length,0);
}
for(const kind of ['blood','mud','wet','poison','smoke','gold']){
 assert(api.emberPlay('v3','auto',kind));const seen=advance(3);
 assert([...seen].some(n=>n.startsWith(kind+'-sport-')));
 assert.equal(api.emberStatus().surface,kind);
 assert(!seen.has('ember-smoke-v2')&&!seen.has('ember-spark-v2'));
 if(kind==='blood'){assert(seen.has('rp-blood-film'));assert(seen.has('rp-blood-fragment'));}
 if(kind==='smoke')assert(seen.has('rp-smoke'));
 if(kind==='poison')assert(seen.has('rp-slime-bubble'));
 if(kind==='gold')assert(seen.has('rp-gold-flake'));
 stopped=true;advance(32);assert.equal(frame.length,0);stopped=false;
 api.emberStop();advance(.1);assert.equal(frame.length,0);
}
assert(!api.emberPlay('v3','auto','bad'));
assert(textureLoads.length<42,'HD surface textures load only when drawn');
const beforeKinetic=textureLoads.length;assert(api.emberPlay('v3','auto','kinetic'));const combo=advance(3,320);
assert([...combo].some(n=>n.startsWith('kinetic-sport-')));for(const n of ['kr-filament','kr-mist','kr-spark','kr-contact'])assert(combo.has(n),n);
assert(textureLoads.length-beforeKinetic<=16);api.emberStop();advance(.1);assert.equal(frame.length,0);
assert(!api.emberPlay('bad','auto'));stopHook('resource');advance(.1);assert.equal(frame.length,0);
assert.deepEqual(Object.keys(commands),['vfxemberinspect']);
console.log('PASS automatic footwear metadata, drawable/texture/collection/model changes, retry, all four Ember versions, fade/teleport/stop; no external resource, mapping or account state.');
