// Original one-shot reward celebration, independent from the teleport collection.
// Each rule contains a staged native burst; both play around a stationary character.
(function(){
 const base={phase:1,kind:4,count:1,life:.55,delay:0,window:0,radius:0,height:0,z:0,speed:0,motion:0,size0:.05,peak:.28,size1:.015,aspect:1,spin:0,lift:0,variance:.22,damping:1.5,attack:.08,color:'#fff5cc',color2:'#e8a43d',alpha:.95,alpha2:.22,shape:2,shell:0,angleSpread:0,peakAt:.27,enabled:true};
 const layer=(label,params)=>({...base,label,...params});
 const preset={format:'fivem-vfx-project-v3',name:'fivemro_reward_ascension_v1',duration:1.05,playback:'reward',sequenceDelay:.46,blink:{enabled:false,distance:3.5,delay:.24},nativeLight:false,layers:[
  layer('Impuls auriu la picioare',{kind:2,count:2,z:.12,life:.31,size0:.15,peak:1.32,size1:.12,aspect:3,alpha:1,alpha2:.08,variance:.05,peakAt:.20,color:'#fffbed',color2:'#ffd276'}),
  layer('Undă de lumină radială',{kind:4,count:48,z:.13,radius:.33,height:.07,window:.06,life:.4,speed:2.9,motion:2,size0:.09,peak:.21,size1:.012,aspect:2.5,angleSpread:180,spin:40,lift:.30,alpha:.92,alpha2:.10,color:'#ffe0a2',color2:'#c48c32',damping:2.6}),
  layer('Coloană alb-aurie · nucleu',{kind:2,count:2,z:1.04,radius:.12,height:.1,delay:.045,life:.56,size0:.26,peak:2.92,size1:.24,aspect:.31,alpha:.87,alpha2:.09,color:'#fffdeb',color2:'#ffc057',variance:.11,peakAt:.20}),
  layer('Curente luminoase ascendente',{kind:4,count:22,z:.44,radius:1.06,height:.5,shell:.68,delay:.045,window:.26,life:.61,speed:.28,lift:6.7,size0:.25,peak:.76,size1:.055,aspect:.25,spin:6,angleSpread:6,variance:.30,damping:.55,alpha:1,alpha2:.18,color:'#fff1c0',color2:'#eea23a'}),
  layer('Scântei fine · vertical',{kind:4,count:68,z:.29,radius:1.16,height:.43,shell:.64,delay:.08,window:.26,life:.68,speed:.35,lift:6.4,size0:.095,peak:.255,size1:.025,aspect:.30,angleSpread:12,spin:14,variance:.45,damping:.35,alpha:1,alpha2:.28,color:'#fff6cd',color2:'#ffd36c'}),
  layer('Pulbere aurie · contour',{kind:4,count:50,z:.94,radius:1.6,height:1.65,shell:.82,delay:.075,window:.32,life:.65,speed:.24,lift:2.5,size0:.043,peak:.17,size1:.018,aspect:.90,angleSpread:180,spin:68,variance:.40,damping:.7,alpha:1,alpha2:.26,color:'#fff3cd',color2:'#d79934'}),
  layer('Voal cald și transparent',{kind:2,count:7,z:.73,radius:.74,height:1.08,shell:.55,delay:.09,window:.18,life:.58,speed:.20,lift:3.5,size0:.25,peak:.73,size1:.12,aspect:.87,variance:.32,alpha:.24,alpha2:.06,color:'#ffcb63',color2:'#c57e28'}),
  layer('Coroană de scântei la sol',{kind:4,count:54,z:.16,radius:1.76,height:.035,shell:.96,window:.045,life:.29,speed:.28,lift:1.8,size0:.1,peak:.22,size1:.02,aspect:1.55,angleSpread:180,spin:14,variance:.26,alpha:1,alpha2:.16,color:'#fff2bd',color2:'#e5a84d',damping:1.9}),
  layer('Constelație de confirmare',{kind:4,phase:2,count:27,z:1.70,radius:1.14,height:.35,shell:.85,window:.08,life:.47,speed:1.7,motion:2,lift:1.5,size0:.095,peak:.23,size1:.018,aspect:.62,spin:62,angleSpread:180,variance:.42,damping:2.7,color:'#fffdf0',color2:'#ffc857',alpha:1,alpha2:.14}),
  layer('Scântei albe · vârf',{kind:4,phase:2,count:19,z:1.93,radius:.52,height:.35,delay:.015,window:.14,life:.61,speed:.56,motion:2,lift:.48,size0:.06,peak:.142,size1:.015,aspect:1,spin:20,angleSpread:180,variance:.43,color:'#fffde5',color2:'#ffca69'}),
  layer('Pulbere aurie reziduală',{kind:4,phase:2,count:43,z:1.15,radius:1.35,height:1.45,shell:.88,delay:.08,window:.32,life:.73,speed:.31,lift:1.4,size0:.07,peak:.105,size1:.015,aspect:.85,angleSpread:180,spin:22,variance:.35,alpha:.83,alpha2:.12,color:'#ffe3a0',color2:'#ba772b'}),
  layer('Halou discret de încheiere',{kind:2,phase:2,count:2,z:1.55,radius:.24,height:.20,delay:.015,life:.52,speed:.15,lift:.8,size0:.23,peak:.92,size1:.16,aspect:1.5,variance:.13,alpha:.49,alpha2:.05,color:'#fff2d4',color2:'#c8923e'}),
  layer('Ultimele raze ascendente',{kind:4,phase:2,count:14,z:1.32,radius:1.04,height:.9,shell:.7,delay:.03,window:.2,life:.55,speed:.2,lift:3.1,size0:.15,peak:.58,size1:.02,aspect:.26,angleSpread:9,spin:12,variance:.25,alpha:.7,alpha2:.06,color:'#ffdd90',color2:'#cc882c'})
 ]};
 if(typeof window!=='undefined')window.REWARD_PRESET=preset;else module.exports=preset;
})();
