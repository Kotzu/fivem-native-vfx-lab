/* Local-only development resource; no player state, permissions or server logic changed. */
"use strict";
(function(){
 const core=globalThis.FiveMFootTrail;
 const trail=new core.Trail({adaptiveWalk:true,width:core.CONFIG.width*.90,length:core.CONFIG.length*.90}),dict="fivemro_ember_steps_v2";
 // SKEL_L_Foot, SKEL_L_Toe0, SKEL_R_Foot, SKEL_R_Toe0
 const bones={L:[0x3779,0x083C],R:[0xCC4D,0x512D]},pending={L:null,R:null};
 let enabled=false,ready=false,debug=false,nextDebug=0,debugCount={L:0,R:0},debugHeight={L:null,R:null},lastProbe=-Infinity,lastPed=0,lastPosition=null,lastTimer=0,tickId;
 const vec=v=>[Number(v[0]),Number(v[1]),Number(v[2])];
 const now=()=>GetGameTimer()/1000;
 function reset(){trail.clear();pending.L=pending.R=null;lastProbe=-Infinity;lastPosition=null;}
 function toggle(value){enabled=!!value;reset();console.log("[Ember Steps V2.1] "+(enabled?"enabled":"disabled"));}
 function init(){
  const txd=CreateRuntimeTxd(dict);
  const a=CreateRuntimeTextureFromImage(txd,"heat","assets/ember-heat-v2.png");
  const b=CreateRuntimeTextureFromImage(txd,"scorch","assets/ember-scorch-v2.png");
  const c=CreateRuntimeTextureFromImage(txd,"smoke","assets/ember-smoke-v2.png");
  const d=CreateRuntimeTextureFromImage(txd,"spark","assets/ember-spark-v2.png");
  ready=!!a&&!!b&&!!c&&!!d;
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
  if(trail.observe(side,{hit:true,pos:center,normal,forward:f,height,moving:true,speed:q.speed,toe:q.toe},q.time))debugCount[side]++;
 }
 function probe(ped,side,t){
  if(pending[side])return;
  const pair=bones[side];if(GetPedBoneIndex(ped,pair[0])<0||GetPedBoneIndex(ped,pair[1])<0)return;
  const ankle=vec(GetPedBoneCoords(ped,pair[0],0,0,0)),toe=vec(GetPedBoneCoords(ped,pair[1],0,0,0));
  const forward=vec(GetEntityForwardVector(ped));
  // Async world / static-world and object intersection; ignore own ped.
  const id=StartShapeTestLosProbe(toe[0],toe[1],toe[2]+.16,toe[0],toe[1],toe[2]-.45,17,ped,7);
  pending[side]={id,ankle,toe,forward,ped,time:t,speed:GetEntitySpeed(ped)};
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
  const pos=vec(GetEntityCoords(ped,false));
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
   console.log('[Ember V2.1] speed='+GetEntitySpeed(ped).toFixed(2)+' m/s | moving='+moving+' | contacts L/R='+debugCount.L+'/'+debugCount.R+' | toe heights L/R='+fmt(debugHeight.L)+'/'+fmt(debugHeight.R)+' | active='+frame.length);
   debugCount={L:0,R:0};
  }
  for(const p of frame.slice().reverse()){
   if(core.math.length(core.math.sub(p.pos,pos))>25)continue;
   const uv=core.uv(p.side);drawQuad(p.quad,uv,'scorch',p.scorch,[1,1,1]);
   const heat=p.quad.map(x=>core.math.add(x,core.math.mul(p.normal,.002)));
   drawQuad(heat,uv,'heat',p.heat,p.tint);
   airborne.push(...core.emissions(p));
  }
  airborne.sort((a,b)=>core.math.length(core.math.sub(b.center,eye))-core.math.length(core.math.sub(a.center,eye)));
  for(const e of airborne)drawQuad(core.billboard(e,eye),core.BILLBOARD_UV,e.kind,e.alpha,e.tint);
 }
 init();tickId=setTick(update);
 RegisterCommand('embersteps',()=>{if(GetConvarInt('vfx_footsteps_preview_enabled',0)===1)toggle(!enabled);},false);
 // Explicit local export for integration by the server owner's own client-side resource.
 // No network/server event, privilege escalation, or gameplay effect.
 RegisterCommand('emberdebug',()=>{if(GetConvarInt('vfx_footsteps_preview_enabled',0)===1){debug=!debug;nextDebug=0;debugCount={L:0,R:0};console.log("[Ember V2.1] diagnostics "+(debug?"on":"off"));}},false);
 exports('setEnabled',toggle);
 on('onResourceStop',name=>{if(name===GetCurrentResourceName()){clearTick(tickId);enabled=false;reset();}});
})();
