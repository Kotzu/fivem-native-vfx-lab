/* Shared authored world-space VFX graph. Identical bytes in the browser and FiveM.
   This graph never calls custom named particle dictionaries. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FiveMWorldFX=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const TAU=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a),unit=a=>length(a)>1e-6?mul(a,1/length(a)):[0,0,0];
 const TEXTURES=Object.freeze(['void-smoke','void-mist','void-spark','void-arc','reward-halo','reward-core','reward-ribbon','reward-ring']);
 const DURATION=2.15,DELAY=.30,MAX=1280,REWARD_DURATION=2.66;
 function rand(seed,k){const v=Math.sin(seed*91.937+k*37.137)*43758.5453;return v-Math.floor(v);}
 function phase(t,arrival,origin,scale,seed){
  if(t<0||t>DURATION)return [];
  const out=[],pulse=t=>smooth(0,.07,t)*(1-smooth(.40,1.0,t));
  function emit(texture,p,w,h,alpha,rotation=0){if(alpha>.007)out.push({texture,center:add(origin,mul(p,scale)),width:w*scale,height:h*scale,alpha:clamp(alpha),rotation});}
  // Dense charcoal clouds form around the silhouette, expand, curl and dissipate.
  for(let i=0;i<24;i++){
   const delay=(i%6)*.034,life=1.25+rand(seed,i+40)*.65,u=(t-delay)/life;
   if(u<0||u>=1)continue;
   const a=TAU*(i/24+rand(seed,i+12)*.18),r0=.18+rand(seed,i+9)*.26,expand=arrival?.48:.73;
   const radius=r0+expand*smooth(0,1,u),angle=a+(arrival?-1:1)*(.48*u+u*u*.35);
   const z=.16+rand(seed,i+88)*1.53+u*.44;
   const puff=.40+rand(seed,i+24)*.37+u*.75;
   const alpha=(.89-.17*rand(seed,i+51))*smooth(0,.16,u)*(1-smooth(.36,1,u));
   emit('void-smoke',[Math.cos(angle)*radius,Math.sin(angle)*radius,z],puff,puff*1.12,alpha,(rand(seed,i+62)-.5)*.7+u*.65);
  }
  // Controlled, low-saturation emerald vapor concentrated inside the black cloud.
  for(let i=0;i<12;i++){
   const d=(i%4)*.045,life=.88+rand(seed,i+120)*.34,u=(t-d)/life;
   if(u<0||u>=1)continue;
   const a=i/12*TAU+u*.95,rad=.20+.54*u,puff=.28+.38*u;
   emit('void-mist',[Math.cos(a)*rad,Math.sin(a)*rad,.23+rand(seed,i+150)*1.48+u*.22],puff,puff*1.14,.73*smooth(0,.12,u)*(1-smooth(.25,1,u)),a*.15);
  }
  // Short irregular emerald arcs, not long strands. Each has a brief flickering window.
  for(let i=0;i<6;i++){
   const d=.025+i*.072,life=.13+rand(seed,i+300)*.07,u=(t-d)/life;
   if(u<0||u>=1)continue;
   const a=TAU*rand(seed,i+331),r=.24+rand(seed,i+361)*.34;
   const flicker=.6+.4*Math.sin((u*21+i)*Math.PI)**2;
   emit('void-arc',[Math.cos(a)*r,Math.sin(a)*r,.35+rand(seed,i+381)*1.22],.32+rand(seed,i+401)*.26,.42+rand(seed,i+430)*.40,pulse(u)*flicker,a);
  }
  for(let i=0;i<14;i++){
   const d=(i%5)*.058,life=.42+rand(seed,i+511)*.5,u=(t-d)/life;
   if(u<0||u>=1)continue;
   const a=TAU*rand(seed,i+541),rad=.23+(.32+rand(seed,i+561)*.54)*u;
   const size=.024+rand(seed,i+571)*.035;
   emit('void-spark',[Math.cos(a)*rad,Math.sin(a)*rad,.12+rand(seed,i+511)*1.68+.46*u],size,size*1.45,.94*smooth(0,.07,u)*(1-smooth(.2,1,u)));
  }
  return out;
 }
 // Clear loot beacon: beam begins above the head, not inside the character.
 function reward(t,opts){
  if(t<0||t>=REWARD_DURATION)return [];
  const origin=opts.origin||[0,0,0],scale=Math.max(.10,Math.min(4,Number(opts.scale)||1));
  const body=opts.body!==false,base=body?1.90/scale:.12;
  const out=[],pulse=smooth(.03,.24,t)*(1-smooth(1.48,2.50,t)),lift=smooth(.12,.52,t);
  const height=Math.max(.04,17.5*lift),center=base+height/2;
  const emit=(texture,p,w,h,alpha,plane)=>{if(alpha>.007)out.push({texture,center:add(origin,mul(p,scale)),width:w*scale,height:h*scale,alpha:clamp(alpha),rotation:0,plane});};
  emit('reward-halo',[0,0,center],.88+.20*lift,height,pulse*.78);
  emit('reward-core',[0,0,center],.27,height,pulse*.97);
  // Two smooth expanding floor pulses. Never draw the beam itself through the ped.
  if(body)for(let i=0;i<2;i++){
   const u=(t-i*.38)/1.05;if(u<0||u>=1)continue;
   const size=1.05+2.35*smooth(0,1,u);
   emit('reward-ring',[0,0,.035+i*.007],size,size,.82*smooth(0,.12,u)*(1-smooth(.34,1,u)),'ground');
  }
  // Controlled ascending golden ribbons, orbit outside the body silhouette.
  for(let i=0;i<10;i++){
   const u=(t-.10-i*.095)/1.15;if(u<0||u>=1)continue;
   const a=TAU*(i/10)+u*1.1,rad=.58+.16*Math.sin(u*Math.PI),z=(body?.14:0)+u*(body?1.72:.6);
   const op=.57*smooth(0,.13,u)*(1-smooth(.55,1,u));
   emit('reward-ribbon',[Math.cos(a)*rad,Math.sin(a)*rad,z],.085,.47,op);
  }
  // Light packets travelling upward through the beacon, not explosive sparks.
  for(let i=0;i<4;i++){
   const u=(t-.20-i*.21)/1.12;if(u<0||u>=1)continue;
   const z=base+Math.min(height-.04,Math.max(0,17.5*u));if(z<base)continue;
   emit('reward-ribbon',[0,0,z],.24,.72,.68*pulse*smooth(0,.09,u)*(1-smooth(.68,1,u)));
  }
  return out;
 }
 // 60 Hz samples of each authored rule. One record per visible particle.
 const clips=new Map(),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 function registerClip(id,c){
  if(c.id!==id||!Array.isArray(c.layers)||!c.layers.length||c.layers.length>2||!Array.isArray(c.uv)||!Number.isFinite(c.duration))throw Error('Invalid clip '+id);
  const bytes=new Uint8Array(Math.floor(c.data.length*3/4));let n=0,value=0,bits=0;
  for(let i=0;i<c.data.length&&c.data[i]!=='=';i++){
   const k=alphabet.indexOf(c.data[i]);if(k<0)throw Error('Clip encoding '+id);
   value=(value<<6)|k;bits+=6;if(bits>=8){bits-=8;bytes[n++]=(value>>bits)&255;}
  }
  let pos=0;const frames=c.layers.map(layer=>layer.map(count=>{
   if(!Number.isInteger(count)||count<0||count>1024)throw Error('Frame size');
   const start=pos;pos+=count*17;return [start,pos];
  }));
  if(pos!==n)throw Error('Truncated '+id);
  const uv=c.uv.map(([u,v,s,t])=>[[u,t],[s,t],[s,v],[u,v]]);
  clips.set(id,{id,category:c.category,delay:c.delay/1000,duration:c.duration/1000,uv,frames,view:new DataView(bytes.buffer)});
 }
 function clipFrame(c,time,o){
  const sprites=[],s=Math.min(4,Math.max(.1,Number(o.scale)||1)),v=c.view;
  const forward=o.forward||[0,1,0],h=Math.hypot(forward[0],forward[1])||1,fx=forward[0]/h,fy=forward[1]/h;
  const mode=o.phase||'sequence';
  for(let layer=0;layer<c.frames.length;layer++){
   if(c.frames.length===2&&((mode==='departure'&&layer)||(mode==='arrival'&&!layer)))continue;
   const t=time-(layer&&mode==='sequence'?c.delay:0);if(t<0)continue;
   const f=c.frames[layer][Math.round(t*60)];if(!f)continue;
   const a=(layer&&c.category==='blink'&&o.destination)||o.origin||[0,0,0];
   for(let p=f[0];p<f[1];p+=17){
    const x=v.getInt16(p,true)*s/1000,y=v.getInt16(p+2,true)*s/1000,z=v.getInt16(p+4,true)*s/1000;
    sprites.push({texture:c.id,center:[a[0]+fy*x+fx*y,a[1]-fx*x+fy*y,a[2]+z],
     width:v.getUint16(p+6,true)*s/1000,height:v.getUint16(p+8,true)*s/1000,
     rotation:v.getInt16(p+10,true)*Math.PI/14400,rgb:[v.getUint8(p+12),v.getUint8(p+13),v.getUint8(p+14)],
     alpha:v.getUint8(p+15)/255,uv:c.uv[v.getUint8(p+16)]});
   }
  }
  return sprites;
 }
 function sortSprites(sprites,eye){
  for(const p of sprites){const c=p.center;p.distance=(c[0]-eye[0])**2+(c[1]-eye[1])**2+(c[2]-eye[2])**2;}
  return sprites.sort((a,b)=>b.distance-a.distance);
 }
 function duration(opts={}){
  const clip=clips.get(opts.effect);
  if(clip)return opts.phase==='sequence'||clip.frames.length===1?clip.duration:clip.frames[opts.phase==='arrival'?1:0].length/60+.04;
  return opts.effect==='reward-ascension-v7-world'?REWARD_DURATION:DURATION+(opts.phase==='sequence'?DELAY:0);}
 function frame(time,opts={}){
  if(clips.has(opts.effect))return clipFrame(clips.get(opts.effect),time,opts);
  if(opts.effect==='reward-ascension-v7-world')return reward(time,opts);
  const origin=opts.origin||[0,0,0],dest=opts.destination||origin,scale=Math.max(.10,Math.min(4,Number(opts.scale)||1)),seed=Number(opts.seed)||17,mode=opts.phase||'sequence';
  const p=mode==='arrival'?phase(time,true,dest,scale,seed+7):mode==='departure'?phase(time,false,origin,scale,seed):phase(time,false,origin,scale,seed).concat(phase(time-DELAY,true,dest,scale,seed+7));
  return p.slice(0,MAX);
 }
 function quad(p,eye){
  if(p.plane==='ground'){const x=[p.width/2,0,0],y=[0,p.height/2,0];return [sub(sub(p.center,x),y),sub(add(p.center,x),y),add(add(p.center,x),y),add(sub(p.center,x),y)];}
  const facing=unit([eye[0]-p.center[0],eye[1]-p.center[1],0]),f=length(facing)>.5?facing:[0,1,0],up=[0,0,1],r=unit(cross(up,f)),a=Math.cos(p.rotation),b=Math.sin(p.rotation);
  const x=mul(add(mul(r,a),mul(up,b)),p.width/2),y=mul(add(mul(up,a),mul(r,-b)),p.height/2);
  return [sub(sub(p.center,x),y),sub(add(p.center,x),y),add(add(p.center,x),y),add(sub(p.center,x),y)];
 }
 return Object.freeze({TEXTURES,DURATION,DELAY,MAX,frame,quad,duration,registerClip,sortSprites,UV:[[0,1],[1,1],[1,0],[0,0]],math:{length,sub}});
});
