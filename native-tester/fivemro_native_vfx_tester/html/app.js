'use strict';
const $=id=>document.getElementById(id);
let catalog={effects:[],bones:[]}, selected=null, category='all', lastStatus='Ready.',allowExperimental=false;
const cats=[['all','All'],['blink','Blink'],['reward','Reward'],['heal','Heal'],['trail','Trails']];
function setVisible(visible){document.documentElement.classList.toggle('nui-open',visible);$('lab').hidden=!visible;}
function status(message,kind='info'){$('status').textContent=message;$('status').dataset.kind=kind;lastStatus=message;}
function list(){
  const q=$('query').value.toLowerCase().trim();
  $('effects').replaceChildren();
  for(const e of catalog.effects.filter(e=>(category==='all'||e.category===category)&&(!q||(e.label+' '+e.id).toLowerCase().includes(q)))){
    const b=document.createElement('button');b.textContent=e.label+(e.engine==='ypt'?' · YPT':'');b.classList.toggle('active',selected?.id===e.id);b.setAttribute('aria-pressed',String(selected?.id===e.id));b.onclick=()=>choose(e);$('effects').append(b);
  }
  if(!$('effects').children.length){const p=document.createElement('p');p.textContent='No matching effects';$('effects').append(p);}
  for(const b of $('categories').children)b.classList.toggle('active',b.dataset.cat===category);
}
function options(){
  if(!selected)return;
  const trail=selected.category==='trail';
  $('controls').hidden=trail;$('trailTip').hidden=!trail;$('trailProfile').hidden=selected.version!=='v3';
  const ypt=selected.engine==='ypt',blocked=ypt&&(selected.nativeState==='archive'||selected.nativeState==='quarantined'||!allowExperimental||!$('ack').checked);
  $('play').disabled=blocked;$('playHide').disabled=blocked;
  $('experimental').hidden=!ypt||!allowExperimental||selected.nativeState==='archive';$('loadOnly').disabled=!$('ack').checked;
  $('nativeState').textContent=ypt?(selected.nativeState==='quarantined'?'QUARANTINED · reported crash; browser preview available':selected.nativeState==='archive'?'ARCHIVED · dictionary conflict':allowExperimental?'EXPERIMENTAL · isolated test only':'BROWSER ONLY · YPT disabled — choose a Native World Space preset'):'NATIVE WORLD SPACE · no custom YPT';
  $('nativeState').style.color=ypt?'#e7b56d':'#83f5a8';
  $('phaseRow').hidden=trail||selected.rules?.length!==2;
  $('spreadRow').hidden=trail||selected.category!=='blink'||$('bone').value!=='body'||selected.rules?.length!==2;
  $('repeatRow').hidden=!$('loop').checked;
  const b=catalog.bones.find(x=>x.id===$('bone').value);
  $('boneHint').textContent=b?.bones.length?b.bones.map(n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0')).join(' · '):'Centered at ped model bounds (ground level).';
  $('scaleValue').textContent=Number($('scale').value).toFixed(2)+'×';
  $('spreadValue').textContent=Number($('spread').value).toFixed(1)+' m';
}
function choose(e){
  selected=e;$('selectedName').textContent=e.label;$('asset').textContent=e.dict||e.resource||'Shared world renderer';$('ack').checked=false;
  $('bone').value=e.bone;$('phase').value='sequence';$('spread').value='0';options();list();
}
function reset(){for(const id of ['x','y','z'])$(id).value='0';$('scale').value='1';$('spread').value='0';options();}
function preset(){
 const b=catalog.bones.find(x=>x.id===$('bone').value);
 return {format:'fivem-ro-vfxlab-v2',id:selected.id,engine:selected.engine,phase:$('phase').value,bones:b?.bones.length?b.bones:[null],offset:['x','y','z'].map(k=>Number($(k).value)),scale:Number($('scale').value),spread:Number($('spread').value),profile:$('profile').value,previewOnly:true};
}
$('exportPreset').onclick=()=>{$('presetText').value=JSON.stringify(preset(),null,2);$('presetText').select();status('Preset JSON ready to copy.','ok');};
$('importPreset').onclick=()=>{
 try{
  const c=JSON.parse($('presetText').value),e=catalog.effects.find(e=>e.id===c.id);
  if(!e)throw Error('Effect ID missing from shared catalog');
  if(!Array.isArray(c.offset)||c.offset.length!==3||!c.offset.every(Number.isFinite)||!Array.isArray(c.bones))throw Error('Invalid preset fields');
  const ids=c.bones.filter(x=>x!==null),b=catalog.bones.find(b=>b.bones.length===ids.length&&b.bones.every(v=>ids.includes(v)));
  if(!b)throw Error('Bone group not in this native menu');
  choose(e);$('bone').value=b.id;
  for(let i=0;i<3;i++)$(['x','y','z'][i]).value=Math.max(-3,Math.min(3,c.offset[i]));
  $('scale').value=Math.max(.1,Math.min(4,Number(c.scale)||1));$('spread').value=Math.max(0,Math.min(10,Number(c.spread)||0));
  $('phase').value=['sequence','departure','arrival'].includes(c.phase)?c.phase:'sequence';
  if([...$('profile').options].some(o=>o.value===c.profile))$('profile').value=c.profile;
  options();status('Preset imported. Nothing played or loaded.','ok');
 }catch(e){status('Import: '+e.message,'error');}
};
async function rpc(name,data={}){
  if(typeof GetParentResourceName!=='function'){status('This panel requires the real FiveM client.','error');return;}
  try{const response=await fetch('https://'+GetParentResourceName()+'/'+name,{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify(data)});const result=await response.json();if(!result.ok)status(result.error||'Call failed','error');return result;}catch(e){status('NUI callback failed: '+e.message,'error');}
}
async function play(hide,loadOnly=false){
  if(!selected)return;
  status('Requesting '+selected.label+'…');
  await rpc('play',{id:selected.id,bone:$('bone').value,scale:Number($('scale').value),x:Number($('x').value),y:Number($('y').value),z:Number($('z').value),phase:$('phase').value,spread:Number($('spread').value),loop:$('loop').checked,interval:Number($('interval').value),light:$('light').checked,hide,profile:$('profile').value,loadOnly,confirmExperimental:$('ack').checked});
}
$('query').oninput=list;$('reset').onclick=reset;$('play').onclick=()=>play(false);$('playHide').onclick=()=>play(true);$('stop').onclick=()=>rpc('stop');$('loadOnly').onclick=()=>play(false,true);$('ack').onchange=options;$('hide').onclick=()=>rpc('hide');
for(const id of ['bone','scale','spread','loop'])$(id).oninput=options;
document.addEventListener('keydown',e=>{if(e.key==='Escape')rpc('hide');});
window.addEventListener('message',({data:m})=>{if(m?.type==='open')setVisible(true);else if(m?.type==='close')setVisible(false);else if(m?.type==='status')status(m.message,m.kind);});
(async()=>{try{catalog=await(await fetch('catalog.json')).json();for(const b of catalog.bones){const o=document.createElement('option');o.value=b.id;o.textContent=b.label;$('bone').append(o);}for(const [id,label] of cats){const b=document.createElement('button');b.textContent=label;b.dataset.cat=id;b.onclick=()=>{category=id;list();};$('categories').append(b);}choose(catalog.effects[0]);if(typeof GetParentResourceName==='function'){const result=await rpc('ready');if(result?.ok){allowExperimental=result.experimental===true;setVisible(result.opened===true);options();}}}catch(e){status('Catalog unavailable: '+e.message,'error');}})();
