// Keeps Cashflow V4's body motif, adds a continuous tall loot-drop beacon of about 18m.
(function(){
 const flow=typeof window==='undefined'?require('./reward-flow-preset.js'):window.REWARD_FLOW_PRESET;
 const base={...flow.layers[2],sprite:'lootbeam',phase:1,count:1,kind:2,radius:0,height:0,speed:0,z:9.75,size0:19.5,peak:19.5,size1:19.5,motion:0,spin:0,lift:0,damping:4,variance:0,angleSpread:0,shell:0,window:0,delay:.13,life:1.75,attack:.16,peakAt:.37,alpha:.90,alpha2:.55,color:'#f9ffe4',color2:'#83c657',enabled:true};
 const preset={...flow,name:'fivemro_reward_ascension_v5',layers:[...flow.layers.map(l=>({...l})),
 {...base,label:'Loot beacon · rază difuză 18 m',aspect:.095,alpha:.53,alpha2:.24,color:'#cceea4',color2:'#58b853',delay:.13,life:1.78},
 {...base,label:'Loot beacon · nucleu luminos',aspect:.031,alpha:.94,alpha2:.43,color:'#ffffe0',color2:'#9edd6e',delay:.14,life:1.64}]};
 if(typeof window!=='undefined')window.REWARD_BEACON_PRESET=preset;else module.exports=preset;
})();
