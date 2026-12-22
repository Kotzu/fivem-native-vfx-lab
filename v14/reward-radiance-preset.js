// Reward Ascension V3 — Radiant Coronation. Smooth large-format native authored sprites.
(function(){
 const base={phase:1,kind:2,count:1,life:.65,delay:0,window:0,radius:0,height:0,z:0,speed:0,motion:0,size0:.05,peak:.28,size1:.015,aspect:1,spin:0,lift:0,variance:0,damping:1.5,attack:.10,color:'#fff5cc',color2:'#e8a43d',alpha:.95,alpha2:.22,shape:2,shell:0,angleSpread:0,peakAt:.27,enabled:true};
 const layer=(label,params)=>({...base,label,...params});
 const preset={format:'fivem-vfx-project-v3',name:'fivemro_reward_ascension_v3',duration:1.2,playback:'reward',sequenceDelay:.56,blink:{enabled:false,distance:3.5,delay:.24},nativeLight:true,layers:[
  // One uninterrupted elliptical ring expands from ground level; aura rises around the ped.
  layer('Sigiliu de lumină · inel de bază',{sprite:'ring',z:.14,life:.68,size0:.58,peak:1.36,size1:1.62,aspect:2.48,alpha:1,alpha2:.41,color:'#fffce0',color2:'#ffbd40',attack:.065,peakAt:.43}),
  layer('Halou moale la nivelul solului',{sprite:'halo',z:.16,life:.55,size0:.55,peak:1.66,size1:1.36,aspect:2.60,alpha:.72,alpha2:.12,color:'#fff4c2',color2:'#e8a23c',attack:.10,peakAt:.25}),
  layer('Ax de lumină · nucleu alb-auriu',{sprite:'column',z:1.19,delay:.025,life:.96,size0:.58,peak:2.66,size1:2.35,aspect:.38,alpha:.65,alpha2:.37,color:'#ffffe6',color2:'#ffd489',attack:.14,peakAt:.25}),
  layer('Coloane luminoase periferice',{sprite:'column',count:6,z:.96,radius:1.46,height:.56,shell:.95,delay:.035,window:.12,life:.94,speed:.12,lift:1.6,size0:.50,peak:2.18,size1:1.74,aspect:.27,alpha:.79,alpha2:.30,color:'#fff5b4',color2:'#ffc254',variance:.11,attack:.12,peakAt:.33}),
  layer('Văluri late de energie ascendentă',{sprite:'ribbon',count:5,z:.80,radius:1.66,height:.38,shell:.94,delay:.09,window:.18,life:.99,speed:.19,lift:2.7,size0:.52,peak:1.91,size1:1.10,aspect:.52,angleSpread:7,spin:12,variance:.16,alpha:.72,alpha2:.29,color:'#ffe6a0',color2:'#ffb53b',attack:.15,peakAt:.32}),
  layer('Flacăra de aur difuză · volum',{sprite:'halo',count:5,z:.98,radius:.92,height:.99,shell:.72,delay:.06,window:.14,life:.92,speed:.13,lift:1.5,size0:.44,peak:1.40,size1:.87,aspect:.95,alpha:.27,alpha2:.10,color:'#ffdb78',color2:'#ed9a2c',variance:.18,attack:.14,peakAt:.25}),
  layer('Raze sculptate · urcare',{sprite:'column',count:5,z:.54,radius:1.17,height:.38,shell:.92,delay:.13,window:.21,life:.82,speed:.05,lift:3.7,size0:.20,peak:1.32,size1:.45,aspect:.28,angleSpread:5,spin:4,variance:.17,alpha:.84,alpha2:.31,color:'#fffce6',color2:'#ffc34d',attack:.12}),
  // Coronation: a clean rising halo and arc; no spark shower or random fireworks.
  layer('Coroană de lumină · arc superior',{sprite:'crown',phase:2,z:2.18,life:.86,size0:.65,peak:1.71,size1:2.03,aspect:1.79,alpha:.97,alpha2:.30,color:'#fff9d6',color2:'#ffc261',attack:.09,peakAt:.34}),
  layer('Flash de confirmare · lumină moale',{sprite:'halo',phase:2,z:1.88,life:.47,size0:.50,peak:2.20,size1:1.22,aspect:1.04,alpha:.77,alpha2:.10,color:'#fffef2',color2:'#ffc153',attack:.06,peakAt:.18}),
  layer('Inel superior · expansiune lină',{sprite:'ring',phase:2,z:1.49,delay:.055,life:1.05,size0:.72,peak:1.51,size1:1.77,aspect:1.72,lift:1.35,alpha:.92,alpha2:.29,color:'#ffecac',color2:'#e9a43c',attack:.11,peakAt:.42}),
  layer('Valuri finale · aur lichid',{sprite:'ribbon',phase:2,count:4,z:1.31,radius:1.38,height:.78,shell:.95,delay:.04,window:.12,life:.91,speed:.15,lift:2.4,size0:.57,peak:1.82,size1:.80,aspect:.50,angleSpread:6,spin:9,variance:.12,alpha:.68,alpha2:.16,color:'#fff3c1',color2:'#e8a94b',attack:.15}),
  layer('Dizolvare · halou continuu',{sprite:'halo',phase:2,count:3,z:1.43,radius:.46,height:.78,delay:.19,window:.15,life:.94,lift:.82,size0:.42,peak:1.44,size1:.83,aspect:.92,alpha:.30,alpha2:.05,color:'#ffe7a0',color2:'#e6ab55',variance:.12,attack:.15}),
  layer('Reflexe de coroană · fine',{sprite:'glint',phase:2,count:5,z:2.15,radius:1.22,height:.30,shell:.92,delay:.14,window:.18,life:.70,speed:.18,lift:.7,size0:.12,peak:.40,size1:.08,aspect:1.0,angleSpread:8,spin:3,variance:.12,alpha:.90,alpha2:.16,color:'#ffffee',color2:'#ffcf76',attack:.12,peakAt:.30})
 ]};
 if(typeof window!=='undefined')window.REWARD_RADIANCE_PRESET=preset;else module.exports=preset;
})();
