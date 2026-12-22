// Medkit self-heal: wider full-body mint pulse, smoothly ascending plus signs, distinct confirmation.
(function(){
 const base={phase:1,kind:2,count:1,life:.8,delay:0,window:0,radius:0,height:0,z:0,speed:0,motion:0,size0:.05,peak:.28,size1:.015,aspect:1,spin:0,lift:0,variance:0,damping:.7,attack:.16,color:'#cffff0',color2:'#2ac97d',alpha:.84,alpha2:.08,shape:2,shell:0,angleSpread:0,peakAt:.37,enabled:true};
 const layer=(label,params)=>({...base,label,...params});
 const preset={format:'fivem-vfx-project-v3',name:'fivemro_heal_medkit_v1',duration:1.20,playback:'heal',healKind:'medkit',sequenceDelay:.48,blink:{enabled:false,distance:3.5,delay:.24},nativeLight:true,layers:[
  layer('Impuls medical · la sol',{sprite:'halo',z:.12,life:.70,size0:.48,peak:1.40,size1:1.50,aspect:2.20,alpha:.80,alpha2:.10,color:'#d9ffe4',color2:'#18be71',attack:.10,peakAt:.30}),
  layer('Val verde · expansiune',{sprite:'surge',z:.15,life:.98,size0:.51,peak:1.34,size1:1.68,aspect:2.38,alpha:.94,alpha2:.08,color:'#d4ffde',color2:'#24d178',attack:.15,peakAt:.30}),
  layer('Aură verde · corp complet',{sprite:'wash',z:.97,delay:.06,life:1.06,size0:.78,peak:2.38,size1:2.06,aspect:.81,alpha:.66,alpha2:.11,color:'#acffd0',color2:'#13af60',attack:.19,peakAt:.34}),
  layer('Foi verzi · curgere ascendentă',{sprite:'silk',count:5,z:.57,radius:1.07,height:.18,shell:.94,delay:.09,window:.18,life:1.09,lift:3.4,size0:.39,peak:1.68,size1:.89,aspect:.55,angleSpread:5,spin:3,variance:.13,alpha:.60,alpha2:.09,color:'#c8ffdb',color2:'#20c974',attack:.21,peakAt:.39}),
  layer('Val medical · urcare',{sprite:'surge',z:.32,delay:.08,life:1.23,lift:4.7,size0:.62,peak:1.07,size1:1.4,aspect:1.84,alpha:.88,alpha2:.12,color:'#dfffeb',color2:'#34d783',attack:.18,peakAt:.43}),
  layer('Cruci medicale · val principal',{sprite:'medplus',count:8,z:.48,radius:1.83,height:.58,shell:.93,delay:.12,window:.34,life:1.22,lift:2.45,speed:.10,size0:.11,peak:.39,size1:.18,variance:.13,alpha:1,alpha2:.36,color:'#e4ffeb',color2:'#2cf180',attack:.16,peakAt:.30}),
  layer('Ecou de vindecare · reflex',{phase:2,sprite:'wash',z:1.12,life:1.02,lift:1.15,size0:.9,peak:2.12,size1:1.80,aspect:.85,alpha:.42,alpha2:.05,color:'#91ffb4',color2:'#20c36d',attack:.22}),
  layer('Cruci medicale · al doilea val',{phase:2,sprite:'medplus',count:6,z:.87,radius:1.57,height:.45,shell:.94,delay:.025,window:.28,life:1.10,lift:2.2,speed:.10,size0:.12,peak:.36,size1:.12,aspect:1,variance:.12,alpha:.91,alpha2:.34,color:'#d8ffe7',color2:'#26e47b',attack:.16,peakAt:.29}),
  layer('Cruce principală · confirmare',{phase:2,sprite:'medplus',z:2.11,delay:.19,life:.93,lift:.92,size0:.16,peak:.60,size1:.28,aspect:1,alpha:1,alpha2:.23,color:'#eaffef',color2:'#50e994',attack:.19,peakAt:.30}),
  layer('Undă finală · lumină verde',{phase:2,sprite:'surge',z:.77,delay:.05,life:1.05,lift:2.6,size0:.50,peak:1.06,size1:1.26,aspect:1.93,alpha:.67,alpha2:.06,color:'#bdffd0',color2:'#26c96d',attack:.20,peakAt:.37})
 ]};
 if(typeof window!=='undefined')window.HEAL_MEDKIT_PRESET=preset;else module.exports=preset;
})();
