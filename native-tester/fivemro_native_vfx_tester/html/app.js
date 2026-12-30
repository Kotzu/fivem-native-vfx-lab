'use strict';
const $=id=>document.getElementById(id);
let catalog={effects:[],bones:[]}, selected=null, category='all', lastStatus='Ready.', pendingSelection=null;
const cats=[['all','All'],['blink','Blink'],['reward','Reward'],['heal','Heal'],['trail','Trails'],['cloak','Predator']];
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
  const trail=selected.category==='trail',cloak=selected.engine==='predator';
  $('controls').hidden=trail||cloak;$('trailTip').hidden=!trail;$('trailProfile').hidden=selected.version!=='v3'&&!selected.style;
  $('predatorControls').hidden=!cloak;
  $('trailInfo').textContent=selected.style==='kinetic'?'Micro-aură auriu-cyan pe umeri și brațe, ceață la glezne și urme anatomice. Play & hide, apoi mergi. Contur aproximat pe oase.':'Trail follows both feet while walking. The last 10 steps fade naturally. Use Play & hide, then move.';
  $('presetIO').hidden=cloak;
  $('play').textContent=cloak?'Activează':'▶ Play';$('playHide').textContent=cloak?'Activează și închide':'Play & hide';$('stop').textContent=cloak?'Dezactivează':'■ Stop';
  $('detectedShoe').hidden=selected.version!=='v3'&&!selected.style;
  $('play').disabled=false;$('playHide').disabled=false;
  $('nativeState').textContent=cloak?'NATIVE · alpha + PTFX':selected.style==='kinetic'?'NATIVE · bones + footsteps':trail?'NATIVE · foot contact':selected.clip?'NATIVE · 60 Hz timeline':'NATIVE · procedural';
  $('nativeState').style.color='#83f5a8';
  $('phaseRow').hidden=trail||selected.rules?.length!==2;
  $('spreadRow').hidden=trail||selected.category!=='blink'||$('bone').value!=='body'||selected.rules?.length!==2;
  $('repeatRow').hidden=!$('loop').checked;
  const b=catalog.bones.find(x=>x.id===$('bone').value);
  $('boneHint').textContent=b?.bones.length?b.bones.map(n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0')).join(' · '):'Centered at ped model bounds (ground level).';
  $('scaleValue').textContent=Number($('scale').value).toFixed(2)+'×';
  $('spreadValue').textContent=Number($('spread').value).toFixed(1)+' m';
}
function choose(e){
  selected=e;$('selectedName').textContent=e.label;$('asset').textContent=e.resource||e.id;
  $('bone').value=e.bone;$('phase').value='sequence';$('spread').value='0';options();list();
}
function reset(){for(const id of ['x','y','z'])$(id).value='0';$('scale').value='1';$('spread').value='0';options();}
function preset(){
 const b=catalog.bones.find(x=>x.id===$('bone').value);
 return {format:'fivem-ro-vfxlab-v2',id:selected.id,engine:selected.engine,phase:$('phase').value,bones:b?.bones.length?b.bones:[null],offset:['x','y','z'].map(k=>Number($(k).value)),scale:Number($('scale').value),spread:Number($('spread').value),profile:$('profile').value,cloakProfile:$('cloakProfile').value,previewOnly:true};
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
  if(['adaptive','ghost'].includes(c.cloakProfile))$('cloakProfile').value=c.cloakProfile;
  options();status('Preset imported. Nothing played or loaded.','ok');
 }catch(e){status('Import: '+e.message,'error');}
};
async function rpc(name,data={}){
  if(typeof GetParentResourceName!=='function'){status('This panel requires the real FiveM client.','error');return;}
  try{const response=await fetch('https://'+GetParentResourceName()+'/'+name,{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify(data)});const result=await response.json();if(!result.ok)status(result.error||'Call failed','error');return result;}catch(e){status('NUI callback failed: '+e.message,'error');}
}
async function play(hide){
  if(!selected)return;
  status('Requesting '+selected.label+'…');
  await rpc('play',{id:selected.id,bone:$('bone').value,scale:Number($('scale').value),x:Number($('x').value),y:Number($('y').value),z:Number($('z').value),phase:$('phase').value,spread:Number($('spread').value),loop:$('loop').checked,interval:Number($('interval').value),light:$('light').checked,hide,profile:$('profile').value,cloakProfile:$('cloakProfile').value});
}
$('query').oninput=list;$('reset').onclick=reset;$('play').onclick=()=>play(false);$('playHide').onclick=()=>play(true);$('stop').onclick=()=>rpc('stop');$('hide').onclick=()=>rpc('hide');
for(const id of ['bone','scale','spread','loop'])$(id).oninput=options;
document.addEventListener('keydown',e=>{if(e.key==='Escape')rpc('hide');});
function selectRequested(id){if(!id)return;pendingSelection=id;const e=catalog.effects.find(e=>e.id===id);if(e){category=e.category;$('query').value='';choose(e);pendingSelection=null;}}
window.addEventListener('message',({data:m})=>{if(m?.type==='open'){setVisible(true);selectRequested(m.selectedEffect);}else if(m?.type==='close')setVisible(false);else if(m?.type==='status')status(m.message,m.kind);else if(m?.type==='predatorState'){$('predatorState').textContent=m.active?'Activ':m.armed?'Reactivare în '+m.cooldown+' s':m.allowed?'Inactiv':'Acces: command.vfxlab sau fivemro.predator';}else if(m?.type==='emberShoe'){$('detectedShoe').textContent=m.label+' → '+m.profileLabel+(m.source==='unknown'||m.source==='unclassified'?' · pattern neutru':'');}});
(async()=>{try{catalog=await(await fetch('catalog.json')).json();for(const b of catalog.bones){const o=document.createElement('option');o.value=b.id;o.textContent=b.label;$('bone').append(o);}for(const [id,label] of cats){const b=document.createElement('button');b.textContent=label;b.dataset.cat=id;b.onclick=()=>{category=id;$('query').value='';const first=catalog.effects.find(e=>id==='all'||e.category===id);if(first)choose(first);else list();};$('categories').append(b);}choose(catalog.effects[0]);selectRequested(pendingSelection);if(typeof GetParentResourceName==='function'){const result=await rpc('ready');if(result?.ok){setVisible(result.opened===true);selectRequested(result.selectedEffect);options();}}}catch(e){status('Catalog unavailable: '+e.message,'error');}})();
