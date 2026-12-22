/* FiveM.ro trail runtime. This exact file runs in FiveM's client JS VM and the browser. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FiveMFootTrail=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const CONFIG=Object.freeze({limit:10,life:7.2,fadeTail:2.4,width:.38,length:.58,plant:.105,lift:.185,minInterval:.135,minDistance:.23,offset:.014});
 const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a),unit=a=>length(a)>1e-6?mul(a,1/length(a)):[0,0,0],smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
 function slot(){return {armed:true,last:null};}
 class Trail{
  constructor(opts={}){this.cfg=Object.assign({},CONFIG,opts,{limit:CONFIG.limit});this.clear();}
  clear(){this.prints=[];this.feet={L:slot(),R:slot()};this.lastTime=-Infinity;this.serial=0;}
  resetFeet(){for(const f of Object.values(this.feet))f.armed=true;}
  // Sample sole height, raycast hit/normal and foot direction. Lift-to-plant hysteresis
  // is deliberately independent of animation names so walking/running clips can vary.
  observe(side,sample,now){
   const f=this.feet[side];if(!f||!sample||!Number.isFinite(now))return false;
   if(!sample.hit||!vec(sample.pos)||!vec(sample.normal)||!vec(sample.forward)||!Number.isFinite(sample.height)){f.armed=true;return false;}
   if(sample.height>this.cfg.lift){f.armed=true;return false;}
   if(!sample.moving||sample.height>this.cfg.plant||sample.height<-.1||!f.armed)return false;
   if(now-this.lastTime<this.cfg.minInterval)return false;
   if(f.last&&length(sub(sample.pos,f.last))<this.cfg.minDistance){f.armed=false;return false;}
   const normal=unit(sample.normal);
   if(normal[2]<.55)return false; // no vertical projections
   let forward=unit(sub(sample.forward,mul(normal,dot(sample.forward,normal))));
   if(length(forward)<.5)return false;
   const ground=sample.pos.slice();f.last=ground;f.armed=false;this.lastTime=now;
   this.prints.unshift({id:++this.serial,side,pos:ground,normal,forward,born:now});
   if(this.prints.length>this.cfg.limit)this.prints.length=this.cfg.limit;
   return true;
  }
  expire(now){this.prints=this.prints.filter(p=>now-p.born<this.cfg.life);}
  frame(now){this.expire(now);const c=this.cfg;return this.prints.map((p,index)=>{
   const age=Math.max(0,now-p.born),rank=Math.max(.08,1-smooth(5,9.3,index)),ageFade=1-smooth(c.life-c.fadeTail,c.life,age);
   const opacity=rank*ageFade;
   // fast initial ignition, then cool from hot amber to deep orange.
   const glow=(.95-.64*smooth(.28,3.8,age))*opacity;
   const tint=[1,1-.34*smooth(.35,3.4,age),1-.67*smooth(.35,3.4,age)];
   return Object.assign({},p,{age,heat:glow,scorch:.88*opacity,tint,quad:quad(p,c)});
  });}
 }
 function quad(p,cfg=CONFIG){
  const n=unit(p.normal),f=unit(p.forward),r=unit(cross(f,n)),center=add(p.pos,mul(n,cfg.offset)),w=mul(r,cfg.width/2),l=mul(f,cfg.length/2);
  // order: back left, back right, toe right, toe left. Winding points up.
  return [sub(sub(center,w),l),sub(add(center,w),l),add(add(center,w),l),add(sub(center,w),l)];
 }
 function uv(side){return side==='L'?[[0,1],[1,1],[1,0],[0,0]]:[[1,1],[0,1],[0,0],[1,0]];}
 return Object.freeze({CONFIG,Trail,quad,uv,math:{clamp,add,sub,mul,dot,cross,length,unit,smooth}});
});
