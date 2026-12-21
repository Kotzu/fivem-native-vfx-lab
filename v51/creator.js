'use strict';
// Editor -> native RSC7 bytes -> native dictionary parser -> preview.
// No game assets shipped. Download is the exact byte stream used for preview.
(() => {
 const id=x=>document.getElementById(x);
 const schema=[
 ['kind','Textură',0,2,1],['count','Particule / burst',1,400,1],['life','Viață (s)',.05,4,.05],['delay','Delay (s)',0,4,.025],['radius','Diametru (m)',0,4,.05],['height','Înălțime (m)',0,4,.05],['z','Centru Z (m)',-2,4,.05],['speed','Viteză',0,12,.1],['size0','Dimensiune inițială',.01,4,.025],['size1','Dimensiune finală',.01,4,.025],['shape','Domeniu',0,2,1],['alpha','Opacitate start',0,1,.05],['alpha2','Opacitate final',0,1,.05]];
 const kinds=['Fum organic','Krackle','Flash soft'],shapes=['Box','Sphere','Cylinder'];
 const fresh=(kind=0)=>({kind,count:65,life:.65,delay:0,radius:.4,height:.75,z:.95,speed:.7,size0:.22,size1:.8,shape:1,color:'#074b18',color2:'#000902',alpha:.85,alpha2:.55,enabled:true});
 let layers=[{...fresh(0),count:64,life:.53,radius:.9,height:1.84,z:.95,size0:.30,size1:.80,color:'#06100a',color2:'#010302',alpha:.98,alpha2:.78,speed:.9},
 {...fresh(1),count:110,life:.32,delay:.025,radius:1.10,height:1.96,z:.95,size0:.085,size1:.025,speed:1.4,color:'#2cdf60',color2:'#075b24',alpha:.92,alpha2:.5},
 {...fresh(2),count:24,life:.31,delay:0,radius:.65,height:1.65,z:.95,size0:.20,size1:.44,speed:.55,color:'#22a746',color2:'#0b381a',alpha:.6,alpha2:.23},
 {...fresh(2),count:3,life:.18,radius:.22,height:.8,z:.95,size0:1.16,size1:.35,speed:.10,color:'#58fa7d',color2:'#126a38',alpha:.48,alpha2:.15}];
 let chosen=0,bytes=null,compiledName='',timer=null;
 function setReport(t,ok=false){id('creatorReport').textContent=t;id('creatorReport').className='asset-report '+(ok?'ok':'failed');}
 function markDirty(){bytes=null;id('exportYpt').disabled=id('exportResource').disabled=true;id('creatorReport').textContent='Modificări necompilate';id('creatorReport').className='asset-report';clearTimeout(timer);timer=setTimeout(build,350);}
 function drawList(){
  id('layerList').replaceChildren(...layers.map((l,i)=>{const box=document.createElement('div');box.className='layerrow'+(i===chosen?' selected':'');const sw=document.createElement('span');sw.className='swatch';sw.style.background=l.color;const b=document.createElement('button');b.textContent=kinds[l.kind]+' · '+l.count;b.onclick=()=>{chosen=i;render();};const chk=document.createElement('input');chk.type='checkbox';chk.checked=l.enabled;chk.setAttribute('aria-label','Enable layer '+(i+1));chk.onchange=()=>{l.enabled=chk.checked;markDirty()};const del=document.createElement('button');del.textContent='×';del.title='Elimină layer';del.disabled=layers.length===1;del.onclick=()=>{layers.splice(i,1);chosen=Math.min(chosen,layers.length-1);render();markDirty()};box.append(sw,b,chk,del);return box}));
  id('addLayer').disabled=layers.length>=8;
 }
 function render(){
  drawList();const l=layers[chosen],wrap=document.createElement('div');wrap.className='layerprops';
  for(const [key,label,min,max,step] of schema){const lb=document.createElement('label');lb.textContent=label;let inp;
   if(['kind','shape'].includes(key)){inp=document.createElement('select');(key==='kind'?kinds:shapes).forEach((t,i)=>{let o=document.createElement('option');o.textContent=t;o.value=i;inp.append(o)});}
   else{inp=document.createElement('input');inp.type='number';inp.min=min;inp.max=max;inp.step=step;}
   inp.value=l[key];inp.onchange=()=>{let v=Number(inp.value);if(!Number.isFinite(v))v=l[key];l[key]=Math.max(min,Math.min(max,v));inp.value=l[key];drawList();markDirty()};lb.append(inp);wrap.append(lb);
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
   const rows=new Float32Array(on.flatMap(l=>[l.kind,l.count,l.life,l.delay,l.radius,l.height,l.z,l.speed,l.size0,l.size1,...rgb(l.color),l.alpha,...rgb(l.color2),l.alpha2,l.shape]));
   p=module._malloc(rows.byteLength);if(!p)throw Error('Memorie insuficientă');module.HEAPU8.set(new Uint8Array(rows.buffer),p);
   const length=module.ccall('rk_create','number',['string','number','number','number'],[n,p,on.length,d]);if(!length)throw Error(nativeError());
   bytes=module.HEAPU8.slice(module._rk_created_data(),module._rk_created_data()+length);compiledName=n;
   setMode('native');id('mode').value='native';loadOptions();syncNativeTimeline(Math.min(7,Math.max(d,...on.map(l=>Math.min(l.delay,d-.035)+l.life))+.25));s.time=0;s.playing=true;id('pause').textContent='Pauză';id('modeBadge').textContent='YPT · RSC7 / 68';id('yptFile').textContent=n+'.ypt (generat)';id('exportYpt').disabled=id('exportResource').disabled=false;
   setReport('RSC7 / 68 · '+on.length+' layers · '+(length/1024).toFixed(1)+' KB · decodare RageKit OK. Test FiveM necesar.',true);
  }catch(e){setReport(e.message)}finally{if(p)module._free(p)}
 }
 function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
 function project(){return {format:'fivem-vfx-project-v1',name:id('creatorName').value,duration:Number(id('creatorDuration').value),layers}}
 // Minimal ZIP (stored entries, CRC32); no remote dependency.
 function zip(entries){const enc=new TextEncoder(),bufs=[],central=[];let offset=0,len=0;function crc(a){let x=-1;for(const b of a){x^=b;for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0);}return (x^-1)>>>0}
 for(const [name,value] of entries){const n=enc.encode(name),data=typeof value==='string'?enc.encode(value):value,c=crc(data),h=new Uint8Array(30+n.length),v=new DataView(h.buffer),ce=new Uint8Array(46+n.length),w=new DataView(ce.buffer);
 v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,c,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);h.set(n,30);
 w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint32(16,c,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);ce.set(n,46);
 bufs.push(h,data);central.push(ce);offset+=h.length+data.length;len+=ce.length;}
 const end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,entries.length,true);d.setUint16(10,entries.length,true);d.setUint32(12,len,true);d.setUint32(16,offset,true);const out=new Uint8Array(offset+len+22);let at=0;for(const b of [...bufs,...central,end]){out.set(b,at);at+=b.length;}return out;}
 id('exportYpt').onclick=()=>{if(bytes)download(bytes,compiledName+'.ypt','application/octet-stream')};
 id('exportResource').onclick=()=>{if(!bytes)return;const n=compiledName,folder=n+'_preview/';
 const manifest="fx_version 'cerulean'\ngame 'gta5'\nclient_script 'client.lua'\n";
 const lua=`-- Isolated client-only preview: real GTA Online Freemode ped.
local dict = '${n}'
local ped = 0
local busy = false
local function cleanup()
    if DoesEntityExist(ped) then DeleteEntity(ped) end
    ped = 0
end
RegisterCommand('vfxpreview', function()
    if GetConvarInt('vfx_preview_enabled', 0) ~= 1 or busy then return end
    busy = true
    local ok, err = pcall(function()
        cleanup()
        local hash = joaat('mp_m_freemode_01')
        RequestModel(hash)
        local deadline = GetGameTimer() + 5000
        while not HasModelLoaded(hash) and GetGameTimer() < deadline do Wait(0) end
        if not HasModelLoaded(hash) then error('Freemode model failed to load') end
        local me = PlayerPedId()
        local p = GetOffsetFromEntityInWorldCoords(me, 0.0, 3.0, 0.0)
        ped = CreatePed(4, hash, p.x, p.y, p.z, GetEntityHeading(me) + 180.0, false, false)
        SetModelAsNoLongerNeeded(hash)
        if not DoesEntityExist(ped) then error('Ped failed to spawn') end
        SetPedDefaultComponentVariation(ped)
        SetEntityInvincible(ped, true)
        FreezeEntityPosition(ped, true)
        SetBlockingOfNonTemporaryEvents(ped, true)
        RequestNamedPtfxAsset(dict)
        deadline = GetGameTimer() + 5000
        while not HasNamedPtfxAssetLoaded(dict) and GetGameTimer() < deadline do Wait(0) end
        if not HasNamedPtfxAssetLoaded(dict) then error('VFX asset failed to load: '..dict) end
        UseParticleFxAssetNextCall(dict)
        local handle = StartParticleFxNonLoopedOnEntity(dict, ped, 0.0, 0.0, -0.9, 0.0, 0.0, 0.0, 1.0, false, false, false)
        print('VFX native result: '..tostring(handle))
        Wait(5000)
        RemoveNamedPtfxAsset(dict)
    end)
    cleanup()
    busy = false
    if not ok then print('VFX preview: '..tostring(err)) end
end, false)
AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then cleanup() end
end)
`;
 const readme='Experimental Legacy YPT. RageKit readback verified; game shader/native runtime not verified. Do not deploy in production. In an isolated development server: place folder in resources, setr vfx_preview_enabled 1, ensure '+n+'_preview, use /vfxpreview to create a temporary local mp_m_freemode_01 ped and attach the effect. No Qbox/QBCore dependencies. No teleport or owner permissions implemented.\n';
 download(zip([[folder+'stream/'+n+'.ypt',bytes],[folder+'fxmanifest.lua',manifest],[folder+'client.lua',lua],[folder+'README.txt',readme],[folder+'project.json',JSON.stringify(project(),null,2)]]),n+'_preview.zip','application/zip');};
 id('saveProject').onclick=()=>download(JSON.stringify(project(),null,2),'vfx-project.json','application/json');
 id('openProject').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>100000)throw Error('Project too large');const v=JSON.parse(await f.text());if(v.format!=='fivem-vfx-project-v1'||!Array.isArray(v.layers)||v.layers.length<1||v.layers.length>8||!Number.isFinite(v.duration)||v.duration<.1||v.duration>4||!/^[a-z0-9_]{1,48}$/.test(v.name))throw Error('Format proiect invalid');const next=v.layers.map(l=>{let o=fresh();for(const [key,,min,max] of schema){if(!Number.isFinite(l[key])||l[key]<min||l[key]>max)throw Error('Valori layer invalide');o[key]=l[key]}for(const key of ['color','color2']){if(!/^#[0-9a-f]{6}$/i.test(l[key]))throw Error('Culoare invalidă');o[key]=l[key]}o.enabled=l.enabled!==false;return o});layers=next;chosen=0;id('creatorName').value=v.name;id('creatorDuration').value=v.duration;render();build()}catch(e){setReport(e.message)}finally{e.target.value=''}};
 id('addLayer').onclick=()=>{if(layers.length<8){layers.push(fresh(layers.length%3));chosen=layers.length-1;render();markDirty()}};
 id('buildEffect').onclick=build;id('creatorName').onchange=id('creatorDuration').onchange=markDirty;render();if(module)build();else window.addEventListener('ragekit-ready',build,{once:true});
})();
