/* Original bone-attached Kinetic Drift + Ground Resonance graph.
   Same inputs produce the same world-space quads in Three.js and FiveM. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FiveMKinetic=api;})(globalThis,function(){
 'use strict';
 const BONES=Object.freeze({chest:[24818,'SKEL_Spine2'],pelvis:[11816,'SKEL_Pelvis'],neck:[39317,'SKEL_Neck_1'],Lshoulder:[45509,'SKEL_L_UpperArm'],Lelbow:[61163,'SKEL_L_Forearm'],Lwrist:[18905,'SKEL_L_Hand'],Rshoulder:[40269,'SKEL_R_UpperArm'],Relbow:[28252,'SKEL_R_Forearm'],Rwrist:[57005,'SKEL_R_Hand'],Lfoot:[14201,'SKEL_L_Foot'],Ltoe:[2108,'SKEL_L_Toe0'],Rfoot:[52301,'SKEL_R_Foot'],Rtoe:[20781,'SKEL_R_Toe0']});
 const TEXTURES=Object.freeze(['kr-mist','kr-filament','kr-spark','kr-contact']);
 const GOLD=[1,195/255,65/255],CYAN=[65/255,225/255,1],LIMIT=64,PARTICLES=40;
 const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const rand=(i,k)=>{const v=Math.sin(i*91.937+k*37.137)*43758.5453;return v-Math.floor(v);};
 const color=t=>GOLD.map((v,i)=>v*(1-t)+CYAN[i]*t);
 class Aura{
  constructor(core){this.core=core;this.clear();}
  clear(){this.started=null;this.last=null;this.bones={};this.particles=[];this.serial=0;this.buckets={};this.links={};this.forward=[0,1,0];}
  plant(p){this.links[p.side]={pos:p.pos.slice(),born:p.born};}
  sample(t,bones,forward){
   if(!Number.isFinite(t))return;
   if(this.last!==null&&(t<this.last||t-this.last>.5||(valid(bones.pelvis)&&valid(this.bones.pelvis)&&this.core.math.length(this.core.math.sub(bones.pelvis,this.bones.pelvis))>4)))this.clear();
   if(this.started===null)this.started=t;
   this.bones=Object.fromEntries(Object.entries(bones).filter(([,p])=>valid(p)).map(([k,p])=>[k,p.slice()]));
   this.forward=valid(forward)?forward.slice():[0,1,0];this.last=t;
   const m=this.core.math,right=m.unit(m.cross(this.forward,[0,0,1])),elapsed=t-this.started;
   const emitters=[['Lshoulder','spark',4],['Rshoulder','spark',4],['Lelbow','spark',3],['Relbow','spark',3],['Lfoot','mist',5],['Rfoot','mist',5],['Ltoe','spark',4],['Rtoe','spark',4]];
   emitters.forEach(([key,kind,rate],index)=>{
    const bucket=Math.floor(elapsed*rate+rand(index,72)),id=key+kind,p=this.bones[key];
    if(!p||this.buckets[id]===bucket)return;
    this.buckets[id]=bucket;const serial=++this.serial,foot=key.includes('foot')||key.includes('toe'),side=key[0]==='L'?-1:1;
    const origin=m.add(p,m.add(m.mul(right,side*(foot?.065:.045)+(rand(serial,2)-.5)*(foot?.045:.025)),[0,0,foot?.025:.015]));
    this.particles.push({id:serial,kind,origin,born:t,life:kind==='mist'?1.18:foot?.70:1.05,foot,
     velocity:m.add(m.mul(right,(rand(serial,4)-.5)*.065),[0,0,kind==='mist'?.22:.14+rand(serial,6)*.14]),tint:color(rand(serial,11))});
   });
   this.particles=this.particles.filter(p=>t-p.born<p.life).slice(-PARTICLES);
  }
  frame(t,eye){
   if(this.started===null||!valid(eye))return [];
   const c=this.core,m=c.math,b=this.bones,out=[],up=[0,0,1],right=m.unit(m.cross(this.forward,up)),phase=t-this.started;
   const strip=(a,z,width,alpha,tint)=>{
    const axis=m.sub(z,a),view=m.sub(eye,m.mul(m.add(a,z),.5));
    let across=m.unit(m.cross(axis,view));if(m.length(across)<.5)across=right;
    const w=m.mul(across,width/2);if(m.length(axis)<.005)return;
    out.push({texture:'kr-filament',quad:[m.sub(a,w),m.add(a,w),m.add(z,w),m.sub(z,w)],uv:c.BILLBOARD_UV,alpha,tint});
   };
   for(const side of ['L','R']){
    const sign=side==='L'?-1:1,outer=m.mul(right,sign),s=b[side+'shoulder'],elbow=b[side+'elbow'],wrist=b[side+'wrist'];
    const mix=side==='L'?.22:.78,breath=.90+.10*Math.sin(phase*1.6+sign);
    if(s&&elbow&&wrist){
     // Short curved glints on the shoulder cap and forearm; no long side rails.
     const toward=m.unit(m.sub(eye,s));
     let previous=null;
     for(let i=0;i<4;i++){
      const angle=-.8+i*.55;
      const p=m.add(s,m.add(m.mul(toward,.035),m.add(m.mul(outer,.025+.075*Math.sin(angle)),[0,0,.065*Math.cos(angle)])));
      if(previous)strip(previous,p,.017,.32*breath,color(mix));previous=p;
     }
     const axis=m.unit(m.sub(wrist,elbow)),mid=m.add(m.mul(elbow,.58),m.mul(wrist,.42));
     const raw=m.sub(eye,mid),normal=m.unit(m.sub(raw,m.mul(axis,m.dot(raw,axis)))),across=m.unit(m.cross(axis,normal));
     previous=null;
     for(let i=0;i<4;i++){
      const angle=-.85+i*.55;
      const p=m.add(mid,m.add(m.mul(normal,Math.cos(angle)*.057),m.add(m.mul(across,Math.sin(angle)*.057),m.mul(axis,angle*.024))));
      if(previous)strip(previous,p,.013,.26*breath,color(1-mix));previous=p;
     }
    }
    const foot=b[side+'foot'],link=this.links[side];
    if(foot)for(let i=0;i<2;i++){
     const angle=phase*2.2+i*Math.PI+sign*.4;
     const center=m.add(foot,m.add(m.mul(right,Math.cos(angle)*.065),m.add(m.mul(this.forward,Math.sin(angle)*.05),[0,0,.10+.025*Math.sin(angle*1.3)])));
     out.push({texture:'kr-mist',quad:c.billboard({center,width:.17,height:.29,rotation:Math.sin(angle)*.17},eye),uv:c.BILLBOARD_UV,alpha:.23+.035*Math.sin(angle),tint:color(i?.80:.15)});
    }
    if(foot&&link){
     const age=t-link.born,d=m.length(m.sub(foot,link.pos));
     if(age>=0&&age<.7&&d<.65){
      const a=m.add(link.pos,[0,0,.019]),mid=m.add(m.mul(m.add(a,foot),.5),m.add(m.mul(outer,.025),[0,0,.045]));
      strip(a,mid,.012,.32*(1-age/.7),color(mix));strip(mid,foot,.009,.25*(1-age/.7),color(1-mix));
     }
    }
   }
   for(const p of this.particles){
    const age=t-p.born,u=age/p.life;if(u<0||u>=1)continue;
    const curl=Math.sin(u*5+p.id)*.018*u,center=m.add(m.add(p.origin,m.mul(p.velocity,age)),m.mul(right,curl));
    const fade=m.smooth(0,.12,u)*(1-m.smooth(.35,1,u));
    const mist=p.kind==='mist',w=mist?.17+.16*u:.013+rand(p.id,19)*.014;
    const particle={center,width:w,height:mist?.22+.24*u:w*(p.foot?1.6:1.2),rotation:mist?Math.sin(u*3+p.id)*.22:0};
    out.push({texture:mist?'kr-mist':'kr-spark',quad:c.billboard(particle,eye),uv:c.BILLBOARD_UV,alpha:fade*(mist?.42:.84),tint:p.tint});
   }
   return out.filter(p=>p.alpha>.003).slice(0,LIMIT);
  }
 }
 return Object.freeze({BONES,TEXTURES,LIMIT,Aura,color});
});
