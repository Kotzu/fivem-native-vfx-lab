'use strict';
// Editor -> native RSC7 bytes -> native dictionary parser -> preview.
// No game assets shipped. Download is the exact byte stream used for preview.
(() => {
 const id=x=>document.getElementById(x);
 const schema=[
 ['kind','Textură',0,5,1],['count','Particule / burst',1,400,1],['life','Viață (s)',.05,4,.05],['delay','Delay (s)',0,4,.025],['radius','Diametru (m)',0,4,.05],['height','Înălțime (m)',0,4,.05],['z','Centru Z (m)',-2,4,.05],['speed','Viteză',0,12,.1],['size0','Dimensiune inițială',.01,4,.025],['peak','Dimensiune maximă',.01,4,.025],['size1','Dimensiune finală',.01,4,.025],['aspect','Raport lățime / înălțime',.25,3,.05],['spin','Rotație max (°/s)',0,720,5],['lift','Accelerație verticală',-6,8,.1],['variance','Variație dimensiune',0,.65,.025],['shape','Domeniu',0,2,1],['alpha','Opacitate start',0,1,.05],['alpha2','Opacitate final',0,1,.05]];
 const kinds=['Fum turbulent','Krackle · miez negru','Impuls difuz','Vârtej neuniform','Particulă luminoasă','Ceață organică'],shapes=['Box','Sphere','Cylinder'];
 const fresh=(kind=0)=>({kind,count:65,life:.65,delay:0,radius:.4,height:.75,z:.95,speed:.7,size0:.22,peak:.68,size1:.8,aspect:1,spin:100,lift:.3,variance:.30,shape:1,color:'#074b18',color2:'#000902',alpha:.85,alpha2:.55,enabled:true});
 const preset=window.OWNER_VOID_PRESET;
 let layers=structuredClone(preset.layers);
 let chosen=0,bytes=null,compiledName='',timer=null;
 function setReport(t,ok=false){id('creatorReport').textContent=t;id('creatorReport').className='asset-report '+(ok?'ok':'failed');}
 function markDirty(){bytes=null;id('exportYpt').disabled=id('exportResource').disabled=true;id('creatorReport').textContent='Modificări necompilate';id('creatorReport').className='asset-report';clearTimeout(timer);timer=setTimeout(build,350);}
 function drawList(){
  id('layerList').replaceChildren(...layers.map((l,i)=>{const box=document.createElement('div');box.className='layerrow'+(i===chosen?' selected':'');const sw=document.createElement('span');sw.className='swatch';sw.style.background=l.color;const b=document.createElement('button');b.textContent=(l.label||kinds[l.kind])+' · '+l.count;b.title=kinds[l.kind];b.onclick=()=>{chosen=i;render();};const chk=document.createElement('input');chk.type='checkbox';chk.checked=l.enabled;chk.setAttribute('aria-label','Enable layer '+(i+1));chk.onchange=()=>{l.enabled=chk.checked;markDirty()};const del=document.createElement('button');del.textContent='×';del.title='Elimină layer';del.disabled=layers.length===1;del.onclick=()=>{layers.splice(i,1);chosen=Math.min(chosen,layers.length-1);render();markDirty()};box.append(sw,b,chk,del);return box}));
  id('addLayer').disabled=layers.length>=8;
 }
 function render(){
  drawList();const l=layers[chosen],wrap=document.createElement('div');wrap.className='layerprops';
  for(const [key,label,min,max,step] of schema){const lb=document.createElement('label');lb.textContent=label;let inp;
   if(['kind','shape'].includes(key)){inp=document.createElement('select');(key==='kind'?kinds:shapes).forEach((t,i)=>{let o=document.createElement('option');o.textContent=t;o.value=i;inp.append(o)});}
   else{inp=document.createElement('input');inp.type='number';inp.min=min;inp.max=max;inp.step=step;}
   inp.value=l[key];inp.onchange=()=>{let v=Number(inp.value);if(!Number.isFinite(v))v=l[key];l[key]=Math.max(min,Math.min(max,v));if(key==='kind')delete l.label;inp.value=l[key];drawList();markDirty()};lb.append(inp);wrap.append(lb);
  }
  for(const [key,t] of [['color','Culoare start'],['color2','Culoare sfârșit']]){let lb=document.createElement('label');lb.textContent=t;let inp=document.createElement('input');inp.type='color';inp.value=l[key];inp.oninput=()=>{l[key]=inp.value;drawList();markDirty()};lb.append(inp);wrap.append(lb)}
  id('layerEditor').replaceChildren(wrap);
 }
 const rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);
 function build(){
  clearTimeout(timer);if(!module)return;const n=id('creatorName').value.trim(),d=Number(id('creatorDuration').value),on=layers.filter(x=>x.enabled);let p=0;bytes=null;id('exportYpt').disabled=id('exportResource').disabled=true;
  try{
   if(!/^[a-z0-9_]{1,48}$/.test(n))throw Error('Nume: a-z, 0-9, underscore (max 48).');
   if(!Number.isFinite(d)||d<.1||d>4||!on.length)throw Error('Durată .1–4 s și cel puțin un layer activ.');
   const rows=new Float32Array(on.flatMap(l=>[l.kind,l.count,l.life,l.delay,l.radius,l.height,l.z,l.speed,l.size0,l.size1,...rgb(l.color),l.alpha,...rgb(l.color2),l.alpha2,l.shape,l.peak,l.aspect,l.spin,l.lift,l.variance]));
   p=module._malloc(rows.byteLength);if(!p)throw Error('Memorie insuficientă');module.HEAPU8.set(new Uint8Array(rows.buffer),p);
   const length=module.ccall('rk_create','number',['string','number','number','number'],[n,p,on.length,d]);if(!length)throw Error(nativeError());
   bytes=module.HEAPU8.slice(module._rk_created_data(),module._rk_created_data()+length);compiledName=n;
   setMode('native');id('mode').value='native';loadOptions();syncNativeTimeline(Math.min(7,Math.max(d,...on.map(l=>Math.min(l.delay,d-.035)+l.life*(1+l.variance*.28)))+.25));s.time=0;s.playing=true;id('pause').textContent='Pauză';id('modeBadge').textContent='YPT · RSC7 / 68';id('yptFile').textContent=n+'.ypt (generat)';id('exportYpt').disabled=id('exportResource').disabled=false;
   setReport('RSC7 / 68 · '+on.length+' layers · '+(length/1024).toFixed(1)+' KB · decodare RageKit OK. Test FiveM necesar.',true);
  }catch(e){setReport(e.message)}finally{if(p)module._free(p)}
 }
 function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
 function project(){return {format:'fivem-vfx-project-v2',name:id('creatorName').value,duration:Number(id('creatorDuration').value),blink:{enabled:s.nativeBlink,distance:s.blinkDistance,delay:s.blinkDelay},layers}}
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
 id('openProject').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>100000)throw Error('Project too large');const v=JSON.parse(await f.text());if(!['fivem-vfx-project-v1','fivem-vfx-project-v2'].includes(v.format)||!Array.isArray(v.layers)||v.layers.length<1||v.layers.length>8||!Number.isFinite(v.duration)||v.duration<.1||v.duration>4||!/^[a-z0-9_]{1,48}$/.test(v.name))throw Error('Format proiect invalid');const next=v.layers.map(l=>{let o=fresh();for(const [key,,min,max] of schema){if(v.format==='fivem-vfx-project-v1'&&['peak','aspect','spin','lift','variance'].includes(key)&&l[key]===undefined){o[key]=key==='peak'?Math.max(l.size0,l.size1):key==='aspect'?1:0;continue}if(!Number.isFinite(l[key])||l[key]<min||l[key]>max)throw Error('Valori layer invalide');o[key]=l[key]}for(const key of ['color','color2']){if(!/^#[0-9a-f]{6}$/i.test(l[key]))throw Error('Culoare invalidă');o[key]=l[key]}o.enabled=l.enabled!==false;if(typeof l.label==='string')o.label=l.label.slice(0,40);return o});layers=next;chosen=0;id('creatorName').value=v.name;id('creatorDuration').value=v.duration;if(v.blink)applyBlink(v.blink);render();build()}catch(e){setReport(e.message)}finally{e.target.value=''}};
 id('addLayer').onclick=()=>{if(layers.length<8){layers.push(fresh(layers.length%6));chosen=layers.length-1;render();markDirty()}};
 function applyBlink(b){s.nativeBlink=b.enabled===true;s.blinkDistance=clamp(Number(b.distance)||3.5,1.2,6);s.blinkDelay=clamp(Number(b.delay)||.24,.05,.6);id('nativeBlink').checked=s.nativeBlink;id('blinkParams').hidden=!s.nativeBlink;id('blinkDistance').value=s.blinkDistance;id('blinkDelay').value=s.blinkDelay;syncNativeTimeline();setCamera(s.nativeBlink);}
 id('resetPreset').onclick=()=>{layers=structuredClone(preset.layers);chosen=0;id('creatorName').value=preset.name;id('creatorDuration').value=preset.duration;applyBlink(preset.blink);render();build()};
 id('creatorName').value=preset.name;id('creatorDuration').value=preset.duration;applyBlink(preset.blink);
 id('buildEffect').onclick=build;id('creatorName').onchange=id('creatorDuration').onchange=markDirty;render();if(module)build();else window.addEventListener('ragekit-ready',build,{once:true});
})();
