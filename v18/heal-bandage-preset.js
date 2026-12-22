// Bandage self-heal: a restrained chest/waist pulse and legible floating medical crosses.
(function(){
 const base={phase:1,kind:2,count:1,life:.8,delay:0,window:0,radius:0,height:0,z:0,speed:0,motion:0,size0:.05,peak:.28,size1:.015,aspect:1,spin:0,lift:0,variance:0,damping:.7,attack:.16,color:'#cffff0',color2:'#2ac97d',alpha:.84,alpha2:.08,shape:2,shell:0,angleSpread:0,peakAt:.37,enabled:true};
 const layer=(label,params)=>({...base,label,...params});
 const preset={format:'fivem-vfx-project-v3',name:'fivemro_heal_bandage_v1',duration:1.04,playback:'heal',healKind:'bandage',sequenceDelay:.36,blink:{enabled:false,distance:3.5,delay:.24},nativeLight:true,layers:[
  layer('Reflex verde · zona bandajului',{sprite:'wash',z:1.01,life:.79,size0:.53,peak:1.63,size1:1.40,aspect:.87,alpha:.60,alpha2:.09,color:'#b7ffd4',color2:'#2dba70',attack:.17,peakAt:.32}),
  layer('Undă scurtă de vindecare',{sprite:'surge',z:.89,delay:.05,life:.87,lift:1.6,size0:.38,peak:.68,size1:.94,aspect:1.70,alpha:.73,alpha2:.14,color:'#cbffda',color2:'#30d67e',attack:.19,peakAt:.33}),
  layer('Văluri discrete · trunchi',{sprite:'silk',count:3,z:.75,radius:.73,height:.3,shell:.83,delay:.10,window:.16,life:.82,lift:1.0,size0:.20,peak:.92,size1:.52,aspect:.48,variance:.10,alpha:.37,alpha2:.06,color:'#b6ffcc',color2:'#3fc97d',attack:.25}),
  layer('Cruci medicale · ascensiune',{sprite:'medplus',count:5,z:.76,radius:1.38,height:.30,shell:.92,delay:.10,window:.26,life:1.02,speed:.07,lift:1.75,size0:.10,peak:.34,size1:.16,aspect:1,variance:.10,alpha:.98,alpha2:.37,color:'#d8ffe1',color2:'#3fef86',attack:.15,peakAt:.28}),
  layer('Vindecare · ecou verde',{phase:2,sprite:'wash',z:1.12,life:.79,lift:.82,size0:.62,peak:1.50,size1:1.30,aspect:.91,alpha:.37,alpha2:.03,color:'#9cfbb7',color2:'#31bd68',attack:.25}),
  layer('Cruci medicale · confirmare',{phase:2,sprite:'medplus',count:3,z:1.14,radius:1.27,height:.22,shell:.94,delay:.06,window:.15,life:.90,speed:.07,lift:1.8,size0:.13,peak:.30,size1:.11,aspect:1,variance:.08,alpha:.88,alpha2:.26,color:'#e1ffe8',color2:'#38dc7a',attack:.18,peakAt:.31})
 ]};
 if(typeof window!=='undefined')window.HEAL_BANDAGE_PRESET=preset;else module.exports=preset;
})();
