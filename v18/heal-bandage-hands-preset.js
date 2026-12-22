// One compact palm-space emitter graph, instantiated twice (left and right hand).
(function(){
 const base={phase:1,kind:2,count:1,life:.88,delay:0,window:0,radius:0,height:0,z:0,speed:0,motion:0,size0:.05,peak:.28,size1:.015,aspect:1,spin:0,lift:0,variance:0,damping:.7,attack:.16,color:'#a0ffc1',color2:'#2ac97d',alpha:.84,alpha2:.08,shape:2,shell:0,angleSpread:0,peakAt:.37,enabled:true};
 const layer=(label,params)=>({...base,label,...params});
 const preset={format:'fivem-vfx-project-v3',name:'fivemro_heal_bandage_hands_v2',duration:1.04,playback:'heal',healKind:'bandagehands',sequenceDelay:.36,blink:{enabled:false,distance:3.5,delay:.24},nativeLight:true,layers:[
  layer('Palmă · halou verde smarald',{sprite:'wash',life:1.06,size0:.18,peak:.42,size1:.29,aspect:.82,alpha:.96,alpha2:.04,color:'#48ff7b',color2:'#0bc940',attack:.12,peakAt:.23}),
  layer('Palmă · miez luminos',{sprite:'wash',life:.86,size0:.08,peak:.24,size1:.10,aspect:.67,alpha:.97,alpha2:.04,color:'#d2ffce',color2:'#2afd65',attack:.10,peakAt:.25}),
  layer('Degete · reflex moale',{sprite:'silk',count:3,radius:.12,height:.10,shell:.6,delay:.04,window:.1,life:.83,size0:.09,peak:.21,size1:.12,aspect:.65,variance:.08,alpha:.59,alpha2:.05,color:'#5bff8e',color2:'#18d35d',attack:.16}),
  layer('Mini cruci · în jurul palmei',{sprite:'medplus',count:3,radius:.24,height:.15,shell:.90,delay:.13,window:.18,life:.78,speed:.018,lift:.30,size0:.032,peak:.084,size1:.046,variance:.10,alpha:.99,alpha2:.10,color:'#bbffd1',color2:'#43f476',attack:.13,peakAt:.27}),
  layer('Confirmare · impuls al palmei',{phase:2,sprite:'wash',life:.73,size0:.15,peak:.35,size1:.15,aspect:.80,alpha:.86,alpha2:.015,color:'#71ff8f',color2:'#19d852',attack:.18,peakAt:.28}),
  layer('Confirmare · micro plus',{phase:2,sprite:'medplus',count:2,radius:.24,height:.15,shell:.85,delay:.02,window:.1,life:.66,lift:.35,size0:.035,peak:.092,size1:.04,variance:.08,alpha:.97,alpha2:.05,color:'#d9ffe1',color2:'#35e96c',attack:.14,peakAt:.28})
 ]};
 if(typeof window!=='undefined')window.HEAL_BANDAGE_HANDS_PRESET=preset;else module.exports=preset;
})();
