'use strict';
// The published catalogue is immutable source data; personal edits remain local.
(()=>{
 const el=id=>document.getElementById(id),api=window.VFXCreator,base=new URL('library/',document.currentScript.src),root=new URL('../../',base);
 const safeStorage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
 const store=window.VFXLibraryStore.create(safeStorage,api.validate);
 let published=[],ready=false,filter='all',busy=false;
 const status=el('libraryStatus');
 function report(text,type=''){status.textContent=text;status.className='library-status '+type;el('studioLibraryStatus').textContent=text;el('studioLibraryStatus').className='hint '+(type==='failed'?'lib-error':'');}
 const node=(name,cls,txt)=>{const n=document.createElement(name);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const btn=(text,handler,cls='secondary')=>{let b=node('button',cls,text);b.type='button';b.onclick=handler;return b};
 const anchor=(text,url,opts={})=>{let a=node('a',opts.cls||'',text);a.href=url;if(opts.download)a.download=opts.download;else{a.target='_blank';a.rel='noopener'}return a};
 const release=e=>new URL(e.release+'/',root),localUrl=e=>new URL(e,base);
 function tags(e){const div=node('div','lib-tags');for(const tag of e)div.append(node('span','lib-tag',tag));return div;}
 function date(s){try{return new Date(s).toLocaleString('ro-RO',{dateStyle:'short',timeStyle:'short'})}catch{return ''}}
 function meta(parts){let div=node('div','lib-meta');for(const part of parts.filter(Boolean))div.append(node('span','',part));return div}
 function loadGraph(graph,title){window.showWorkspace('vfx');api.load(graph,{title});window.scrollTo(0,0);}
 async function openPublished(e){
  try{report('Se încarcă '+e.title+'…');const r=await fetch(localUrl(e.project));if(!r.ok)throw Error('Proiectul nu poate fi încărcat');const graph=await r.json();loadGraph(graph,e.title+' · '+e.subtitle);report(e.title+' deschis ca proiect editabil. Originalul rămâne în arhivă.','ok');}
  catch(err){window.showWorkspace('library');report(err.message,'failed')}
 }
 function publishedCard(e){
  const card=node('article','lib-card'+(e.latest?' latest':'')),media=node('div','lib-card-media'),img=node('img');
  img.src=localUrl(e.thumb);img.alt='Cadru din efectul '+e.title+' · '+e.subtitle;img.loading='lazy';media.append(img,node('span','lib-version',e.version.toUpperCase()));
  if(e.latest)media.append(node('span','lib-latest','CEA MAI NOUĂ'));
  const body=node('div','lib-card-body'),head=node('div','lib-card-title'),title=node('div');title.append(node('h3','',e.title),node('p','',e.subtitle));head.append(title);
  body.append(head,node('p','lib-card-desc',e.desc),tags(e.tags),meta([e.layers+' emitters',e.playback==='heal'?'Self heal':e.playback==='reward'?'Reward · fără blink':e.ms?e.ms+' ms blink':'YPT original',Math.round(e.bytes/1024)+' KB']));
  const actions=node('div','lib-card-actions'),foot=node('div','lib-card-foot');
  // Original releases stay immutable and use their own original inspector/compiler.
  actions.append(anchor('Previzualizează',['reward','heal'].includes(e.playback)?new URL('?effect='+encodeURIComponent(e.id),release(e)):release(e),{cls:'lib-open'}));
  if(e.edit)actions.append(btn(e.migrated?'Editează copie*':'Editează copie',()=>openPublished(e)));
  foot.append(anchor('YPT original',new URL(e.ypt,release(e)),{download:e.ypt}));
  if(e.zip)foot.append(anchor('Resource ZIP',new URL(e.zip,release(e)),{download:e.zip}));
  if(e.project)foot.append(anchor('Proiect JSON',localUrl(e.project),{download:e.id+'.json'}));
  if(e.migrated)foot.append(node('span','warning','*Migrat în editorul nou; originalul este separat.'));
  else if(e.legacy)foot.append(node('span','warning','Editor original inclus.'));
  body.append(actions,foot);card.append(media,body);return card;
 }
 function localCard(e){
  const card=node('article','lib-card'),media=node('div','lib-card-media lib-media-local','Proiect editabil');
  media.append(node('span','lib-version','LOCAL'));
  const body=node('div','lib-card-body'),head=node('div','lib-card-title'),title=node('div');
  title.append(node('h3','',e.title),node('p','',e.project.name));head.append(title);
  const description='Salvat '+date(e.createdAt)+'. Copia rămâne independentă de efectele publicate.';
  body.append(head,node('p','lib-card-desc',description),tags(['Proiect personal']),meta([e.project.layers.length+' layere',e.project.playback==='heal'?'Self heal · 2 impulsuri':e.project.playback==='reward'?'Reward · 2 impulsuri':e.project.blink.enabled?Math.round(e.project.blink.delay*1000)+' ms blink':'Fără blink']));
  const actions=node('div','lib-card-actions');actions.append(btn('Deschide în Studio',()=>{try{loadGraph(e.project,e.title);report('Proiect local deschis. Salvează o nouă copie pentru orice modificări.','ok')}catch(err){report(err.message,'failed')}},'primary'),btn('Export JSON',()=>api.download(JSON.stringify(e.project,null,2),e.project.name+'.json','application/json')));
  body.append(actions);card.append(media,body);return card;
 }
 function render(){
  const local=store.list(),q=el('librarySearch').value.trim().toLocaleLowerCase('ro-RO');
  const match=parts=>!q||parts.join(' ').toLocaleLowerCase('ro-RO').includes(q);
  const publicCards=filter!=='local'?published.filter(e=>match([e.title,e.subtitle,e.version,e.desc,...e.tags])).map(publishedCard):[];
  const localCards=filter!=='published'?local.filter(e=>match([e.title,e.project.name,'local proiect personal'])).map(localCard):[];
  el('libraryTotal').textContent=ready?String(published.length+local.length):'—';el('publishedTotal').textContent=ready?String(published.length):'—';el('localTotal').textContent=String(local.length);
  el('libraryGrid').replaceChildren(...publicCards,...localCards);el('libraryEmpty').hidden=!ready||publicCards.length+localCards.length>0;
  for(const b of document.querySelectorAll('[data-lib-filter]')){b.classList.toggle('selected',b.dataset.libFilter===filter);b.setAttribute('aria-pressed',String(b.dataset.libFilter===filter));}
  el('backupLocal').disabled=local.length===0;el('downloadLibrary').disabled=!ready||busy;el('saveCurrentToLibrary').disabled=!!store.error();el('saveToLibrary').disabled=!!store.error();
 }
 function saveCurrent(fromStudio=false){
  try{const graph=api.snapshot();const title=graph.name.replaceAll('_',' ');
   const saved=store.save(graph,title);filter='local';el('librarySearch').value='';render();report('Salvat ca proiect local nou: '+saved.title+'. Copiile precedente nu au fost modificate.','ok');if(fromStudio)el('studioLibraryStatus').textContent='Salvat ca proiect local nou. Îl găsești în Bibliotecă VFX → Proiectele mele.';}
  catch(err){report(err.message,'failed')}
 }
 el('saveToLibrary').onclick=()=>saveCurrent(true);
 el('saveCurrentToLibrary').onclick=()=>saveCurrent();
 el('librarySearch').oninput=render;for(const b of document.querySelectorAll('[data-lib-filter]'))b.onclick=()=>{filter=b.dataset.libFilter;render()};
 el('openStudio').onclick=()=>window.showWorkspace('vfx');el('openDemoArchive').href=new URL('v3/',root);el('openFirstArchive').href=new URL('v4/',root);
 el('openAtlasMode').onclick=()=>{window.showWorkspace('vfx');setMode('blink');el('mode').value='blink';el('atlasControls').scrollIntoView({block:'center'});};
 el('backupLocal').onclick=()=>api.download(JSON.stringify(store.backup(),null,2),'fivemro-vfx-projects-backup.json','application/json');
 el('libraryImport').onchange=async ev=>{try{const file=ev.target.files[0];if(!file)return;if(file.size>4_000_000)throw Error('Fișierul depășește 4 MB');const data=JSON.parse(await file.text());let amount=store.merge(data);filter='local';el('librarySearch').value='';render();report(amount?amount+' proiect(e) importat(e), fără suprascriere.':'Proiectele din backup există deja.','ok')}catch(err){report(err.message,'failed')}finally{ev.target.value=''}};
 async function asset(url){const response=await fetch(url);if(!response.ok)throw Error('Fișier indisponibil: '+url.pathname);return new Uint8Array(await response.arrayBuffer());}
 el('downloadLibrary').onclick=async()=>{
  if(!ready||busy)return;busy=true;render();report('Pregătesc arhiva cu fișierele originale…');
  try{
   const files=[['catalog.json',JSON.stringify({format:'fivem-vfx-catalog-v1',items:published},null,2)],['README.txt','FiveM.ro VFX Library. Original published assets; Legacy YPT readback, not native GTA runtime validation. Each version is independent. Use resource ZIP only on an isolated development server. Legacy V1 versions use their original editors. local-projects.json contains browser-local copies.\n'],['local-projects.json',JSON.stringify(store.backup(),null,2)]];
   for(const e of published){
    const dir='published/'+e.id+'/',binary=await asset(new URL(e.ypt,release(e)));if(binary.length!==e.bytes)throw Error('Dimensiune diferită pentru '+e.title);
    if(e.sha256&&globalThis.crypto?.subtle){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',binary)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==e.sha256)throw Error('Integritate invalidă: '+e.title);}
    files.push([dir+e.ypt,binary]);if(e.project)files.push([dir+'project.json',await asset(localUrl(e.project))]);if(e.zip)files.push([dir+e.zip,await asset(new URL(e.zip,release(e)))]);
   }
   api.download(api.zip(files),'fivemro-vfx-library.zip','application/zip');report('Arhiva a fost pregătită: '+published.length+' versiuni originale și '+store.list().length+' proiecte locale.','ok');
  }catch(err){report(err.message,'failed')}finally{busy=false;render()}
 };
 window.addEventListener('vfx-library-open',render);
 async function init(){
  const mode=new URL(location.href).searchParams.get('view');window.showWorkspace(mode==='studio'?'vfx':'library');
  try{const response=await fetch(localUrl('catalog.json'));if(!response.ok)throw Error('Catalogul nu este disponibil.');const data=await response.json();if(data.format!=='fivem-vfx-catalog-v1'||!Array.isArray(data.items))throw Error('Format catalog invalid.');published=data.items;ready=true;render();report(store.error()||published.length+' efecte / versiuni publicate · originale păstrate în GitHub.',store.error()?'failed':'');const effect=new URL(location.href).searchParams.get('effect');const selected=published.find(e=>e.id===effect&&e.project);if(selected)await openPublished(selected);}catch(err){report(err.message,'failed');render();}
 }
 init();
})();
