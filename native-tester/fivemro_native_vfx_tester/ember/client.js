/* Ember renderer embedded in VFXLab; local preview only. */
"use strict";
(function(){
 const core=globalThis.FiveMFootTrail,peel=new globalThis.FiveMBloodPeel.Peel(globalThis.FiveMFootTrail);
 const kinetic=globalThis.FiveMKinetic?new globalThis.FiveMKinetic.Aura(core):null;
 let trail=new core.Trail({adaptiveWalk:true,profileEnabled:true});const dict="fivemro_lab_ember";
 const shoes=globalThis.EmberAutoShoe,styles=globalThis.FiveMFootStyles,cache=new Map(),textureCache=new Map();let txd;
 let surface='ember',labVariant='v3',labProfile='auto',activeProfile='neutral',activeShoe=null,profileSource='unknown',nextShoeCheck=0,shoeLabel='';
 // SKEL_L_Foot, SKEL_L_Toe0, SKEL_R_Foot, SKEL_R_Toe0
 const bones={L:[0x3779,0x083C],R:[0xCC4D,0x512D]},pending={L:null,R:null};
 let enabled=false,ready=false,debug=false,nextDebug=0,debugCount={L:0,R:0},debugHeight={L:null,R:null},lastProbe=-Infinity,lastPed=0,lastPosition=null,lastTimer=0,tickId;
 const vec=v=>[Number(v[0]),Number(v[1]),Number(v[2])];
 const now=()=>GetGameTimer()/1000;
 function reset(){trail.clear();peel.clear();kinetic?.clear();nextShoeCheck=0;pending.L=pending.R=null;lastProbe=-Infinity;lastPosition=null;}
 function toggle(value){enabled=!!value;reset();console.log("[VFXLab Steps / "+surface+"] "+(enabled?"enabled":"disabled"));}
 function shoeKey(ped){
  const model=GetEntityModel(ped),texture=GetPedTextureVariation(ped,6),globalDrawable=GetPedDrawableVariation(ped,6);
  let collection='@global',drawable=globalDrawable;
  if(typeof GetPedDrawableVariationCollectionName==='function'&&typeof GetPedDrawableVariationCollectionLocalIndex==='function'){
   try{const c=GetPedDrawableVariationCollectionName(ped,6),i=GetPedDrawableVariationCollectionLocalIndex(ped,6);
    if(typeof c==='string'&&Number.isInteger(i)&&i>=0){collection=c;drawable=i;}
   }catch(_){}
  }
  return {key:shoes.identity(model,collection,drawable,texture),model:Number(model)>>>0,collection,drawable,globalDrawable,texture};
 }
 function refreshShoe(ped,t,force=false){
  if(!force&&t<nextShoeCheck)return;nextShoeCheck=t+.35;
  const info=shoeKey(ped),previous=activeShoe?.key;
  let entry=cache.get(info.key);
  if(!entry||t>=entry.until){
   let metadata={valid:false};
   try{metadata=exports[GetCurrentResourceName()].emberShoeMetadata(ped)||metadata;}catch(_){}
   const result=shoes.classify(metadata);
   entry={...result,gxt:metadata.gxt||'',until:t+(metadata.valid?60:2)};
   if(!cache.has(info.key)&&cache.size>=256)cache.delete(cache.keys().next().value);
   cache.set(info.key,entry);
  }
  const next=labProfile!=='auto'?labProfile:entry.id;
  const changed=previous!==info.key||next!==activeProfile||entry.label!==shoeLabel;
  activeShoe=info;activeProfile=next;profileSource=labProfile!=='auto'?'preview':entry.source;shoeLabel=entry.label;
  trail.setProfile(activeProfile);
  // In-flight contacts from the old footwear must not create new old-profile marks.
  if(previous!==info.key){pending.L=pending.R=null;peel.resetFeet();}
  if(changed)SendNUIMessage({type:'emberShoe',profile:activeProfile,profileLabel:core.PROFILES[activeProfile]?.label||activeProfile,label:shoeLabel,source:profileSource});
 }
 function loadTexture(name){
  if(!textureCache.has(name)){
   const loaded=!!CreateRuntimeTextureFromImage(txd,name,'ember/assets/'+name+'.png');textureCache.set(name,loaded);
   if(!loaded)console.warn('[VFXLab Steps] Texture unavailable: '+name);
  }
  return textureCache.get(name);
 }
 function init(){
  txd=CreateRuntimeTxd(dict);
  const textures=new Set(['ember-smoke-v2','ember-spark-v2','heat','scorch']);
  for(const p of Object.values(core.PROFILES)){textures.add(p.heat);textures.add(p.scorch);}
  const loaded=Array.from(textures,n=>loadTexture(n));
  ready=loaded.every(Boolean);
  if(!ready)console.warn("[Ember Steps] runtime textures not loaded; check asset paths.");
 }
 function contact(ped,side,t,moving){
  const q=pending[side];if(!q)return;
  const result=GetShapeTestResult(q.id),status=result[0];
  if(status===1){if(t-q.time>.3)pending[side]=null;return;}
  pending[side]=null;
  if(status!==2||!result[1]){trail.observe(side,{hit:false,speed:q.speed},t);return;}
  if(t-q.time>.3||!moving||ped!==q.ped)return;
  const frame=core.contactFrame(q.ankle,q.toe,vec(result[2]),vec(result[3]),q.forward);
  debugHeight[side]=frame.height;
  if(trail.observe(side,{...frame,hit:true,moving:true,speed:q.speed,toe:q.toe,profile:q.profile},q.time)){debugCount[side]++;if(surface==='blood')peel.plant(trail.prints[0],q.toe,q.time);if(surface==='kinetic')kinetic.plant(trail.prints[0]);}
 }
 function probe(ped,side,t){
  if(pending[side])return;
  const pair=bones[side];if(GetPedBoneIndex(ped,pair[0])<0||GetPedBoneIndex(ped,pair[1])<0)return;
  const ankle=vec(GetPedBoneCoords(ped,pair[0],0,0,0)),toe=vec(GetPedBoneCoords(ped,pair[1],0,0,0));
  const forward=vec(GetEntityForwardVector(ped));
  // Async world / static-world and object intersection; ignore own ped.
  const id=StartShapeTestLosProbe(toe[0],toe[1],toe[2]+.16,toe[0],toe[1],toe[2]-.45,17,ped,7);
  pending[side]={id,ankle,toe,forward,ped,time:t,speed:GetEntitySpeed(ped),profile:activeProfile};
 }
 const drawNative=typeof DrawTexturedPoly==='function'?DrawTexturedPoly:typeof DrawSpritePoly==='function'?DrawSpritePoly:function(...args){Citizen.invokeNative('0x29280002282F1928',...args);};
 function drawQuad(q,uv,texture,alpha,tint){
  const a=Math.round(255*alpha);if(a<1||!loadTexture(texture))return;
  const rgb=tint.map(x=>Math.round(x*255));
  for(const ids of [[0,1,2],[0,2,3]]){
   const points=ids.reduce((r,i)=>r.concat(q[i]),[]),coords=ids.reduce((r,i)=>r.concat(uv[i],1),[]);
   drawNative(...points,...rgb,a,dict,texture,...coords);
  }
 }
 function update(){
  if(!enabled||!ready)return;
  const t=now(),ped=PlayerPedId();if(ped!==lastPed||t<lastTimer){reset();lastPed=ped;}lastTimer=t;
  if(!ped||!DoesEntityExist(ped)||IsEntityDead(ped)){reset();return;}
  const pos=vec(GetEntityCoords(ped,false));if(labVariant==='v3')refreshShoe(ped,t);
  if(lastPosition&&core.math.length(core.math.sub(pos,lastPosition))>4)reset();lastPosition=pos;
  if(surface==='kinetic'){
   const points={};
   if(!IsPedInAnyVehicle(ped,false)&&!IsPedSwimming(ped))for(const [key,[id]] of Object.entries(globalThis.FiveMKinetic.BONES))if(GetPedBoneIndex(ped,id)>=0)points[key]=vec(GetPedBoneCoords(ped,id,0,0,0));
   kinetic.sample(t,points,vec(GetEntityForwardVector(ped)));
  }
  const moving=GetEntitySpeed(ped)>.45&&!IsPedInAnyVehicle(ped,false)&&!IsPedRagdoll(ped)&&!IsPedSwimming(ped)&&!IsPedFalling(ped)&&!IsPedJumping(ped)&&!IsEntityInAir(ped);
  if(!moving){pending.L=pending.R=null;trail.resetFeet();}
  else{
   contact(ped,'L',t,moving);contact(ped,'R',t,moving);
   if(t-lastProbe>(GetEntitySpeed(ped)<2.25?.020:.035)){lastProbe=t;probe(ped,'L',t);probe(ped,'R',t);}
  }
  if(surface==='blood'){
   if(IsPedInAnyVehicle(ped,false)||IsPedFalling(ped)||IsPedSwimming(ped))peel.resetFeet();
   else for(const side of ['L','R'])if(GetPedBoneIndex(ped,bones[side][1])>=0)peel.sample(side,vec(GetPedBoneCoords(ped,bones[side][1],0,0,0)),t);
  }
  const frame=trail.frame(t),airborne=[],eye=vec(GetGameplayCamCoord());
  if(debug&&t>=nextDebug){nextDebug=t+2;
   const fmt=v=>v===null?'no hit':v.toFixed(3);
   console.log('[Ember V3] speed='+GetEntitySpeed(ped).toFixed(2)+' m/s | moving='+moving+' | contacts L/R='+debugCount.L+'/'+debugCount.R+' | toe heights L/R='+fmt(debugHeight.L)+'/'+fmt(debugHeight.R)+' | active='+frame.length);
   debugCount={L:0,R:0};
  }
  for(const p of frame.slice().reverse()){
   if(core.math.length(core.math.sub(p.pos,pos))>25)continue;
   const layers=styles.frame(surface,p,core,labVariant);
   for(const g of layers.ground)drawQuad(g.quad,g.uv,g.texture,g.alpha,g.tint);
   airborne.push(...layers.airborne);
  }
  airborne.sort((a,b)=>core.math.length(core.math.sub(b.center,eye))-core.math.length(core.math.sub(a.center,eye)));
  for(const e of airborne)drawQuad(core.billboard(e,eye),core.BILLBOARD_UV,e.texture,e.alpha,e.tint);
  if(surface==='blood')for(const g of peel.frame(t,eye))drawQuad(g.quad,g.uv,g.texture,g.alpha,g.tint);
  if(surface==='kinetic')for(const g of kinetic.frame(t,eye))drawQuad(g.quad,g.uv,g.texture,g.alpha,g.tint);
 }
 init();tickId=setTick(update);
 RegisterCommand('vfxemberinspect',()=>{
  refreshShoe(PlayerPedId(),now(),true);
  console.log('[VFXLab Ember] '+JSON.stringify({shoe:activeShoe,label:shoeLabel,profile:activeProfile,source:profileSource}));
 },false);
 function setLabVariant(variant,profile='auto',kind='ember'){
  if(!styles.valid(kind)||!['v1','v2','v2.2','v3'].includes(variant))return false;
  if(kind==='kinetic'&&!kinetic){console.error('[VFXLab] Kinetic graph not loaded. Server console: stop, refresh, ensure fivemro_native_vfx_tester.');return false;}
  surface=kind;
  labVariant=variant;labProfile=Object.prototype.hasOwnProperty.call(core.PROFILES,profile)?profile:'auto';
  const dim=variant==='v2.2'?{width:.3078,length:.4698}:{};
  trail=new core.Trail({adaptiveWalk:true,profileEnabled:variant==='v3',...styles.options(surface),...dim});reset();return true;
 }
 exports('emberPlay',(variant,profile='auto',kind='ember')=>{if(!ready||!setLabVariant(variant,profile,kind))return false;toggle(true);return true;});
 exports('emberStop',()=>{toggle(false);return true;});
 exports('emberStatus',()=>({enabled,surface,variant:labVariant,profile:activeProfile,source:profileSource,label:shoeLabel,shoe:activeShoe}));
 on('onResourceStop',name=>{if(name===GetCurrentResourceName()){clearTick(tickId);enabled=false;reset();}});
})();
