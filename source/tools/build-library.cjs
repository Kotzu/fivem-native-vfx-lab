'use strict';
// Regenerate catalogue project copies from immutable public release folders.
// Extend the entries when publishing a new effect; never modify a previous release.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),lib=path.join(root,'web/library');
const releaseRoot=fs.existsSync(path.join(root,'public','v10'))?path.join(root,'public'):path.resolve(root,'..');
const items=[
 {"id": "heal-bandage-hands-v2", "title": "Self Heal · Bandage", "subtitle": "Green Hands", "version": "v2", "release": "v18", "desc": "Glow verde compact pe ambele mâini, micro-cruci medicale și un puls fin. Atașare nativă pe oasele mâinilor.", "tags": ["Heal", "Bandaj", "Mâini", "Bone PTFX", "Verde", "+"], "playback": "heal", "latest": true, "layers": 6, "edit": true, "sample": 0.62, "ypt": "fivemro_heal_bandage_hands_v2.ypt", "zip": "fivemro-heal-bandage-hands-v2-preview.zip", "preset": "heal-bandage-hands-preset.js"},
 {"id":"heal-bandage-v1","title":"Self Heal · Bandage","subtitle":"Green Mend","version":"v1","release":"v17","desc":"Puls verde discret la nivelul trunchiului, cruci medicale luminoase care urcă și se estompează.","tags":["Heal","Bandaj","Verde","+"],"playback":"heal","latest":false,"layers":6,"edit":true,"sample":0.65,"ypt":"fivemro_heal_bandage_v1.ypt","zip":"fivemro-heal-bandage-v1-preview.zip","preset":"heal-bandage-preset.js"},
 {"id":"heal-medkit-v1","title":"Self Heal · Medkit","subtitle":"Emerald Recovery","version":"v1","release":"v17","desc":"Aură verde amplă, unde de vindecare în jurul corpului, cruci ascendente și o cruce principală de confirmare.","tags":["Heal","Trusă medicală","Verde","+"],"playback":"heal","latest":true,"layers":10,"edit":true,"sample":0.9,"ypt":"fivemro_heal_medkit_v1.ypt","zip":"fivemro-heal-medkit-v1-preview.zip","preset":"heal-medkit-preset.js"},
 {id:'reward-ascension-v5',title:'Reward Ascension V5',subtitle:'Cashflow · Loot Beacon',version:'v5',release:'v16',desc:'Cashflow V4 cu o rază verticală de 19,5 m, miez alb-auriu și halou verde, estompare fluidă.',tags:['Reward','GTA','Loot beam','19.5 m'],playback:'reward',layers:12,edit:true,sample:.48,ypt:'fivemro_reward_ascension_v5.ypt',zip:'fivemro-reward-ascension-v5-preview.zip',preset:'reward-beacon-preset.js'},
 {id:'reward-ascension-v4',title:'Reward Ascension V4',subtitle:'Cashflow',version:'v4',release:'v15',desc:'Val alb-auriu și verde cash, ascensiune lină și ecou suprapus. Texturi difuze, fără scântei sau coroană.',tags:['Reward','GTA','Verde cash','Fluid'],playback:'reward',layers:10,edit:true,sample:.60,ypt:'fivemro_reward_ascension_v4.ypt',zip:'fivemro-reward-ascension-v4-preview.zip',preset:'reward-flow-preset.js'},
 {id:'reward-ascension-v3',title:'Reward Ascension V3',subtitle:'Radiant Coronation',version:'v3',release:'v14',desc:'Halouri aurii netede, inele de lumină și coloane ascendente. Fără artificii, fără granulație.',tags:['Reward','Level-up','Auriu','Smooth'],playback:'reward',layers:13,edit:true,sample:.65,ypt:'fivemro_reward_ascension_v3.ypt',zip:'fivemro-reward-ascension-v3-preview.zip',preset:'reward-radiance-preset.js'},
 {id:'reward-ascension-v2',title:'Reward Ascension V2',subtitle:'Golden Triumph',version:'v2',release:'v13',desc:'Flash auriu, două unde radiale, raze ascendente și o coroană explozivă, urmată de ploaie de scântei.',tags:['Reward','Level-up','Auriu','Celebration'],playback:'reward',layers:16,edit:true,sample:.65,ypt:'fivemro_reward_ascension_v2.ypt',zip:'fivemro-reward-ascension-v2-preview.zip',preset:'reward-celebration-preset.js'},
 {id:'reward-ascension-v1',title:'Reward Ascension',subtitle:'Golden Rare Drop',version:'v1',release:'v12',desc:'Impuls auriu la sol, raze ascendente și scântei albe de confirmare. Personajul rămâne vizibil și se poate mișca.',tags:['Reward','Level-up','Auriu'],playback:'reward',layers:13,edit:true,sample:.32,ypt:'fivemro_reward_ascension_v1.ypt',zip:'fivemro-reward-ascension-v1-preview.zip',preset:'reward-preset.js'},
 {id:'void-v6',title:'Owner Void V6',subtitle:'Dark Implosion',version:'v6',release:'v10',desc:'Contracție rapidă, impuls electric verde, materializare și val de fum la sol.',tags:['Fum','Fulger','Blink'],ms:300,layers:16,edit:true},
 {id:'void-v5',title:'Owner Void V5',subtitle:'Black Smoke',version:'v5',release:'v9',desc:'Fum negru dominant, scântei și descărcări verzi scurte.',tags:['Fum','Fulger','Blink'],ms:250,layers:16,edit:true},
 {id:'void-v4',title:'Owner Void V4',subtitle:'Spectral Void',version:'v4',release:'v8',desc:'Văluri întunecate fracturate, filamente smarald și energie spectrală.',tags:['Filamente','Blink'],ms:250,layers:16,edit:true},
 {id:'void-v3',title:'Owner Void V3',subtitle:'Void Collapse',version:'v3',release:'v7',desc:'Contracție neagră, plasmă smarald și materializare expansivă.',tags:['Fum','Blink'],ms:290,layers:14,edit:true,migrated:true},
 {id:'void-v2',title:'Owner Void V2',subtitle:'Green Krackle',version:'v2',release:'v6',desc:'Fum turbulent cu krackle verde; generația cu o singură regulă de efect.',tags:['Fum','Krackle','Blink'],ms:240,layers:8,edit:true,migrated:true},
 {id:'void-v1-1',title:'Owner Void V1.1',subtitle:'Native Burst+',version:'v1.1',release:'v51',desc:'Revizia originală a efectului nativ cu fum, krackle și impuls.',tags:['Fum','Krackle','Arhivă'],layers:4,legacy:true},
 {id:'void-v1',title:'Owner Void V1',subtitle:'Native Burst',version:'v1',release:'v5',desc:'Primul dicționar YPT din laborator, păstrat cu editorul său original.',tags:['Fum','Krackle','Arhivă'],layers:4,legacy:true},
];
fs.mkdirSync(path.join(lib,'projects'),{recursive:true});
for(const e of items){
 e.sample=e.sample??({'v6':.23,'v5':.14,'v4':.16,'v3':.18,'v2':.18,'v1.1':.18,'v1':.18})[e.version]??.15;
 const current=path.join(releaseRoot,e.release),dict=e.legacy?'fivemro_owner_void':'fivemro_owner_void_'+e.version;
 e.ypt=e.ypt??dict+'.ypt'; e.thumb='thumbs/'+e.id+'.webp';e.bytes=fs.statSync(path.join(current,e.ypt)).size;e.sha256=crypto.createHash('sha256').update(fs.readFileSync(path.join(current,e.ypt))).digest('hex');
 if(!e.legacy){
  const graph=require(path.join(current,e.preset??'void-preset.js'));e.project='projects/'+e.id+'.json';
  e.zip=e.zip??'fivemro-owner-void-'+e.version+'-preview.zip';
  fs.writeFileSync(path.join(lib,e.project),JSON.stringify(graph,null,2)+'\n');
  if(!fs.existsSync(path.join(current,e.zip)))throw Error(e.zip);
 }
}
fs.writeFileSync(path.join(lib,'catalog.json'),JSON.stringify({format:'fivem-vfx-catalog-v1',items},null,2)+'\n');
console.log(items.length+' immutable release entries');
