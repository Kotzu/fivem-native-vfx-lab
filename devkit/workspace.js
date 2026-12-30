// Persistent workspace navigation. Switching context never hides unrelated settings.
export function createWorkspace({state}){
 const $=id=>document.getElementById(id),mobile=matchMedia('(max-width: 1050px)'),layout=document.querySelector('.layout');
 let view='scene';
 function updateNav(){
  const active={library:'libraryToggle',scene:'sceneToggle',inspector:'inspectorToggle',nui:'toggleNui'}[view];
  for(const id of ['libraryToggle','sceneToggle','inspectorToggle','toggleNui']){$(id).classList.toggle('active',id===active);$(id).setAttribute('aria-pressed',String(id===active));}
  for(const name of ['library','inspector'])$(name+'Toggle').setAttribute('aria-expanded',String(!mobile.matches||view===name));
  $('drawerShade').hidden=!mobile.matches||!['library','inspector'].includes(view);
 }
 function closeDrawers(){for(const name of ['library','inspector'])$(name+'Panel').classList.remove('drawer-open');view='scene';updateNav();}
 function stopNui(){$('nuiFrame').hidden=true;$('stopNui').hidden=true;}
 function closeNui(){$('nuiPanel').hidden=true;stopNui();view='scene';updateNav();}
 function showScene(){closeDrawers();closeNui();$('canvas').focus({preventScroll:true});}
 function openPanel(name){
  closeNui();closeDrawers();view=name;
  if(mobile.matches)$(name+'Panel').classList.add('drawer-open');
  else $(name+'Panel').classList.add('panel-highlight');
  updateNav();setTimeout(()=>$(name+'Panel').classList.remove('panel-highlight'),650);
  if(name==='library')$('search').focus({preventScroll:true});
 }
 function openNui(){closeDrawers();view='nui';$('nuiPanel').hidden=false;updateNav();}
 function previewNui(){closeDrawers();$('nuiPanel').hidden=true;view='scene';updateNav();$('stopNui').hidden=false;}
 function refresh(){
  const chosen=state.trailMode?'trailPanel':state.item?.engine==='cloak'?'cloakPanel':'attachmentPanel';
  document.querySelectorAll('[data-inspector]').forEach(s=>{s.hidden=s.dataset.inspector==='effect'&&s.id!==chosen;});
  $('inspectorTitle').textContent='Efect · personaj · scenă';
  const name=state.trailMode?$('trailTitle').textContent:$('activeEffect').textContent;
  if($('workspaceEffect').textContent!==name)$('workspaceEffect').textContent=name;
  $('workspaceMode').textContent=state.item?.engine==='cloak'&&!state.trailMode?'Cloak · preview browser':state.trailMode?'Efect continuu · mișcă personajul':'Efect cu timeline';
  document.querySelector('[data-pane="effect"]').setAttribute('aria-controls',chosen);
 }
 function setPane(pane){
  refresh();
  document.querySelectorAll('[data-pane]').forEach(b=>{b.classList.toggle('active',b.dataset.pane===pane);b.removeAttribute('aria-selected');});
 }
 function jump(pane){
  openPanel('inspector');setPane(pane);
  const target=pane==='effect'?document.querySelector('[data-inspector="effect"]:not([hidden])'):document.querySelector('[data-inspector="'+pane+'"]');
  if(target)requestAnimationFrame(()=>$('inspectorPanel').querySelector('.inspectorBody').scrollTo({top:target.offsetTop,behavior:'smooth'}));
 }
 for(const name of ['library','inspector']){
  $(name+'Toggle').onclick=()=>mobile.matches&&view===name?showScene():openPanel(name);
  $('close'+name[0].toUpperCase()+name.slice(1)).onclick=showScene;
 }
 $('sceneToggle').onclick=showScene;$('toggleNui').onclick=openNui;$('closeNui').onclick=closeNui;$('stopNui').onclick=stopNui;
 document.querySelectorAll('[data-pane]').forEach(b=>b.onclick=()=>jump(b.dataset.pane));
 $('drawerShade').onclick=showScene;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){showScene();return;}
  if(e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')){e.preventDefault();openPanel('library');}
 });
 const geometry=()=>{document.documentElement.style.setProperty('--workspace-top',Math.ceil(document.querySelector('.top').getBoundingClientRect().bottom+8)+'px');};
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(geometry);observer.observe(document.querySelector('.top'));observer.observe(document.querySelector('header'));}
 window.addEventListener('resize',geometry);geometry();
 mobile.addEventListener('change',()=>{layout.classList.remove('hide-library','hide-inspector');showScene();geometry();});
 new MutationObserver(refresh).observe($('activeEffect'),{childList:true,subtree:true});
 new MutationObserver(refresh).observe($('trailTitle'),{childList:true,subtree:true});
 new MutationObserver(()=>{$('stopNui').hidden=$('nuiFrame').hidden;}).observe($('nuiFrame'),{attributes:true,attributeFilter:['hidden']});
 layout.classList.remove('hide-library','hide-inspector');setPane('effect');updateNav();
 return {setPane,closeDrawers,openPanel,openNui,closeNui,stopNui,previewNui,refresh};
}
