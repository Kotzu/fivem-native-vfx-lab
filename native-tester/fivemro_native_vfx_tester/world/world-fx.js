/* Shared authored world-space VFX graph. Identical bytes in the browser and FiveM.
   This graph never calls custom named particle dictionaries. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FiveMWorldFX=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const TAU=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a),unit=a=>length(a)>1e-6?mul(a,1/length(a)):[0,0,0];
 const TEXTURES=Object.freeze(['void-smoke','void-mist','void-spark','void-arc']);
 const DURATION=2.15,DELAY=.30,MAX=112;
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
 function frame(time,opts={}){
  const origin=opts.origin||[0,0,0],dest=opts.destination||origin,scale=Math.max(.10,Math.min(4,Number(opts.scale)||1)),seed=Number(opts.seed)||17,mode=opts.phase||'sequence';
  const p=mode==='arrival'?phase(time,true,dest,scale,seed+7):mode==='departure'?phase(time,false,origin,scale,seed):phase(time,false,origin,scale,seed).concat(phase(time-DELAY,true,dest,scale,seed+7));
  return p.slice(0,MAX);
 }
 function quad(p,eye){
  const facing=unit([eye[0]-p.center[0],eye[1]-p.center[1],0]),f=length(facing)>.5?facing:[0,1,0],up=[0,0,1],r=unit(cross(up,f)),a=Math.cos(p.rotation),b=Math.sin(p.rotation);
  const x=mul(add(mul(r,a),mul(up,b)),p.width/2),y=mul(add(mul(up,a),mul(r,-b)),p.height/2);
  return [sub(sub(p.center,x),y),sub(add(p.center,x),y),add(add(p.center,x),y),add(sub(p.center,x),y)];
 }
 return Object.freeze({TEXTURES,DURATION,DELAY,MAX,frame,quad,UV:[[0,1],[1,1],[1,0],[0,0]],math:{length,sub}});
});
