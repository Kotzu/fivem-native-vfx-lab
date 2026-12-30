/* Shared visual adhesion: follows sampled foot motion; never changes the ped or its health. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FiveMBloodPeel=api;})(globalThis,function(){
 'use strict';
 const MAX_PIECES=24,MAX_RIBBONS=6;
 class Peel{
  constructor(core){this.core=core;this.clear();}
  clear(){this.feet={L:null,R:null};this.pieces=[];this.serial=0;}
  resetFeet(){this.feet={L:null,R:null};}
  plant(print,foot,now){
   if(!print||!['L','R'].includes(print.side)||!foot?.every(Number.isFinite))return;
   const m=this.core.math;
   this.feet[print.side]={id:print.id,origin:m.add(print.pos,m.mul(print.forward,.045)),normal:print.normal.slice(),forward:print.forward.slice(),foot:foot.slice(),top:null,born:now,active:false};
  }
  sample(side,foot,now){
   const f=this.feet[side];if(!f||!foot?.every(Number.isFinite))return;
   const m=this.core.math,delta=m.sub(foot,f.foot);let height=m.dot(delta,f.normal);
   if(height<-.005&&!f.active){f.foot=m.add(f.foot,m.mul(f.normal,height));height=0;}
   f.top=m.add(f.origin,m.sub(foot,f.foot));
   if(height>.016&&now-f.born>.035)f.active=true;
   const distance=m.length(m.sub(f.top,f.origin));
   if(distance>.38||height>.20||now-f.born>1.3||f.active&&height<.004&&now-f.born>.16){
    if(f.active&&distance<.75)this.release(f,now);
    this.feet[side]=null;
   }
  }
  release(f,now){
   const m=this.core.math,right=m.unit(m.cross(f.forward,f.normal));
   for(let i=0;i<4;i++){
    const along=(i-1.5)*.012,seed=Math.sin(f.id*6.71+i*11.83);
    this.pieces.push({id:++this.serial,born:now,origin:m.add(f.top,m.mul(right,along)),plane:f.origin,normal:f.normal,forward:f.forward,velocity:m.add(m.mul(f.forward,.04+.025*i),m.add(m.mul(right,seed*.07),[0,0,.03+i*.015])),angle:seed*2.5,size:.016+i*.003});
   }
   if(this.pieces.length>MAX_PIECES)this.pieces.splice(0,this.pieces.length-MAX_PIECES);
  }
  frame(now,eye){
   const m=this.core.math,uv=this.core.BILLBOARD_UV,quads=[];
   for(const side of ['L','R']){
    const f=this.feet[side];if(!f)continue;
    if(now-f.born>1.3){this.feet[side]=null;continue;}
    if(!f.active||!f.top)continue;
    const span=m.sub(f.top,f.origin),distance=m.length(span);if(distance<.018)continue;
    const middle=m.mul(m.add(f.top,f.origin),.5),view=m.unit(m.sub(eye,middle));
    let across=m.unit(m.cross(span,view));if(m.length(across)<.5)across=m.unit(m.cross(f.forward,f.normal));
    const right=m.unit(m.cross(f.forward,f.normal));
    for(let i=0;i<3;i++){
     const shift=m.mul(right,(i-1)*.025),bottom=m.add(f.origin,shift),top=m.add(f.top,m.mul(shift,.55));
     const baseWidth=.021-i*.002,tipWidth=Math.max(.004,baseWidth*(1-distance/.48));
     quads.push({texture:'rp-blood-film',quad:[m.sub(bottom,m.mul(across,baseWidth/2)),m.add(bottom,m.mul(across,baseWidth/2)),m.add(top,m.mul(across,tipWidth/2)),m.sub(top,m.mul(across,tipWidth/2))],uv,alpha:.83,tint:[1,1,1]});
    }
   }
   this.pieces=this.pieces.filter(p=>now-p.born<6);
   for(const p of this.pieces){
    const age=Math.max(0,now-p.born),travel=Math.min(age,.6);
    let center=m.add(p.origin,m.add(m.mul(p.velocity,travel),[0,0,-1.7*travel*travel]));
    const clearance=this.core.CONFIG.offset+.004,height=m.dot(m.sub(center,p.plane),p.normal),landed=height<=clearance;
    let quad;
    if(landed){
     center=m.add(center,m.mul(p.normal,clearance-height));
     const right=m.unit(m.cross(p.forward,p.normal)),c=Math.cos(p.angle),s=Math.sin(p.angle);
     const a=m.mul(m.add(m.mul(right,c),m.mul(p.forward,s)),p.size/2),b=m.mul(m.add(m.mul(p.forward,c),m.mul(right,-s)),p.size*.85);
     quad=[m.sub(m.sub(center,a),b),m.sub(m.add(center,a),b),m.add(m.add(center,a),b),m.add(m.sub(center,a),b)];
    }else quad=this.core.billboard({center,width:p.size,height:p.size*1.7,rotation:p.angle+age*3},eye);
    quads.push({texture:'rp-blood-fragment',quad,uv,alpha:.9*(1-m.smooth(3.8,6,age)),tint:[1,1,1]});
   }
   return quads;
  }
 }
 return Object.freeze({Peel,MAX_PIECES,MAX_RIBBONS});
});
