/* Native world-space renderer: same proven DrawTexturedPoly call shape as Ember. */
'use strict';
(function(){
 const core=globalThis.FiveMWorldFX,dict='fivemro_vfxlab_world_v2';
 let ready=false,active=null;
 const vec=v=>[Number(v[0]),Number(v[1]),Number(v[2])];
 const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n);
 const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
 const safe=(n,a,b,d)=>Number.isFinite(Number(n))?Math.max(a,Math.min(b,Number(n))):d;
 const log=s=>console.log('[VFX Lab World] '+s);
 const draw=typeof DrawTexturedPoly==='function'?DrawTexturedPoly:typeof DrawSpritePoly==='function'?DrawSpritePoly:(...args)=>Citizen.invokeNative('0x29280002282F1928',...args);
 try{
  const txd=CreateRuntimeTxd(dict);
  ready=core.TEXTURES.map(n=>CreateRuntimeTextureFromImage(txd,n,'world/assets/'+n+'.png')).every(Boolean);
  log(ready?core.TEXTURES.length+' runtime textures ready; no YPT used':'runtime texture initialization failed');
 }catch(e){log('init error: '+e.message);}
 function anchors(o){
  const ped=o.ped;if(!DoesEntityExist(ped)||IsEntityDead(ped))return [];
  if(o.bones.length)return o.bones.filter(id=>GetPedBoneIndex(ped,id)>=0).map(id=>vec(GetPedBoneCoords(ped,id,...o.offset)));
  const p=vec(GetOffsetFromEntityInWorldCoords(ped,...o.offset)),f=vec(GetEntityForwardVector(ped));
  return [{origin:p,destination:add(p,mul(f,o.spread))}];
 }
 function start(input){
  if(!ready||!input||typeof input!=='object')return false;
  const bones=Array.isArray(input.bones)?input.bones:Object.values(input.bones||{});
  const offset=Array.isArray(input.offset)?input.offset:Object.values(input.offset||{});
  if(!finite(offset)||!Number.isInteger(input.ped))return false;
  const o={ped:input.ped,bones:bones.map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=65535).slice(0,2),
   offset,effect:input.effect==='reward-ascension-v7-world'?input.effect:'void-v7-world',scale:safe(input.scale,.1,4,1),spread:safe(input.spread,0,10,0),phase:['departure','arrival','sequence'].includes(input.phase)?input.phase:'sequence',loop:input.loop===true,interval:safe(input.interval,300,8000,1000),light:input.light===true};
  const points=anchors(o);if(!points.length)return false;
  active={o,points,started:GetGameTimer(),cycle:0};log(o.effect+' accepted: world quads only');return true;
 }
 function stop(){active=null;}
 function quad(p,eye){
  const points=core.quad(p,eye),alpha=Math.round(p.alpha*255);
  if(alpha<1)return;
  for(const ids of [[0,1,2],[0,2,3]]){
   const xyz=ids.flatMap(i=>points[i]),uv=ids.flatMap(i=>[...core.UV[i],1]);
   if(xyz.every(Number.isFinite))draw(...xyz,255,255,255,alpha,dict,p.texture,...uv);
  }
 }
 const ticker=setTick(()=>{
  if(!active)return;
  const a=active,o=a.o;
  if(PlayerPedId()!==o.ped||!DoesEntityExist(o.ped)||IsEntityDead(o.ped)){stop();return;}
  const t=(GetGameTimer()-a.started)/1000,total=core.duration(o);
  if(t>total){
   if(!o.loop||a.cycle>=11){stop();return;}
   if(t<total+o.interval/1000)return;
   a.cycle++;a.started=GetGameTimer();a.points=anchors(o);return;
  }
  try{
   const eye=vec(GetGameplayCamCoord()),points=o.bones.length||o.effect==='reward-ascension-v7-world'?anchors(o):a.points;
   const sprites=[];
   for(const point of points){const origin=Array.isArray(point)?point:point.origin,destination=Array.isArray(point)?point:point.destination;
    if(finite(origin)&&finite(destination))sprites.push(...core.frame(t,{origin,destination,scale:o.scale,phase:o.phase,effect:o.effect,body:o.bones.length===0}));
   }
   sprites.sort((a,b)=>core.math.length(core.math.sub(b.center,eye))-core.math.length(core.math.sub(a.center,eye)));
   for(const p of sprites.slice(0,core.MAX))quad(p,eye);
   const p=points[0],origin=Array.isArray(p)?p:p?.origin;
   if(o.light&&finite(origin)&&t<.75){const fade=Math.max(0,1-t/.75);const rgb=o.effect==='reward-ascension-v7-world'?[235,244,154]:[54,220,100];DrawLightWithRange(origin[0],origin[1],origin[2]+.9*o.scale,...rgb,3.2*o.scale,1.3*fade*fade);}
  }catch(e){log('render error: '+e.message);stop();}
 });
 exports('worldPlay',start);exports('worldStop',stop);
 on('onResourceStop',r=>{if(r===GetCurrentResourceName()){stop();clearTick(ticker);}});
})();
