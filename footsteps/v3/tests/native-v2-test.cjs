'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
let time=0,ray=0,frame=[],max=0,smoke=0,sparks=0,vehicle=false,teleport=0,stop=false,enabled=false,hook,commands={},raycasts=new Map(),drawable=10,kvp={},messages=[];
const period=.94,speed=1.28;
function foot(bone){
 const side=bone===0x3779||bone===0x083c?0:.5,phase=time/period+side,cycle=Math.floor(phase),u=phase-cycle,base=(cycle-side)*period;
 let y=speed*base+.29*period*speed,h=.035;
 if(u>.58){let k=(u-.58)/.42;y+=period*speed*k*k*(3-2*k);h+=.235*Math.sin(Math.PI*k);}
 const toe=bone===0x83c||bone===0x512d;return [side===0?-.135:.135,y+(toe?.1:0)+teleport,.12*(y+teleport)+h+(toe?0:.06)];
}
const ctx=vm.createContext({
 console:{log(s){messages.push(s)},warn(){throw Error('texture failure')}},GetEntityModel:()=>-1,GetPedDrawableVariationCollectionName:()=>'',GetPedDrawableVariationCollectionLocalIndex:()=>drawable,GetPedTextureVariation:()=>0,GetPedDrawableVariation:()=>drawable,GetResourceKvpString:k=>kvp[k]||null,SetResourceKvp:(k,v)=>{kvp[k]=v;},
 GetGameTimer:()=>Math.round(time*1000),PlayerPedId:()=>1,DoesEntityExist:()=>true,IsEntityDead:()=>false,GetEntityCoords:()=>[0,speed*time+teleport,.12*(speed*time+teleport)],GetEntitySpeed:()=>stop?0:speed,
 IsPedInAnyVehicle:()=>vehicle,IsPedRagdoll:()=>false,IsPedSwimming:()=>false,IsPedFalling:()=>false,IsPedJumping:()=>false,IsEntityInAir:()=>false,
 GetPedBoneIndex:()=>1,GetPedBoneCoords:(_p,b)=>foot(b),GetEntityForwardVector:()=>[0,1,0],GetGameplayCamCoord:()=>[3,speed*time-5,2.4],
 StartShapeTestLosProbe:(x,y,z)=>{let id=++ray;raycasts.set(id,[x,y,z]);return id;},
 GetShapeTestResult:id=>{const p=raycasts.get(id);raycasts.delete(id);return [2,true,[p[0],p[1],.12*p[1]],[0,-.119145,.992876],0];},
 CreateRuntimeTxd:()=>123,CreateRuntimeTextureFromImage:()=>456,DrawTexturedPoly:(...args)=>{assert(args.slice(0,9).every(Number.isFinite));assert(args[12]>=0&&args[12]<=255);if(args[14]==='ember-smoke-v2')smoke++;if(args[14]==='ember-spark-v2')sparks++;frame.push(args);},
 setTick:fn=>{hook=fn;return 5;},clearTick(){},RegisterCommand:(n,fn)=>commands[n]=fn,GetConvarInt:()=>1,exports:(n,fn)=>{enabled=fn;},on(){},GetCurrentResourceName:()=>'resource'
});
for(const n of ['trail-core.js','shoe-map.js','shoe-profile.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+n),'utf8'),ctx);
vm.runInContext(fs.readFileSync(fs.existsSync(path.join(__dirname,'../native-v2/client.js'))?path.join(__dirname,'../native-v2/client.js'):path.join(__dirname,'../native/client.js'),'utf8'),ctx);
commands.embersteps();commands.emberprofile(0,['combat']);assert(JSON.parse(kvp.ember_shoe_profiles_v3)['4294967295||10|*']==='combat');
for(let i=0;i<900;i++){time=i/60;frame=[];hook();max=Math.max(max,frame.length);assert(frame.length<=160,'10 footprints, 2 ground + 4 smoke + 2 sparks, 2 triangles each');}
assert(frame.some(a=>a[14]==='ember-combat-heat'),'combat profile renders');
drawable=11;commands.emberprofile(0,['formal']);
for(let i=900;i<1050;i++){time=i/60;frame=[];hook();}assert(frame.some(a=>a[14]==='ember-formal-heat'),'new shoe uses independently mapped formal tread');
assert(max>40,'world smoke renders on top of existing footprints');assert(smoke>0&&sparks>0,'airborne textures rendered');
stop=true; for(let i=1050;i<1550;i++){time=i/60;frame=[];hook();}
assert.equal(frame.length,0,'all marks fade while stationary');
stop=false;for(let i=1550;i<1610;i++){time=i/60;frame=[];hook();}
teleport=40;time+=.017;frame=[];hook();assert.equal(frame.length,0,'teleport clears trail in world');
enabled(false);frame=[];hook();assert.equal(frame.length,0);
console.log('PASS: actual client wrapper executed against mocked Cfx APIs; async shape hits, 10-slot cap, 160 triangle cap; smoke + spark render, stop/expiry, teleport cleanup and disable.');
