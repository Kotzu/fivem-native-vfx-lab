/* Native world-space renderer: same proven DrawTexturedPoly call shape as Ember. */
'use strict';
(function(){
 const core=globalThis.FiveMWorldFX,dict='fivemro_vfxlab_world_v2';
 let ready=false,active=null,txd;const loaded=new Set();
 const vec=v=>[Number(v[0]),Number(v[1]),Number(v[2])];
 const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n);
 const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
 const safe=(n,a,b,d)=>Number.isFinite(Number(n))?Math.max(a,Math.min(b,Number(n))):d;
 const log=s=>console.log('[VFX Lab World] '+s);
 const draw=typeof DrawTexturedPoly==='function'?DrawTexturedPoly:typeof DrawSpritePoly==='function'?DrawSpritePoly:(...args)=>Citizen.invokeNative('0x29280002282F1928',...args);
 try{
  txd=CreateRuntimeTxd(dict);
  ready=core.TEXTURES.map(n=>CreateRuntimeTextureFromImage(txd,n,'world/assets/'+n+'.png')).every(Boolean);
  log(ready?core.TEXTURES.length+' runtime textures ready; no YPT used':'runtime texture initialization failed');
 }catch(e){log('init error: '+e.message);}
 function loadClip(id){
  if(loaded.has(id))return true;
  if(!/^(void-v[1-6](-1)?|reward-ascension-v[1-6]|heal-(bandage-v1|bandage-hands-v2|medkit-v1))$/.test(id))return false;
  const path='world/clips/'+id;
  try{
   const text=LoadResourceFile(GetCurrentResourceName(),path+'.json');
   if(!text)throw Error('missing timeline');
   core.registerClip(id,JSON.parse(text));
   if(!CreateRuntimeTextureFromImage(txd,id,path+'.png'))throw Error('missing texture');
   loaded.add(id);return true;
  }catch(e){log(id+' '+e.message);return false;}
 }
 function anchors(o){
  const ped=o.ped;if(!DoesEntityExist(ped)||IsEntityDead(ped))return [];
  if(o.bones.length){
   const delta=vec(GetOffsetFromEntityInWorldCoords(ped,...o.offset)),zero=vec(GetOffsetFromEntityInWorldCoords(ped,0,0,0));
   return o.bones.filter(id=>GetPedBoneIndex(ped,id)>=0).map(id=>add(vec(GetPedBoneCoords(ped,id,0,0,0)),add(delta,mul(zero,-1))));
  }
  const p=vec(GetOffsetFromEntityInWorldCoords(ped,...o.offset)),f=vec(GetEntityForwardVector(ped));
  return [{origin:p,destination:add(p,mul(f,o.spread))}];
 }
 function start(input){
  if(!ready||!input||typeof input!=='object')return false;
  const effect=input.effect||'void-v7-world';
  if(!['void-v7-world','reward-ascension-v7-world'].includes(effect)&&!loadClip(effect))return false;
  const bones=Array.isArray(input.bones)?input.bones:Object.values(input.bones||{});
  const offset=Array.isArray(input.offset)?input.offset:Object.values(input.offset||{});
  if(!finite(offset)||!Number.isInteger(input.ped))return false;
  const o={ped:input.ped,bones:bones.map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=65535).slice(0,2),
   offset,effect,scale:safe(input.scale,.1,4,1),spread:safe(input.spread,0,10,0),phase:['departure','arrival','sequence'].includes(input.phase)?input.phase:'sequence',loop:input.loop===true,interval:safe(input.interval,300,8000,1000),light:input.light===true};
  const points=anchors(o);if(!points.length)return false;
  active={o,points,started:GetGameTimer(),cycle:0};log(o.effect+' accepted: world quads only');return true;
 }
 function stop(){active=null;}
 function quad(p,eye){
  const points=core.quad(p,eye),alpha=Math.round(p.alpha*255);
  if(alpha<1)return;
  if(!points.every(finite))return;
  const [a,b,c,d]=points,[A,B,C,D]=p.uv||core.UV,[r,g,blue]=p.rgb||[255,255,255];
  draw(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],r,g,blue,alpha,dict,p.texture,A[0],A[1],1,B[0],B[1],1,C[0],C[1],1);
  draw(a[0],a[1],a[2],c[0],c[1],c[2],d[0],d[1],d[2],r,g,blue,alpha,dict,p.texture,A[0],A[1],1,C[0],C[1],1,D[0],D[1],1);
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
   const eye=vec(GetGameplayCamCoord()),points=anchors(o),forward=vec(GetEntityForwardVector(o.ped));
   const sprites=[];
   for(const point of points){const origin=Array.isArray(point)?point:point.origin,destination=Array.isArray(point)?point:point.destination;
    if(finite(origin)&&finite(destination))sprites.push(...core.frame(t,{origin,destination,forward,scale:o.scale,phase:o.phase,effect:o.effect,body:o.bones.length===0}));
   }
   core.sortSprites(sprites,eye);
   for(const p of sprites.slice(0,core.MAX))quad(p,eye);
   const p=points[0],origin=Array.isArray(p)?p:p?.origin;
   if(o.light&&finite(origin)&&t<.75){const fade=Math.max(0,1-t/.75);const rgb=o.effect.startsWith('reward-')?[235,244,154]:o.effect.startsWith('heal-')?[104,255,158]:[54,220,100];DrawLightWithRange(origin[0],origin[1],origin[2]+(o.bones.length?0:.9*o.scale),...rgb,(o.bones.length?.55:3.2)*o.scale,1.3*fade*fade);}
  }catch(e){log('render error: '+e.message);stop();}
 });
 exports('worldPlay',start);exports('worldStop',stop);
 on('onResourceStop',r=>{if(r===GetCurrentResourceName()){stop();clearTick(ticker);}});
})();
