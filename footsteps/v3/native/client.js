/* Local-only development resource; no player state, permissions or server logic changed. */
"use strict";
(function(){
 const core=globalThis.FiveMFootTrail;
 let trail=new core.Trail({adaptiveWalk:true,profileEnabled:true});const dict="fivemro_ember_steps_v3";
 const shoes=globalThis.EmberShoeProfiles,shared=globalThis.EmberShoeMap||{},STORE="ember_shoe_profiles_v3";
 let labVariant='v3',labProfile='auto';let mapping={},activeProfile="sport",activeShoe=null,profileSource="fallback",nextShoeCheck=0;
 try{mapping=shoes.clean(JSON.parse(GetResourceKvpString(STORE)||"{}"),core.PROFILES);}catch(_){mapping=shoes.clean({},core.PROFILES);}
 // SKEL_L_Foot, SKEL_L_Toe0, SKEL_R_Foot, SKEL_R_Toe0
 const bones={L:[0x3779,0x083C],R:[0xCC4D,0x512D]},pending={L:null,R:null};
 let enabled=false,ready=false,debug=false,nextDebug=0,debugCount={L:0,R:0},debugHeight={L:null,R:null},lastProbe=-Infinity,lastPed=0,lastPosition=null,lastTimer=0,tickId;
 const vec=v=>[Number(v[0]),Number(v[1]),Number(v[2])];
 const now=()=>GetGameTimer()/1000;
 function reset(){trail.clear();nextShoeCheck=0;pending.L=pending.R=null;lastProbe=-Infinity;lastPosition=null;}
 function toggle(value){enabled=!!value;reset();console.log("[Ember Steps V3] "+(enabled?"enabled":"disabled"));}
 function shoeKey(ped){
  const slot=6,model=GetEntityModel(ped),texture=GetPedTextureVariation(ped,slot);
  if(typeof GetPedDrawableVariationCollectionName==='function'&&typeof GetPedDrawableVariationCollectionLocalIndex==='function'){
   try{const c=GetPedDrawableVariationCollectionName(ped,slot),i=GetPedDrawableVariationCollectionLocalIndex(ped,slot);
    if(typeof c==='string'&&Number.isInteger(i)&&i>=0)return shoes.identify(model,c,i,texture,true);
   }catch(_){}
  }
  return shoes.identify(model,'',GetPedDrawableVariation(ped,slot),texture,false);
 }
 function refreshShoe(ped,t,force=false){
  if(!force&&t<nextShoeCheck)return;nextShoeCheck=t+.35;
  try{
   const keys=shoeKey(ped),res=shoes.resolve(keys,mapping,shared,core.PROFILES);
   activeShoe=keys;activeProfile=labProfile!=='auto'?labProfile:res.id;profileSource=labProfile!=='auto'?'preview':res.source;trail.setProfile(activeProfile);
  }catch(_){activeShoe=null;activeProfile=labProfile!=='auto'?labProfile:'sport';profileSource='fallback';trail.setProfile(activeProfile);}
 }
 function save(){try{SetResourceKvp(STORE,JSON.stringify(mapping));}catch(e){console.warn('[Ember V3] local mapping not persisted: '+e.message);}}
 function init(){
  const txd=CreateRuntimeTxd(dict);
  const textures=new Set(['ember-smoke-v2','ember-spark-v2']);
  for(const p of Object.values(core.PROFILES)){textures.add(p.heat);textures.add(p.scorch);}
  const loaded=Array.from(textures,n=>CreateRuntimeTextureFromImage(txd,n,'assets/'+n+'.png'));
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
  const pos=vec(result[2]),normal=vec(result[3]);
  const height=q.toe[2]-pos[2];
  // Actual toe direction projected onto surface; center slightly behind toe.
  const forward=core.math.unit([q.toe[0]-q.ankle[0],q.toe[1]-q.ankle[1],0]);
  const f=core.math.length(forward)>.5?forward:q.forward;
  const tangent=core.math.unit(core.math.sub(f,core.math.mul(normal,core.math.dot(f,normal))));
  const center=core.math.sub(pos,core.math.mul(tangent,.09));
  debugHeight[side]=height;
  if(trail.observe(side,{hit:true,pos:center,normal,forward:f,height,moving:true,speed:q.speed,toe:q.toe,profile:q.profile},q.time))debugCount[side]++;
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
  const a=Math.round(255*alpha);if(a<1)return;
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
  const pos=vec(GetEntityCoords(ped,false));refreshShoe(ped,t);
  if(lastPosition&&core.math.length(core.math.sub(pos,lastPosition))>4)reset();lastPosition=pos;
  const moving=GetEntitySpeed(ped)>.45&&!IsPedInAnyVehicle(ped,false)&&!IsPedRagdoll(ped)&&!IsPedSwimming(ped)&&!IsPedFalling(ped)&&!IsPedJumping(ped)&&!IsEntityInAir(ped);
  if(!moving){pending.L=pending.R=null;trail.resetFeet();}
  else{
   contact(ped,'L',t,moving);contact(ped,'R',t,moving);
   if(t-lastProbe>(GetEntitySpeed(ped)<2.25?.020:.035)){lastProbe=t;probe(ped,'L',t);probe(ped,'R',t);}
  }
  const frame=trail.frame(t),airborne=[],eye=vec(GetGameplayCamCoord());
  if(debug&&t>=nextDebug){nextDebug=t+2;
   const fmt=v=>v===null?'no hit':v.toFixed(3);
   console.log('[Ember V3] speed='+GetEntitySpeed(ped).toFixed(2)+' m/s | moving='+moving+' | contacts L/R='+debugCount.L+'/'+debugCount.R+' | toe heights L/R='+fmt(debugHeight.L)+'/'+fmt(debugHeight.R)+' | active='+frame.length);
   debugCount={L:0,R:0};
  }
  for(const p of frame.slice().reverse()){
   if(core.math.length(core.math.sub(p.pos,pos))>25)continue;
   const uv=core.uv(p.side),def=core.PROFILES[p.profile]||core.PROFILES.sport;drawQuad(p.quad,uv,def.scorch,p.scorch,[1,1,1]);
   const heat=p.quad.map(x=>core.math.add(x,core.math.mul(p.normal,.002)));
   drawQuad(heat,uv,def.heat,p.heat,p.tint);
   airborne.push(...core.emissions(p));
  }
  airborne.sort((a,b)=>core.math.length(core.math.sub(b.center,eye))-core.math.length(core.math.sub(a.center,eye)));
  for(const e of airborne)drawQuad(core.billboard(e,eye),core.BILLBOARD_UV,e.kind==='smoke'?'ember-smoke-v2':'ember-spark-v2',e.alpha,e.tint);
 }
 init();tickId=setTick(update);
 RegisterCommand('embersteps',()=>{if(GetConvarInt('vfx_footsteps_preview_enabled',0)===1){const next=!enabled;if(next)setLabVariant('v3','auto');toggle(next);}},false);
 // Explicit local export for integration by the server owner's own client-side resource.
 // No network/server event, privilege escalation, or gameplay effect.
 RegisterCommand('emberdebug',()=>{if(GetConvarInt('vfx_footsteps_preview_enabled',0)===1){debug=!debug;nextDebug=0;debugCount={L:0,R:0};console.log("[Ember V3] diagnostics "+(debug?"on":"off"));}},false);
 function devEnabled(){return GetConvarInt('vfx_footsteps_preview_enabled',0)===1;}
 RegisterCommand('emberinspect',()=>{if(!devEnabled())return;refreshShoe(PlayerPedId(),now(),true);console.log('[Ember V3] '+JSON.stringify({shoe:activeShoe,profile:activeProfile,source:profileSource}));},false);
 RegisterCommand('emberprofile',(_source,args=[])=>{
  if(!devEnabled())return;const id=String(args[0]||'list').toLowerCase();
  if(id==='list'){console.log('[Ember V3] Profiles: '+Object.keys(core.PROFILES).join(', ')+' | emberprofile <id> [texture] | emberprofile auto');return;}
  refreshShoe(PlayerPedId(),now(),true);
  if(!activeShoe){console.log('[Ember V3] Shoe identification unavailable.');return;}
  const key=args[1]==='texture'?activeShoe.exact:activeShoe.base;
  if(id==='auto'){delete mapping[key];}
  else if(shoes.valid(id,core.PROFILES)){mapping[key]=id;}
  else{console.log('[Ember V3] Unknown profile: '+id);return;}
  save();refreshShoe(PlayerPedId(),now(),true);console.log('[Ember V3] '+key+' -> '+activeProfile+' ('+profileSource+')');
 },false);
 RegisterCommand('embermap',()=>{if(devEnabled())console.log('[Ember V3] Local shoe map: '+JSON.stringify(mapping));},false);
 function setLabVariant(variant,profile='auto'){
  if(!['v2','v2.2','v3'].includes(variant))return false;
  labVariant=variant;labProfile=shoes.valid(profile,core.PROFILES)?profile:'auto';
  const dim=variant==='v2.2'?{width:.3078,length:.4698}:{};
  trail=new core.Trail({adaptiveWalk:true,profileEnabled:variant==='v3',...dim});reset();return true;
 }
 exports('setLabVariant',setLabVariant);
 exports('setEnabled',toggle);
 on('onResourceStop',name=>{if(name===GetCurrentResourceName()){clearTick(tickId);enabled=false;reset();}});
})();
