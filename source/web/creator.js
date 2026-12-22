'use strict';
// Editor -> native RSC7 bytes -> native dictionary parser -> preview.
// No game assets shipped. Download is the exact byte stream used for preview.
(() => {
 const id=x=>document.getElementById(x);
 const schema=[
 ['kind','Textură',0,11,1],['count','Particule țintă',1,400,1],['window','Fereastră emitere (s)',0,.4,.01],['life','Viață (s)',.05,4,.05],['delay','Delay (s)',0,4,.025],['radius','Diametru (m)',0,4,.05],['height','Înălțime (m)',0,4,.05],['z','Centru Z (m)',-2,4,.05],['speed','Viteză',0,12,.1],['size0','Dimensiune inițială',.01,4,.025],['peak','Dimensiune maximă',.01,4,.025],['size1','Dimensiune finală',.01,4,.025],['aspect','Raport lățime / înălțime',.25,3,.05],['spin','Rotație max (°/s)',0,720,5],['lift','Accelerație verticală',-6,8,.1],['variance','Variație dimensiune',0,.65,.025],['motion','Flux',0,2,1],['damping','Amortizare',0,12,.1],['attack','Fade-in (fracție viață)',0,.5,.025],['shape','Domeniu',0,2,1],['shell','Distribuție pe înveliș',0,.98,.05],['angleSpread','Unghi inițial ±°',0,180,5],['peakAt','Moment dimensiune maximă',.08,.7,.01],['alpha','Opacitate start',0,1,.05],['alpha2','Opacitate final',0,1,.05]];
 // Only loot beams can use the extended native dimensions.
 function limits(layer,key,min,max,step){
  if(layer.sprite==='lootbeam'){
   if(key==='z')return [-2,24,.05];
   if(['size0','peak','size1'].includes(key))return [.01,40,.05];
   if(key==='aspect')return [.015,3,.005];
  }
  return [min,max,step];
 }
 function beamHeight(list){return Math.max(0,...list.filter(l=>l.enabled&&l.sprite==='lootbeam').map(l=>l.z+Math.max(l.size0,l.peak,l.size1)/2))}
 const kinds=['Fum turbulent','Cenușă fracturată','Impuls difuz','Fâșie turbulentă','Particulă luminoasă','Ceață organică','Văl rupt de umbră','Filamente vii','Cerneală fragmentată','Membrană spectrală','Fulger scurt ramificat','Fum dens multilobat'],shapes=['Box','Sphere','Cylinder'],motions=['Derivă','Contracție spre centru','Expansiune'];
 const fresh=(kind=0)=>({kind,count:65,life:.65,delay:0,radius:.4,height:.75,z:.95,speed:.7,size0:.22,peak:.68,size1:.8,aspect:1,spin:100,lift:.3,variance:.30,shape:1,color:'#074b18',color2:'#000902',alpha:.85,alpha2:.55,enabled:true,phase:1,window:0,motion:0,damping:1,attack:.10,shell:0,angleSpread:180,peakAt:.32});
 let preset=structuredClone(window.OWNER_VOID_PRESET);
 let layers=structuredClone(preset.layers);
 let phase=1,chosen=0,bytes=null,compiledName='',timer=null,buildSerial=0;
 const smoothTextures=window.VFXSmoothTextures;
 function setReport(t,ok=false){id('creatorReport').textContent=t;id('creatorReport').className='asset-report '+(ok?'ok':'failed');}
 function markDirty(){const before=s.beamHeight||0;s.beamHeight=beamHeight(layers);if((before===0)!==(s.beamHeight===0)){updateRewardControls();setCamera(s.beamHeight>0||s.nativeBlink)}else if(s.beamHeight&&id('wide').classList.contains?.('selected'))setCamera(true);++buildSerial;bytes=null;id('exportYpt').disabled=id('exportResource').disabled=true;id('creatorReport').textContent='Modificări necompilate';id('creatorReport').className='asset-report';clearTimeout(timer);timer=setTimeout(build,350);}
 function drawList(){
  id('layerList').replaceChildren(...layers.map((l,i)=>{if(l.phase!==phase)return null;const box=document.createElement('div');box.className='layerrow'+(i===chosen?' selected':'');const sw=document.createElement('span');sw.className='swatch';sw.style.background=l.color;const b=document.createElement('button');b.textContent=(l.label||kinds[l.kind])+' · '+l.count;b.title=l.sprite?smoothTextures?.sprites[l.sprite]||l.sprite:kinds[l.kind];b.onclick=()=>{chosen=i;render();};const chk=document.createElement('input');chk.type='checkbox';chk.checked=l.enabled;chk.setAttribute('aria-label','Enable layer '+(i+1));chk.onchange=()=>{l.enabled=chk.checked;markDirty()};const del=document.createElement('button');del.textContent='×';del.title='Elimină layer';del.disabled=layers.filter(x=>x.phase===phase).length===1;del.onclick=()=>{layers.splice(i,1);chosen=layers.findIndex(x=>x.phase===phase);render();markDirty()};box.append(sw,b,chk,del);return box}).filter(Boolean));
  id('addLayer').disabled=layers.filter(x=>x.phase===phase).length>=8;id('phaseDeparture').classList.toggle('selected',phase===1);id('phaseArrival').classList.toggle('selected',phase===2);
 }
 function render(){
  drawList();const l=layers[chosen],wrap=document.createElement('div');wrap.className='layerprops';
  if(smoothTextures){
   const lb=document.createElement('label'),sel=document.createElement('select');lb.textContent='Sprite neted';
   for(const [key,text] of [['','Textură procedurală'],...Object.entries(smoothTextures.sprites)]){const o=document.createElement('option');o.value=key;o.textContent=text;sel.append(o)}
   sel.value=l.sprite||'';sel.onchange=()=>{const wasBeam=l.sprite==='lootbeam';if(sel.value)l.sprite=sel.value;else delete l.sprite;
    if(l.sprite==='lootbeam'&&!wasBeam)Object.assign(l,{size0:19.5,peak:19.5,size1:19.5,z:9.75,aspect:.031,count:1,radius:0,height:0,spin:0,angleSpread:0,lift:0,variance:0,speed:0,motion:0});
    if(wasBeam&&l.sprite!=='lootbeam')for(const [k,,lo,hi] of schema)l[k]=Math.max(lo,Math.min(hi,l[k]));render();markDirty()};lb.append(sel);wrap.append(lb);
  }
  for(const [key,label,rawMin,rawMax,rawStep] of schema){const [min,max,step]=limits(l,key,rawMin,rawMax,rawStep);const lb=document.createElement('label');lb.textContent=label;let inp;
   if(['kind','shape','motion'].includes(key)){inp=document.createElement('select');(key==='kind'?kinds:key==='shape'?shapes:motions).forEach((t,i)=>{let o=document.createElement('option');o.textContent=t;o.value=i;inp.append(o)});}
   else{inp=document.createElement('input');inp.type='number';inp.min=min;inp.max=max;inp.step=step;}
   if(key==='kind'&&l.sprite)inp.disabled=true;inp.value=l[key];inp.onchange=()=>{let v=Number(inp.value);if(!Number.isFinite(v))v=l[key];l[key]=Math.max(min,Math.min(max,v));if(key==='kind')delete l.label;inp.value=l[key];drawList();markDirty()};lb.append(inp);wrap.append(lb);
  }
  for(const [key,t] of [['color','Culoare start'],['color2','Culoare sfârșit']]){let lb=document.createElement('label');lb.textContent=t;let inp=document.createElement('input');inp.type='color';inp.value=l[key];inp.oninput=()=>{l[key]=inp.value;drawList();markDirty()};lb.append(inp);wrap.append(lb)}
  id('layerEditor').replaceChildren(wrap);
 }
 const rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);
 async function build(){
  clearTimeout(timer);if(!module)return;const serial=++buildSerial;const n=id('creatorName').value.trim(),d=Number(id('creatorDuration').value),on=layers.filter(x=>x.enabled);let p=0;bytes=null;id('exportYpt').disabled=id('exportResource').disabled=true;
  try{
   if(!/^[a-z0-9_]{1,48}$/.test(n))throw Error('Nume: a-z, 0-9, underscore (max 48).');
   if(!Number.isFinite(d)||d<.1||d>4||![1,2].every(ph=>on.some(x=>x.phase===ph)))throw Error('Durată .1–4 s și cel puțin un layer activ per fază.');
   const rows=new Float32Array(on.flatMap(l=>[l.kind,l.count,l.life,l.delay,l.radius,l.height,l.z,l.speed,l.size0,l.size1,...rgb(l.color),l.alpha,...rgb(l.color2),l.alpha2,l.shape,l.peak,l.aspect,l.spin,l.lift,l.variance,l.phase,l.window,l.motion,l.damping,l.attack,l.shell,l.angleSpread,l.peakAt]));
   p=module._malloc(rows.byteLength);if(!p)throw Error('Memorie insuficientă');module.HEAPU8.set(new Uint8Array(rows.buffer),p);
   let length=module.ccall('rk_create','number',['string','number','number','number'],[n,p,on.length,d]);if(!length)throw Error(nativeError());
   let generated=module.HEAPU8.slice(module._rk_created_data(),module._rk_created_data()+length);
   module._free(p);p=0;
   if(on.some(x=>x.sprite)){
    if(!smoothTextures)throw Error('Modulul de texturi netede lipsește.');
    setReport('Încorporez sprite-urile netede în YPT…');s.playing=false;
    generated=await smoothTextures.patch(generated,n,on);
    if(serial!==buildSerial)return;
    const ptr=module._malloc(generated.length);if(!ptr)throw Error('Memorie insuficientă');
    try{module.HEAPU8.set(generated,ptr);if(!module._rk_load(ptr,generated.length))throw Error(nativeError())}finally{module._free(ptr)}
    length=generated.length;
   }
   if(serial!==buildSerial)return;
   bytes=generated;compiledName=n;
   setMode('native');id('mode').value='native';loadOptions();syncNativeTimeline(Math.min(7,Math.max(d,...on.map(l=>Math.min(l.delay+l.window,d)+l.life*(1+l.variance*.28)))+.19));s.time=0;s.playing=true;id('pause').textContent='Pauză';id('modeBadge').textContent='YPT · RSC7 / 68';id('yptFile').textContent=n+'.ypt (generat)';id('exportYpt').disabled=id('exportResource').disabled=false;
   setReport('RSC7 / 68 · 2 reguli · '+on.length+' emitters · '+(length/1024).toFixed(1)+' KB · decodare RageKit OK. Test FiveM necesar.',true);
  }catch(e){if(serial===buildSerial)setReport(e.message)}finally{if(p)module._free(p)}
 }
 function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
 function project(){return {format:'fivem-vfx-project-v3',name:id('creatorName').value,duration:Number(id('creatorDuration').value),blink:{enabled:s.nativeBlink,distance:s.blinkDistance,delay:s.blinkDelay},nativeLight:id('nativeLight').checked,...(s.rewardSequence?{playback:s.healKind?'heal':'reward',...(s.healKind?{healKind:s.healKind}:{}),sequenceDelay:s.sequenceDelay}:{}),layers}}
 // Minimal ZIP (stored entries, CRC32); no remote dependency.
 function zip(entries){const enc=new TextEncoder(),bufs=[],central=[];let offset=0,len=0;function crc(a){let x=-1;for(const b of a){x^=b;for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0);}return (x^-1)>>>0}
 for(const [name,value] of entries){const n=enc.encode(name),data=typeof value==='string'?enc.encode(value):value,c=crc(data),h=new Uint8Array(30+n.length),v=new DataView(h.buffer),ce=new Uint8Array(46+n.length),w=new DataView(ce.buffer);
 v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,c,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);h.set(n,30);
 w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint32(16,c,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);ce.set(n,46);
 bufs.push(h,data);central.push(ce);offset+=h.length+data.length;len+=ce.length;}
 const end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,entries.length,true);d.setUint16(10,entries.length,true);d.setUint32(12,len,true);d.setUint32(16,offset,true);const out=new Uint8Array(offset+len+22);let at=0;for(const b of [...bufs,...central,end]){out.set(b,at);at+=b.length;}return out;}
 id('exportYpt').onclick=()=>{if(bytes)download(bytes,compiledName+'.ypt','application/octet-stream')};
 id('exportResource').onclick=()=>{if(!bytes)return;const n=compiledName,folder=n+'_preview/';
 const {manifest,lua,readme}=window.makeNativeExport({...project(),name:n},s.scale);
 download(zip([[folder+'stream/'+n+'.ypt',bytes],[folder+'fxmanifest.lua',manifest],[folder+'client.lua',lua],[folder+'README.txt',readme],[folder+'project.json',JSON.stringify(project(),null,2)]]),n+'_preview.zip','application/zip');};
 id('saveProject').onclick=()=>download(JSON.stringify(project(),null,2),'vfx-project.json','application/json');
 // Parsing is shared by file import, immutable library projects and local snapshots.
 function normalizeProject(v){
  if(!v||!['fivem-vfx-project-v1','fivem-vfx-project-v2','fivem-vfx-project-v3'].includes(v.format)||!Array.isArray(v.layers)||v.layers.length<1||v.layers.length>(v.format==='fivem-vfx-project-v3'?16:8)||!Number.isFinite(v.duration)||v.duration<.1||v.duration>4||typeof v.name!=='string'||!/^[a-z0-9_]{1,48}$/.test(v.name))throw Error('Format proiect invalid');
  const next=v.layers.map(l=>{
   if(!l||typeof l!=='object')throw Error('Layer invalid');
   let o=fresh();
   for(const [key,,rawMin,rawMax,rawStep] of schema){
    const [min,max]=limits(l,key,rawMin,rawMax,rawStep);
    if(['shell','angleSpread','peakAt'].includes(key)&&l[key]===undefined)continue;
    if(v.format!=='fivem-vfx-project-v3'&&['window','motion','damping','attack'].includes(key)&&l[key]===undefined)continue;
    if(v.format==='fivem-vfx-project-v1'&&['peak','aspect','spin','lift','variance'].includes(key)&&l[key]===undefined){o[key]=key==='peak'?Math.max(l.size0,l.size1):key==='aspect'?1:0;continue}
    if(!Number.isFinite(l[key])||l[key]<min||l[key]>max)throw Error('Valori layer invalide: '+key);o[key]=l[key];
   }
   for(const key of ['color','color2']){if(typeof l[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(l[key]))throw Error('Culoare invalidă');o[key]=l[key]}
   o.enabled=l.enabled!==false;
   if(v.format==='fivem-vfx-project-v3'){if(![1,2].includes(l.phase))throw Error('Fază invalidă');o.phase=l.phase;}
   if(l.sprite!==undefined){if(typeof l.sprite!=='string'||!smoothTextures||!Object.hasOwn(smoothTextures.sprites,l.sprite))throw Error('Sprite neted invalid');o.sprite=l.sprite;}if(typeof l.label==='string')o.label=l.label.slice(0,80);return o;
  });
  const result=v.format==='fivem-vfx-project-v3'?next:[...next.map(l=>({...l,phase:1})),...next.map(l=>({...l,phase:2}))];
  if(![1,2].every(ph=>result.filter(l=>l.phase===ph).length>=1&&result.filter(l=>l.phase===ph).length<=8&&result.some(l=>l.phase===ph&&l.enabled)))throw Error('Fiecare fază necesită 1–8 layere, dintre care unul activ.');
  const b=v.blink||{},num=(n,d,min,max)=>Number.isFinite(n)?clamp(n,min,max):d;
  const heal=v.playback==='heal';if(heal&&!['bandage','medkit','bandagehands'].includes(v.healKind))throw Error('Tip de vindecare invalid');
  const reward=v.playback==='reward'||heal;
  return {format:'fivem-vfx-project-v3',name:v.name,duration:v.duration,...(reward?{playback:heal?'heal':'reward',...(heal?{healKind:v.healKind}:{}),sequenceDelay:num(v.sequenceDelay,.46,.05,.6)}:{}),blink:{enabled:!reward&&b.enabled===true,distance:num(b.distance,3.5,1.2,6),delay:num(b.delay,.24,.05,.6)},nativeLight:v.nativeLight===true,layers:result};
 }
 function loadProject(v,{asBaseline=true,title=''}={}){
  const next=normalizeProject(v); if(asBaseline)preset=structuredClone(next);
  layers=structuredClone(next.layers);phase=1;chosen=layers.findIndex(l=>l.phase===phase);
  id('nativeLight').checked=next.nativeLight;id('creatorName').value=next.name;id('creatorDuration').value=next.duration;applyPlayback(next);
  if(id('workspaceName'))id('workspaceName').textContent=title||next.name;render();build();
  return next;
 }
 id('openProject').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>100000)throw Error('Proiect prea mare');loadProject(JSON.parse(await f.text()))}catch(e){setReport(e.message)}finally{e.target.value=''}};
 id('addLayer').onclick=()=>{if(layers.filter(x=>x.phase===phase).length<8){layers.push({...fresh(layers.length%12),phase});chosen=layers.length-1;render();markDirty()}};
 for(const [el,ph] of [['phaseDeparture',1],['phaseArrival',2]])id(el).onclick=()=>{phase=ph;chosen=layers.findIndex(l=>l.phase===phase);render();inspectFrame(phase===1?'departure':'arrival')};
 function applyPlayback(p){
  s.healKind=p.playback==='heal'?p.healKind:'';s.rewardSequence=p.playback==='reward'||!!s.healKind;s.smoothReward=s.rewardSequence&&p.layers.some(l=>l.sprite);s.sequenceDelay=p.sequenceDelay??.46;s.beamHeight=beamHeight(p.layers);
  applyBlink({...p.blink,enabled:!s.rewardSequence&&p.blink.enabled});updateRewardControls();
 }
 function updateRewardControls(){
  const flow=s.smoothReward&&layers.some(l=>l.sprite==='surge');
  const labels=s.healKind?['Impuls verde','Cruci în urcare','Vindecare','Confirmare','Estompare','Disipare']:s.beamHeight?['Impuls la sol','Activare rază','Loot beacon','Val ascendent','Rază persistentă','Estompare']:flow?['Impuls la sol','Mai multă lumină','Val ascendent','Ecou de lumină','Estompare','Disipare']:s.smoothReward?['Inel inițial','Ascensiune','Coroană','Halou ascendent','Lumină reziduală','Disipare']:s.rewardSequence?['Flash','Ascensiune','Explozie','Coroană','Ploaie aurie','Disipare']:['Încărcare','Implozie · inspect','Blink · inspect','Sosirea · inspect','Reapariție','Disipare · inspect'];
  ['charge','departure','transition','arrival','reveal','tail'].forEach((x,i)=>id('inspect-'+x).textContent=labels[i]);
  id('phaseDeparture').textContent=s.healKind?'Vindecare':s.rewardSequence?'Ascensiune':'Plecarea';id('phaseArrival').textContent=s.rewardSequence?'Confirmare':'Sosirea';
  id('nativeBlink').disabled=s.rewardSequence;id('rewardInfo').hidden=!s.rewardSequence;id('wide').textContent=s.beamHeight?'Rază completă':'Wide';id('rewardInfo').textContent=s.healKind?(s.healKind==='bandagehands'?'Bandaj · glow pe ambele mâini. Preview: ancore fixe pe modelul CC0. FiveM: oasele mâinilor.':s.healKind==='bandage'?'Bandaj · efect localizat pe corp.':'Trusă medicală · val verde complet.'):s.beamHeight?'Loot beacon · '+s.beamHeight.toFixed(1)+' m · selectează Rază completă / Close-up.':flow?'Reward · impulsuri suprapuse, fără întrerupere sau deplasare.':'Reward · 2 impulsuri pe același personaj; fără deplasare.';
  id('studioIntro').textContent=s.healKind?' · Self heal vizual · '+(s.healKind==='bandagehands'?'bandaj · mâini':s.healKind==='bandage'?'bandaj':'trusă medicală')+'. Fără modificarea vieții sau inventarului.':s.rewardSequence?' · Previzualizare reward pe personaj, fără teleportare. Exportă YPT sau Resource ZIP.':' · Editează layerele, verifică blink-ul pe modelul 3D și exportă YPT.';
 }
 window.updateRewardControls=updateRewardControls;
 function applyBlink(b){s.nativeBlink=b.enabled===true;s.blinkDistance=clamp(Number(b.distance)||3.5,1.2,6);s.blinkDelay=clamp(Number(b.delay)||.24,.05,.6);id('nativeBlink').checked=s.nativeBlink;id('blinkParams').hidden=!s.nativeBlink;id('blinkDistance').value=s.blinkDistance;id('blinkDelay').value=s.blinkDelay;syncNativeTimeline();setCamera(s.nativeBlink||s.beamHeight>0);}
 id('resetPreset').onclick=()=>loadProject(preset,{asBaseline:false,title:id('workspaceName')?.textContent||''});
 window.VFXCreator=Object.freeze({snapshot:()=>normalizeProject(project()),validate:normalizeProject,load:loadProject,download,zip,cancelBuild:()=>{++buildSerial;clearTimeout(timer);bytes=null;id('exportYpt').disabled=id('exportResource').disabled=true;}});
 id('creatorName').value=preset.name;id('creatorDuration').value=preset.duration;applyPlayback(preset);
 id('buildEffect').onclick=build;id('creatorName').onchange=id('creatorDuration').onchange=markDirty;render();if(module)build();else window.addEventListener('ragekit-ready',build,{once:true});
})();
