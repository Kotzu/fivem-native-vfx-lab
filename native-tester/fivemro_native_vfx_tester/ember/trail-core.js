/* FiveM.ro trail runtime. This exact file runs in FiveM's client JS VM and the browser. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FiveMFootTrail=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const CONFIG=Object.freeze({limit:10,life:7.2,fadeTail:2.4,width:.38,length:.58,plant:.105,lift:.185,minInterval:.135,minDistance:.23,offset:.014});
 const PROFILES=Object.freeze({neutral:Object.freeze({label:'Talpă neutră · necunoscută',width:.29,length:.46,heat:'ember-neutral-heat',scorch:'ember-neutral-scorch'}),sport:Object.freeze({label:'Sport · original',width:.3078,length:.4698,heat:'ember-sport-heat',scorch:'ember-sport-scorch'}),combat:Object.freeze({label:'Bocanc tactic',width:.338,length:.492,heat:'ember-combat-heat',scorch:'ember-combat-scorch'}),work:Object.freeze({label:'Bocanc de lucru',width:.325,length:.485,heat:'ember-work-heat',scorch:'ember-work-scorch'}),formal:Object.freeze({label:'Pantof elegant',width:.278,length:.452,heat:'ember-formal-heat',scorch:'ember-formal-scorch'}),barefoot:Object.freeze({label:'Desculț',width:.268,length:.445,heat:'ember-barefoot-heat',scorch:'ember-barefoot-scorch'})});
 const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a),unit=a=>length(a)>1e-6?mul(a,1/length(a)):[0,0,0],smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
 // Anchor both renderers to the toe ray hit, using the foot's own ground heading.
 function contactFrame(ankle,toe,hit,normal,fallbackForward){
  const heading=unit([toe[0]-ankle[0],toe[1]-ankle[1],0]);
  const forward=length(heading)>.5?heading:fallbackForward;
  const tangent=unit(sub(forward,mul(normal,dot(forward,normal))));
  return {pos:sub(hit,mul(tangent,.09)),normal,forward,height:toe[2]-hit[2]};
 }
 function slot(){return {armed:true,last:null,lastTime:-Infinity,prev:null,heights:[],swing:false};}
 class Trail{
  constructor(opts={}){this.cfg=Object.assign({},CONFIG,opts,{limit:CONFIG.limit});this.profile='sport';this.clear();}
  setProfile(id){if(Object.prototype.hasOwnProperty.call(PROFILES,id)){this.profile=id;return true;}return false;}
  clear(){this.prints=[];this.feet={L:slot(),R:slot()};this.lastTime=-Infinity;this.serial=0;}
  resetFeet(){for(const f of Object.values(this.feet)){f.armed=true;f.prev=null;f.heights=[];f.swing=false;}}
  // Sample sole height, raycast hit/normal and foot direction. Lift-to-plant hysteresis
  // is deliberately independent of animation names so walking/running clips can vary.
  observe(side,sample,now){
   const f=this.feet[side];if(!f||!sample||!Number.isFinite(now))return false;
   if(!sample.hit||!vec(sample.pos)||!vec(sample.normal)||!vec(sample.forward)||!Number.isFinite(sample.height)){
    // An occasional missed async ray is not itself a new footstep.
    if(!this.cfg.adaptiveWalk||sample.speed>=2.25)f.armed=true;
    return false;
   }
   const slow=this.cfg.adaptiveWalk&&Number.isFinite(sample.speed)&&sample.speed<2.25;
   const h=sample.height;
   if(slow){
    // A planted foot travels much less in world space than the swinging foot.
    // The rolling low envelope compensates for footwear and low-clearance walk clips.
    const toe=vec(sample.toe)?sample.toe:sample.pos;
    const prev=f.prev,dt=prev?now-prev.t:0;
    const velocity=prev&&dt>.001&&dt<.25?Math.hypot(toe[0]-prev.toe[0],toe[1]-prev.toe[1])/dt:null;
    f.prev={toe:toe.slice(),h,t:now};
    f.heights.push({h,t:now});f.heights=f.heights.filter(v=>now-v.t<=1.35);
    const floor=clamp(Math.min(...f.heights.map(v=>v.h)),.015,.17);
    const plant=clamp(floor+.045,.105,.215);
    const dist=f.last?Math.hypot(sample.pos[0]-f.last[0],sample.pos[1]-f.last[1]):Infinity;
    const swingSpeed=Math.max(.48,sample.speed*1.05);
    const settleSpeed=Math.max(.40,sample.speed*.8);
    if(f.last && now-f.lastTime>.15 && (h>plant+.02 || (dist>.13&&velocity!==null&&velocity>swingSpeed))){
     f.armed=true;f.swing=true;
    }
    const settled=velocity===null?!f.last:velocity<=settleSpeed;
    if(!sample.moving||h>plant||h<-.08||!f.armed||!settled)return false;
    if(now-this.lastTime<.095||now-f.lastTime<.18||dist<.16)return false;
   }else{
    // Preserve the V2 detector for jogging/running, confirmed 1:1 in-game.
    if(h>this.cfg.lift){f.armed=true;return false;}
    if(!sample.moving||h>this.cfg.plant||h<-.1||!f.armed)return false;
    if(now-this.lastTime<this.cfg.minInterval)return false;
    if(f.last&&length(sub(sample.pos,f.last))<this.cfg.minDistance){f.armed=false;return false;}
   }
   const normal=unit(sample.normal);
   if(normal[2]<.55)return false; // no vertical projections
   let forward=unit(sub(sample.forward,mul(normal,dot(sample.forward,normal))));
   if(length(forward)<.5)return false;
   const ground=sample.pos.slice();f.last=ground;f.lastTime=now;f.armed=false;f.swing=false;this.lastTime=now;
   this.prints.unshift({id:++this.serial,side,pos:ground,normal,forward,born:now,profile:this.cfg.profileEnabled?(sample.profile&&Object.prototype.hasOwnProperty.call(PROFILES,sample.profile)?sample.profile:this.profile):null});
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
  const dim=PROFILES[p.profile]||cfg;const n=unit(p.normal),f=unit(p.forward),r=unit(cross(f,n)),center=add(p.pos,mul(n,cfg.offset)),w=mul(r,dim.width/2),l=mul(f,dim.length/2);
  // order: back left, back right, toe right, toe left. Winding points up.
  return [sub(sub(center,w),l),sub(add(center,w),l),add(add(center,w),l),add(sub(center,w),l)];
 }
 // Texture is a top-down right sole (big toe on image-left); mirror only the left foot.
 function uv(side){return side==='R'?[[0,1],[1,1],[1,0],[0,0]]:[[1,1],[0,1],[0,0],[1,0]];}
 // Ember V2: deterministic world-space smoke and sparse glowing embers.
 const EMISSION=Object.freeze({smokeSlots:4,sparkSlots:2,maxAge:2.55,maxHeight:1.04});
 const BILLBOARD_UV=Object.freeze([[0,1],[1,1],[1,0],[0,0]].map(Object.freeze));
 function rand(id,k){const v=Math.sin(id*91.937+k*37.137)*43758.5453;return v-Math.floor(v);}
 function emissions(p){
  if(!p||p.age<0||p.age>EMISSION.maxAge)return [];
  const out=[],right=unit(cross(p.forward,p.normal)),base=p.pos,age=p.age;
  const rank=Math.min(1,Math.max(0,p.scorch/.88));
  for(let i=0;i<EMISSION.smokeSlots;i++){
   const delay=i*.19,lifetime=1.55+rand(p.id,i+4)*.36,t=(age-delay)/lifetime;
   if(t<0||t>=1)continue;
   const q=smooth(0,1,t),curl=(rand(p.id,12+i)-.5)*.24;
   const drift=mul(right,curl*q+Math.sin(t*5.2+i*.9)*.055*q);
   const lengthDrift=mul(p.forward,(rand(p.id,25+i)-.5)*.18*q+(i%2?.07:-.07));
   const center=add(add(add(base,drift),lengthDrift),[0,0,.105+q*.635]);
   const alpha=(.78-.10*i)*smooth(0,.14,t)*(1-smooth(.34,1,t))*rank;
   out.push({kind:'smoke',slot:i,center,width:.22+.31*q,height:.24+.40*q,rotation:(rand(p.id,i+31)-.5)*.45+Math.sin(t*3+i)*.15,alpha,tint:[1,.92-.26*q,.76-.34*q]});
  }
  for(let i=0;i<EMISSION.sparkSlots;i++){
   const delay=.06+.24*i,t=(age-delay)/(.85+rand(p.id,42+i)*.24);
   if(t<0||t>=1)continue;
   const center=add(add(base,mul(right,(rand(p.id,51+i)-.5)*(.10+.18*t))),[0,0,.055+.66*t]);
   const a=smooth(0,.06,t)*(1-smooth(.19,1,t))*rank;
   out.push({kind:'spark',slot:i,center,width:.034-.015*t,height:.05-.023*t,rotation:0,alpha:a*.86,tint:[1,.93,.8]});
  }
  return out.filter(x=>x.alpha>.003);
 }
 function billboard(p,eye){
  const facing=unit([eye[0]-p.center[0],eye[1]-p.center[1],0]);
  const face=length(facing)>.5?facing:[0,1,0],up=[0,0,1],r=unit(cross(up,face)),c=Math.cos(p.rotation||0),s=Math.sin(p.rotation||0);
  const a=mul(add(mul(r,c),mul(up,s)),p.width/2),b=mul(add(mul(up,c),mul(r,-s)),p.height/2);
  return [sub(sub(p.center,a),b),sub(add(p.center,a),b),add(add(p.center,a),b),add(sub(p.center,a),b)];
 }
 return Object.freeze({CONFIG,PROFILES,EMISSION,BILLBOARD_UV,emissions,billboard,Trail,quad,uv,contactFrame,math:{clamp,add,sub,mul,dot,cross,length,unit,smooth}});
});
