/* Shared browser/FiveM surface marks. No game state, damage or terrain changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FiveMFootStyles=api;})(globalThis,function(){
 'use strict';
 const TYPES=Object.freeze({
  ember:Object.freeze({label:'Ember',life:7.2,fadeTail:2.4,description:'Urme carbonizate, jar, fum cald și scântei.'}),
  blood:Object.freeze({label:'Blood',life:28,fadeTail:10,description:'Amprente complete, peliculă care se întinde la ridicarea piciorului și mici fragmente care rămân pe sol.'}),
  mud:Object.freeze({label:'Mud',life:24,fadeTail:8,description:'Noroi depus pe sol, cu profil de talpă, margini fragmentate și granule.'}),
  wet:Object.freeze({label:'Wet',life:10,fadeTail:5,description:'Amprente umede translucide, închise la culoare, care se estompează prin uscare.'}),
  poison:Object.freeze({label:'Poison / GreenSlime',life:14,fadeTail:6,description:'Slime verde, transfer vâscos și mici bule care se ridică și dispar.'}),
  smoke:Object.freeze({label:'Smoke',life:12,fadeTail:5,description:'Talpă înnegrită, cenușă fină și fum întunecat care se ridică din fiecare urmă.'}),
  gold:Object.freeze({label:'Gold',life:10,fadeTail:4,description:'Amprentă aurie cu sclipiri și fulgi fini care urcă lent în spirală și se sting.'}),
  kinetic:Object.freeze({label:'Kinetic Resonance',life:9.5,fadeTail:4,description:'Micro-aură auriu-cyan pe umeri și brațe, jar fin, ceață energetică la glezne și urme anatomice. Contur aproximat pe oase, fără modificarea hainelor.'})
 });
 const PROFILES=Object.freeze(['neutral','sport','combat','work','formal','barefoot']);
 const valid=kind=>Object.prototype.hasOwnProperty.call(TYPES,kind);
 const extra=Object.freeze({blood:['rp-blood-film','rp-blood-fragment'],poison:['rp-slime-bubble'],smoke:['rp-smoke'],gold:['rp-gold-flake'],kinetic:['kr-mist','kr-filament','kr-spark','kr-contact']});
 const names=kind=>valid(kind)&&kind!=='ember'?[...PROFILES.flatMap(p=>[0,1].map(v=>kind+'-'+p+'-'+v)),...(extra[kind]||[])]:[];
 function options(kind){const d=TYPES[kind]||TYPES.ember;return {life:d.life,fadeTail:d.fadeTail};}
 function frame(kind,p,core,variant='v3'){
  if(!valid(kind))return {ground:[],airborne:[]};
  const uv=core.uv(p.side),ground=[],airborne=[];
  function layer(texture,alpha,tint,lift=0){if(alpha>.003)ground.push({texture,alpha,tint,uv,quad:lift?p.quad.map(q=>core.math.add(q,core.math.mul(p.normal,lift))):p.quad});}
  if(kind==='ember'){
   const def=variant==='v1'?{scorch:'scorch',heat:'heat'}:variant==='v3'?(core.PROFILES[p.profile]||core.PROFILES.sport):{scorch:'ember-scorch-v2',heat:'ember-heat-v2'};
   layer(def.scorch,p.scorch,[1,1,1]);layer(def.heat,p.heat,p.tint,.002);
   if(variant!=='v1')for(const e of core.emissions(p))airborne.push({...e,texture:e.kind==='smoke'?'ember-smoke-v2':'ember-spark-v2'});
  }else{
   const profile=PROFILES.includes(p.profile)?p.profile:'neutral',variation=Math.floor((p.id-1)/2)%2;
   let opacity=Math.min(1,p.scorch/.88),tint=[1,1,1];
   if(kind==='blood'){const dry=core.math.smooth(1,18,p.age);tint=[1-.36*dry,1-.28*dry,1-.25*dry];}
   if(kind==='wet')opacity*=1-.32*core.math.smooth(0,7,p.age);
   if(kind==='kinetic'){
    const m=core.math,center=m.mul(p.quad.reduce((a,b)=>m.add(a,b),[0,0,0]),.25);
    const halo=p.quad.map(q=>m.add(center,m.mul(m.sub(q,center),1.2)));
    ground.push({texture:'kr-contact',alpha:.20*opacity,tint:p.id%2?[1,.77,.38]:[.38,.92,1],uv,quad:halo});
    opacity*=.92;
   }
   layer(kind+'-'+profile+'-'+variation,opacity,tint,kind==='kinetic'?.002:0);
   if(kind==='kinetic'){
    const m=core.math;
    for(let i=0;i<4;i++){
     const u=(p.age-i*.10)/1.1;if(u<0||u>=1)continue;
     const right=m.unit(m.cross(p.forward,p.normal)),center=m.add(m.add(p.pos,m.mul(right,(i%2?.055:-.055)*u)),[0,0,.025+u*(i<2?.21:.12)]),size=i<2?.10+.11*u:.012;
     const alpha=m.smooth(0,.1,u)*(1-m.smooth(.3,1,u))*opacity*(i<2?.13:.65);
     if(alpha>.003)airborne.push({texture:i<2?'kr-mist':'kr-spark',kind:i<2?'smoke':'spark',center,width:size,height:size*(i<2?1.5:1.6),rotation:Math.sin(u*3+i)*.15,alpha,tint:i%2?[1,.75,.32]:[.35,.92,1]});
    }
   }
   if(kind==='smoke')for(const e of core.emissions({...p,age:p.age*.6}))if(e.kind==='smoke')airborne.push({...e,texture:'rp-smoke',tint:[.06,.065,.07],alpha:Math.min(.95,e.alpha*1.3),width:e.width*1.3,height:e.height*1.2});
   if(kind==='poison'||kind==='gold'){
    const count=kind==='gold'?6:3,rank=Math.min(1,p.scorch/.88),m=core.math,right=m.unit(m.cross(p.forward,p.normal));
    for(let i=0;i<count;i++){
     const seed=(Math.sin(p.id*91.937+i*37.137)*43758.5453)%1+1;
     const t=(p.age-i*.16)/(kind==='gold'?2.9:2.2);if(t<0||t>=1)continue;
     const q=m.smooth(0,1,t),angle=seed*6.28+t*(kind==='gold'?3.6:.8),radius=.025+.075*q;
     const center=m.add(m.add(m.add(p.pos,m.mul(right,Math.cos(angle)*radius)),m.mul(p.forward,Math.sin(angle)*radius+(i%2?.055:-.055))),[0,0,.06+q*(kind==='gold'?.62:.35)]);
     const alpha=m.smooth(0,.1,t)*(1-m.smooth(.5,1,t))*rank*(kind==='gold'?.48+.52*Math.pow(Math.sin(t*18+seed),2):.7);
     const size=kind==='gold'?.027+.012*Math.sin(seed*5):.035+.035*q;
     if(alpha>.003)airborne.push({kind:'spark',slot:i,center,width:size,height:size*(kind==='gold'?1.5:1),rotation:angle,alpha,tint:[1,1,1],texture:kind==='gold'?'rp-gold-flake':'rp-slime-bubble'});
    }
   }
  }
  return {ground,airborne};
 }
 return Object.freeze({TYPES,PROFILES,valid,names,options,frame});
});
