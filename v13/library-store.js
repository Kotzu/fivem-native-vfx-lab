'use strict';
// Personal project snapshots are never published automatically. Atomic local writes only.
(function(root,factory){const api=factory();if(typeof module==='object'&&module&&module.exports)module.exports=api;else root.VFXLibraryStore=api})(typeof window==='undefined'?globalThis:window,()=>{
 const FORMAT='fivem-vfx-local-library-v1',KEY='fivemro-vfx-library-v1',MAX=128,MAX_BYTES=2_000_000;
 const newId=()=>typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const clone=x=>JSON.parse(JSON.stringify(x));
 function create(storage,validate){
  let entries=[],readError='';
  const clean=(entry)=>{if(!entry||typeof entry!=='object')throw Error('Intrare invalidă');const project=validate(entry.project);
   const id=typeof entry.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(entry.id)?entry.id:newId();
   const title=typeof entry.title==='string'&&entry.title.trim()?entry.title.trim().slice(0,100):project.name;
   const createdAt=typeof entry.createdAt==='string'&&Number.isFinite(Date.parse(entry.createdAt))?new Date(entry.createdAt).toISOString():new Date().toISOString();
   return {id,title,createdAt,project};
  };
  function parse(data){if(!data||data.format!==FORMAT||!Array.isArray(data.entries)||data.entries.length>MAX)throw Error('Backup de bibliotecă invalid');
   const out=data.entries.map(clean);if(new Set(out.map(e=>e.id)).size!==out.length)throw Error('ID-uri duplicate în backup');return out;
  }
  try{const raw=storage.getItem(KEY);if(raw){if(raw.length>MAX_BYTES)throw Error('Biblioteca depășește limita');entries=parse(JSON.parse(raw));}}catch(e){readError='Stocarea locală nu este disponibilă sau conține date invalide. Datele existente nu au fost modificate. '+e.message;}
  function commit(next){
   if(readError)throw Error(readError);if(next.length>MAX)throw Error('Limita de '+MAX+' proiecte a fost atinsă. Exportă un backup înainte de o nouă colecție.');
   const raw=JSON.stringify({format:FORMAT,entries:next});if(raw.length>MAX_BYTES)throw Error('Biblioteca este prea mare pentru salvarea locală.');
   storage.setItem(KEY,raw);entries=next;
  }
  function save(raw,title){const project=validate(raw);const entry=clean({id:newId(),title,createdAt:new Date().toISOString(),project});commit([entry,...entries]);return clone(entry);}
  function merge(data){
   const incoming=data?.format===FORMAT?parse(data):[clean({id:newId(),project:validate(data),createdAt:new Date().toISOString()})];const next=[...entries];let count=0;
   for(let entry of incoming){
    const same=next.find(e=>e.id===entry.id);
    if(same){if(JSON.stringify(same.project)===JSON.stringify(entry.project)&&same.title===entry.title)continue;entry={...entry,id:newId()};}
    next.push(entry);count++;
   }
   next.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));if(count)commit(next);return count;
  }
  return Object.freeze({list:()=>clone(entries),save,merge,backup:()=>({format:FORMAT,exportedAt:new Date().toISOString(),entries:clone(entries)}),error:()=>readError});
 }
 return {create,FORMAT,KEY,MAX,MAX_BYTES};
});
