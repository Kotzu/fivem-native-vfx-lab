'use strict';
const $=id=>document.getElementById(id);
let catalog={effects:[],bones:[]}, selected=null, category='all', lastStatus='Ready.';
const cats=[['all','All'],['blink','Blink'],['reward','Reward'],['heal','Heal'],['trail','Trails']];
function setVisible(visible){document.documentElement.classList.toggle('nui-open',visible);$('lab').hidden=!visible;}
function status(message,kind='info'){$('status').textContent=message;$('status').dataset.kind=kind;lastStatus=message;}
function list(){
  const q=$('query').value.toLowerCase().trim();
  $('effects').replaceChildren();
  for(const e of catalog.effects.filter(e=>(category==='all'||e.category===category)&&(!q||(e.label+' '+e.id).toLowerCase().includes(q)))){
    const b=document.createElement('button');b.textContent=e.label;b.classList.toggle('active',selected?.id===e.id);b.setAttribute('aria-pressed',String(selected?.id===e.id));b.onclick=()=>choose(e);$('effects').append(b);
  }
  if(!$('effects').children.length){const p=document.createElement('p');p.textContent='No matching effects';$('effects').append(p);}
  for(const b of $('categories').children)b.classList.toggle('active',b.dataset.cat===category);
}
function options(){
  if(!selected)return;
  const trail=selected.category==='trail';
  $('controls').hidden=trail;$('trailTip').hidden=!trail;
  $('phaseRow').hidden=trail||selected.rules?.length!==2;
  $('spreadRow').hidden=trail||selected.category!=='blink'||$('bone').value!=='body'||selected.rules?.length!==2;
  $('repeatRow').hidden=!$('loop').checked;
  const b=catalog.bones.find(x=>x.id===$('bone').value);
  $('boneHint').textContent=b?.bones.length?b.bones.map(n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0')).join(' · '):'Centered at ped model bounds (ground level).';
  $('scaleValue').textContent=Number($('scale').value).toFixed(2)+'×';
  $('spreadValue').textContent=Number($('spread').value).toFixed(1)+' m';
}
function choose(e){
  selected=e;$('selectedName').textContent=e.label;$('asset').textContent=e.dict||e.resource;
  $('bone').value=e.bone;$('phase').value='sequence';$('spread').value='0';options();list();
}
function reset(){for(const id of ['x','y','z'])$(id).value='0';$('scale').value='1';$('spread').value='0';options();}
async function rpc(name,data={}){
  if(typeof GetParentResourceName!=='function'){status('This panel requires the real FiveM client.','error');return;}
  try{const response=await fetch('https://'+GetParentResourceName()+'/'+name,{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify(data)});const result=await response.json();if(!result.ok)status(result.error||'Call failed','error');return result;}catch(e){status('NUI callback failed: '+e.message,'error');}
}
async function play(hide){
  if(!selected)return;
  status('Requesting '+selected.label+'…');
  await rpc('play',{id:selected.id,bone:$('bone').value,scale:Number($('scale').value),x:Number($('x').value),y:Number($('y').value),z:Number($('z').value),phase:$('phase').value,spread:Number($('spread').value),loop:$('loop').checked,interval:Number($('interval').value),light:$('light').checked,hide});
}
$('query').oninput=list;$('reset').onclick=reset;$('play').onclick=()=>play(false);$('playHide').onclick=()=>play(true);$('stop').onclick=()=>rpc('stop');$('hide').onclick=()=>rpc('hide');
for(const id of ['bone','scale','spread','loop'])$(id).oninput=options;
document.addEventListener('keydown',e=>{if(e.key==='Escape')rpc('hide');});
window.addEventListener('message',({data:m})=>{if(m?.type==='open')setVisible(true);else if(m?.type==='close')setVisible(false);else if(m?.type==='status')status(m.message,m.kind);});
(async()=>{try{catalog=await(await fetch('catalog.json')).json();for(const b of catalog.bones){const o=document.createElement('option');o.value=b.id;o.textContent=b.label;$('bone').append(o);}for(const [id,label] of cats){const b=document.createElement('button');b.textContent=label;b.dataset.cat=id;b.onclick=()=>{category=id;list();};$('categories').append(b);}choose(catalog.effects[0]);if(typeof GetParentResourceName==='function'){const result=await rpc('ready');if(result?.ok)setVisible(result.opened===true);}}catch(e){status('Catalog unavailable: '+e.message,'error');}})();
