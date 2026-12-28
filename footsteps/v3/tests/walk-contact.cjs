'use strict';
const assert=require('node:assert/strict'),core=require('../trail-core');
function gait({speed,period,lift,sole,dt,seconds,noise=0,adaptive=true}){
 const t=new core.Trail({adaptiveWalk:adaptive,width:core.CONFIG.width*.9,length:core.CONFIG.length*.9});
 let contacts={L:0,R:0};
 for(let now=0;now<seconds;now+=dt){
  for(const [side,off,x] of [['L',0,-.135],['R',.5,.135]]){
   const phase=now/period+off,cycle=Math.floor(phase),u=phase-cycle,base=(cycle-off)*period*speed;
   const k=Math.max(0,(u-.60)/.40),s=k*k*(3-2*k);
   const y=base+period*speed*s;
   const h=sole+lift*Math.sin(Math.PI*k)+noise*Math.sin(now*67+off);
   if(t.observe(side,{hit:true,pos:[x,y,0],toe:[x,y+.10,h],normal:[0,0,1],forward:[0,1,0],height:h,moving:true,speed},now))contacts[side]++;
  }
  assert(t.prints.length<=10);
 }
 return {contacts,expected:seconds/period,trail:t};
}
for(const opt of [
 {speed:.70,period:1.10,lift:.065,sole:.065,dt:1/30,seconds:22,noise:.004},
 {speed:1.15,period:.98,lift:.085,sole:.12,dt:1/45,seconds:19.6,noise:.005},
 {speed:1.75,period:.78,lift:.11,sole:.11,dt:1/60,seconds:15.6,noise:.003},
 {speed:3.1,period:.65,lift:.25,sole:.035,dt:1/60,seconds:13,noise:.003},
]){
 const r=gait(opt);
 console.log('speed',opt.speed,'expected ~',r.expected,'per foot, actual',r.contacts);
 for(const count of Object.values(r.contacts))assert(Math.abs(count-r.expected)<=1,'missed or duplicate contact');
}
const old=gait({speed:1.15,period:.98,lift:.085,sole:.12,dt:1/45,seconds:19.6,adaptive:false});
assert(old.contacts.L<5&&old.contacts.R<5,'old thresholds miss low-clearance steps');
console.log('PASS: low clearance walking, high sole offsets, noise, 30–60 Hz samples, unchanged running hysteresis.');
