// Reward Ascension V4 - Cashflow. Continuous movement, grounded in GTA-style reward colours.
(function(){
 const base={phase:1,kind:2,count:1,life:.8,delay:0,window:0,radius:0,height:0,z:0,speed:0,motion:0,size0:.05,peak:.28,size1:.015,aspect:1,spin:0,lift:0,variance:0,damping:.55,attack:.16,color:'#f9ffdc',color2:'#85c85d',alpha:.84,alpha2:.08,shape:2,shell:0,angleSpread:0,peakAt:.37,enabled:true};
 const layer=(label,params)=>({...base,label,...params});
 const preset={format:'fivem-vfx-project-v3',name:'fivemro_reward_ascension_v4',duration:1.04,playback:'reward',sequenceDelay:.30,blink:{enabled:false,distance:3.5,delay:.24},nativeLight:true,layers:[
  layer('Reflex la sol · impuls difuz',{sprite:'halo',z:.12,life:.53,size0:.46,peak:1.19,size1:1.4,aspect:2.30,alpha:.79,alpha2:.04,color:'#fff5cc',color2:'#9cc965',attack:.12,peakAt:.28}),
  layer('Undă la sol · margine moale',{sprite:'surge',z:.16,life:.84,size0:.48,peak:1.17,size1:1.45,aspect:2.26,alpha:.95,alpha2:.06,color:'#f6ffda',color2:'#76b755',attack:.15,peakAt:.31}),
  layer('Lumină ambientală · corp',{sprite:'wash',z:1.05,delay:.04,life:.85,size0:.70,peak:2.42,size1:2.22,aspect:.74,alpha:.55,alpha2:.05,color:'#fff0af',color2:'#94d379',attack:.26,peakAt:.40}),
  layer('Foi de lumină · înălțare',{sprite:'silk',count:5,z:.58,radius:.9,height:.1,shell:.88,delay:.08,window:.105,life:1.05,lift:4.7,size0:.55,peak:1.62,size1:1.02,aspect:.64,angleSpread:9,spin:4,variance:.08,alpha:.84,alpha2:.14,color:'#f9ffd9',color2:'#78c95d',attack:.24,peakAt:.42}),
  layer('Val principal · urcare continuă',{sprite:'surge',z:.35,delay:.035,life:1.22,lift:5.5,size0:.54,peak:1.11,size1:1.43,aspect:1.86,alpha:.98,alpha2:.18,color:'#fcffdf',color2:'#8bd86c',attack:.16,peakAt:.48}),
  layer('Traseu de lumină · corp',{sprite:'wash',z:.63,delay:.12,life:.95,lift:2.75,size0:.46,peak:1.75,size1:1.65,aspect:.95,alpha:.45,alpha2:.03,color:'#d8f6ac',color2:'#72b649',attack:.25,peakAt:.44}),
  layer('Ecou retras · undă',{phase:2,sprite:'surge',z:.38,delay:.035,life:1.11,lift:4.7,size0:.48,peak:1.07,size1:1.36,aspect:1.86,alpha:.75,alpha2:.12,color:'#e9ffce',color2:'#6bb34d',attack:.23,peakAt:.44}),
  layer('Reflexe verticale · mișcare de lumină',{phase:2,sprite:'silk',count:5,z:.78,radius:.83,height:.18,shell:.86,delay:.025,window:.11,life:1.02,lift:4.5,size0:.51,peak:1.5,size1:.75,aspect:.62,angleSpread:8,spin:4,variance:.09,alpha:.75,alpha2:.125,color:'#fff9cf',color2:'#94d16a',attack:.29,peakAt:.44}),
  layer('Strălucire scurtă de confirmare',{phase:2,sprite:'halo',z:1.46,delay:.16,life:.87,lift:1.7,size0:.56,peak:1.29,size1:1.34,aspect:.91,alpha:.58,alpha2:.06,color:'#fffce5',color2:'#a4d47b',attack:.30,peakAt:.40}),
  layer('Disipare · lumină ambientală',{phase:2,sprite:'wash',z:1.31,delay:.17,life:.89,lift:1.25,size0:.84,peak:1.85,size1:2.1,aspect:.87,alpha:.26,alpha2:0,color:'#d1eeb0',color2:'#91b462',attack:.27,peakAt:.48})
 ]};
 if(typeof window!=='undefined')window.REWARD_FLOW_PRESET=preset;else module.exports=preset;
})();
