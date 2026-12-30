'use strict';
(async()=>{
 const status=document.getElementById('status'),progress=document.getElementById('progress'),link=document.getElementById('download');
 try{
  const response=await fetch('download-v3.6.json');if(!response.ok)throw Error('Arhiva nu este disponibilă momentan.');const meta=await response.json();
  let bytes=0;
  const buffers=await Promise.all(meta.parts.map(async name=>{
   if(!/^fivemro-native-vfx-lab-v3\.6\.zip\.\d{3}$/.test(name))throw Error('Manifest invalid.');
   const r=await fetch(name);if(!r.ok)throw Error('Descărcarea a fost întreruptă.');const b=await r.arrayBuffer();bytes+=b.byteLength;progress.value=bytes/meta.size*90;return b;
  }));
  const data=new Uint8Array(meta.size);let offset=0;
  for(const b of buffers){data.set(new Uint8Array(b),offset);offset+=b.byteLength;}
  if(offset!==meta.size)throw Error('Arhiva este incompletă.');
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  const sha=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('');if(sha!==meta.sha256)throw Error('Verificarea arhivei a eșuat.');
  const url=URL.createObjectURL(new Blob([data],{type:'application/zip'}));link.href=url;link.download=meta.name;link.hidden=false;progress.value=100;status.textContent='Arhiva este gata. Dacă descărcarea nu a început, apasă butonul.';link.click();
  window.addEventListener('pagehide',()=>URL.revokeObjectURL(url),{once:true});
 }catch(error){status.textContent=error.message+' Reîncarcă pagina pentru a încerca din nou.';progress.hidden=true;}
})();
