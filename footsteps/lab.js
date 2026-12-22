'use strict';
// Browser rig uses the open reference GLB and shared contact/quad/fade implementation.
// It is a deterministic engine test scene, not an emulator of Rockstar's skeleton.
(async function(){
 const $=s=>document.getElementById(s),core=window.FiveMFootTrail,M=core.math;
 const stage=$('stage'),trail=new core.Trail(),simStep=1/120,duration=15;
 let actor,meshParts=[],floor,slots=[],ready=false;
 let gait='walk',grade=0,mode='follow',playing=true,stopAt=6.4,t=0,simTime=0;
 let frame0=performance.now(),frameCount=0,fpsTime=frame0,yaw=.20,zoom=1,drag=null;
 const sim={mode:'native',avatar:true,nativeBlink:false,grid:false,env:'night'};
 const speed=()=>gait==='run'?2.4:1.28,period=()=>gait==='run'?.64:.94;
 const yRoot=time=>speed()*Math.min(time,stopAt);
 const normal=()=>M.unit([0,-grade,1]);
 const foot=(side,time)=>{
  const p=period(),v=speed(),sideX=side==='L'?-0.135:0.135,shift=side==='L'?0:.5;
  const phase=time/p+shift,cycle=Math.floor(phase),u=phase-cycle,base=(cycle-shift)*p;
  const lead=.29*p*v,old=v*base+lead;
  let y=old,lift=0;
  if(u>.58){let k=(u-.58)/.42;y=old+v*p*M.smooth(0,1,k);lift=(gait==='run'?.30:.23)*Math.sin(Math.PI*k);}
  if(stopAt<=.0001)return {x:sideX,y:0,lift:0};
  if(time>=stopAt){const dt=time-stopAt,q=M.smooth(0,.35,dt);const prev=foot(side,Math.max(0,stopAt-.0001));y=prev.y+(yRoot(time)-prev.y)*q;lift=prev.lift*(1-q);}
  return {x:sideX,y,lift};
 };
 function runSample(time){
  if(time>=stopAt){trail.resetFeet();return;}
  for(const side of ['L','R']){
   const f=foot(side,time);
   trail.observe(side,{hit:true,pos:[f.x,f.y+.045,grade*(f.y+.045)],normal:normal(),forward:[0,1,grade],height:f.lift+.035,moving:true},time);
  }
  trail.expire(time);
 }
 function simulate(to){
  if(to<simTime-.0001){trail.clear();simTime=0;runSample(0);}
  while(simTime+simStep<=to+1e-8){simTime+=simStep;runSample(simTime);}
  trail.expire(to);t=to;
 }
 function reset(){trail.clear();t=simTime=0;runSample(0);playing=true;$('pause').textContent='Pauză';}
 function seek(ms){playing=false;$('pause').textContent='Continuă';simulate(ms/1000);}
 // Soft procedural deformation of the licensed static GLB reference; keeps feet anchored
 // to the exact synthetic contacts passed into the shared core.
 function pose(){
  const y=yRoot(t),a=foot('L',t),b=foot('R',t),moving=t<stopAt+.35;
  actor.position.set(0,grade*y,-y);actor.rotation.y=Math.PI;
  for(const p of meshParts){
   const arr=p.attr.array,base=p.base;
   for(let i=0;i<arr.length;i+=3){
    const x=base[i],rawY=base[i+1],z=base[i+2],h=rawY-p.minY;
    const f=x>0?a:b;
    let zz=z,yy=rawY;
    if(h<.98){
     const w=1-M.smooth(.17,.98,h);
     zz+=(f.y-y)*w;
     yy+=(f.lift+grade*(f.y-y))*w+.035*f.lift*Math.sin(Math.PI*w);
    }
    // Subtle opposite arm swing while walking; no change to the original texture.
    if(h>.77&&h<1.46&&Math.abs(x)>.21){
     const w=M.smooth(.21,.30,Math.abs(x))*(1-M.smooth(1.05,1.46,h));
     zz+=-(f.y-y)*.34*w;
    }
    arr[i]=x;arr[i+1]=yy;arr[i+2]=zz;
   }
   p.attr.needsUpdate=true;p.mesh.geometry.computeVertexNormals();
  }
 }
 function updateQuad(mesh,p,isHeat){
  const pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,tex=core.uv(p.side),offset=isHeat?.002:0;
  p.quad.forEach((v,i)=>{const a=M.add(v,M.mul(p.normal,offset));pos.setXYZ(i,a[0],a[2],-a[1]);uv.setXY(i,tex[i][0],tex[i][1]);});
  pos.needsUpdate=true;uv.needsUpdate=true;
  mesh.material.opacity=isHeat?p.heat:p.scorch;
  mesh.material.color.setRGB(...(isHeat?p.tint:[1,1,1]));
  mesh.visible=mesh.material.opacity>.005;
 }
 function render(){
  if(!ready)return;
  pose();
  const frame=trail.frame(t);
  for(let i=0;i<slots.length;i++){
   const sl=slots[i],p=frame[i];
   if(!p){sl.hot.visible=sl.scorch.visible=false;continue;}
   updateQuad(sl.scorch,p,false);updateQuad(sl.hot,p,true);
  }
  const d=yRoot(t),z=grade*d;
  let eye,target;
  if(mode==='overhead'){eye=[.5,d-2.7,z+zoom*7.0];target=[0,d-2.0,z+.1];}
  else {const dx=2.8+Math.sin(yaw)*2.1,dy=-5.4-Math.cos(yaw)*.6;eye=[dx*zoom,d+dy*zoom,z+4.4*zoom];target=[0,d-1.6,z+.57];}
  RealScene.render({eye,target,s:sim,particles:[],atlas:{},textures:new Map(),requestTexture(){}});
  $('activeCount').textContent=frame.length;$('counter').textContent=frame.length+' / 10 URME';$('contacts').textContent=trail.serial;
  $('state').textContent=t<stopAt?(gait==='run'?'Alergare':'Mers'):(frame.length?'Răcire':'Oprit');
  $('time').textContent=t.toFixed(2)+' s';$('seek').value=Math.round(t*1000);
 }
 function loop(now){
  const dt=Math.min(.10,Math.max(0,(now-frame0)/1000));frame0=now;
  if(ready){if(playing){let next=t+dt*Number($('speed').value);if(next>=duration){if($('loop').checked){reset();next=0;}else{next=duration;playing=false;$('pause').textContent='Continuă';}}simulate(next);}
   render();frameCount++;if(now-fpsTime>750){$('fps').textContent=Math.round(frameCount*1000/(now-fpsTime));frameCount=0;fpsTime=now;}}
  requestAnimationFrame(loop);
 }
 function setGait(v){gait=v;stopAt=6.4;reset();$('walk').classList.toggle('picked',v==='walk');$('run').classList.toggle('picked',v==='run');}
 $('walk').onclick=()=>setGait('walk');$('run').onclick=()=>setGait('run');$('restart').onclick=()=>{stopAt=6.4;reset();};$('pause').onclick=()=>{playing=!playing;$('pause').textContent=playing?'Pauză':'Continuă';};$('stop').onclick=()=>{if(t<stopAt){stopAt=t;playing=true;$('pause').textContent='Pauză';}};
 $('seek').oninput=e=>seek(Number(e.target.value));document.querySelectorAll('[data-seek]').forEach(x=>x.onclick=()=>seek(+x.dataset.seek));
 $('terrain').onchange=e=>{grade=Number(e.target.value);if(floor)floor.rotation.x=Math.atan(grade);$('groundTag').textContent=grade?'RAMPĂ 12%':'ASFALT';stopAt=6.4;reset();};
 $('lighting').onchange=e=>sim.env=e.target.value;
 function camera(v){mode=v;$('follow').classList.toggle('picked',v==='follow');$('overhead').classList.toggle('picked',v==='overhead');}
 $('follow').onclick=()=>camera('follow');$('overhead').onclick=()=>camera('overhead');
 stage.addEventListener('pointerdown',e=>{drag={x:e.clientX,yaw};stage.setPointerCapture(e.pointerId);});stage.addEventListener('pointermove',e=>{if(drag)yaw=drag.yaw+(e.clientX-drag.x)*.007;});stage.addEventListener('pointerup',()=>drag=null);stage.addEventListener('pointercancel',()=>drag=null);
 stage.addEventListener('wheel',e=>{e.preventDefault();zoom=M.clamp(zoom*Math.exp(e.deltaY*.001),.64,1.65);},{passive:false});
 try{
  RealScene.init();const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error('Asset missing: '+path);return await r.arrayBuffer()};
  const [model,scene]=await Promise.all([get('../v18/assets/reference-male.glb').then(RealScene.load),get('assets/trail-scene.glb').then(RealScene.load)]);
  const ped=RealScene.prepareReference(model.root);actor=RealScene.makeGroup();actor.add(ped);RealScene.replacePed(actor);
  ped.traverse(m=>{if(!m.isMesh)return;m.geometry=m.geometry.clone();let attr=m.geometry.attributes.position,base=attr.array.slice();let minY=Infinity;for(let i=1;i<base.length;i+=3)minY=Math.min(minY,base[i]);meshParts.push({mesh:m,attr,base,minY});m.frustumCulled=false;});
  let hotTemplate,scorchTemplate;scene.root.traverse(m=>{if(!m.isMesh)return;if(m.name==='Asphalt')floor=m;else if(m.name==='Heat')hotTemplate=m;else if(m.name==='Scorch')scorchTemplate=m;});
  if(!floor||!hotTemplate||!scorchTemplate)throw Error('Materiale/mesh-uri de test lipsă.');
  const world=RealScene.makeGroup();world.add(floor);
  function clone(template){let m=template.clone();m.geometry=template.geometry.clone();m.geometry.setIndex([0,1,2,0,2,3]);m.material=template.material.clone();m.material.transparent=true;m.material.depthWrite=false;m.material.toneMapped=false;m.frustumCulled=false;m.visible=false;return m;}
  for(let i=0;i<core.CONFIG.limit;i++){
   const scorch=clone(scorchTemplate),hot=clone(hotTemplate);scorch.renderOrder=10+(10-i)*2;hot.renderOrder=scorch.renderOrder+1;world.add(scorch,hot);slots.push({scorch,hot});
  }
  RealScene.replaceWorld(world);ready=true;$('loading').hidden=true;$('testState').textContent='Cod comun browser / native · 10 sloturi fixe';reset();requestAnimationFrame(loop);
 }catch(e){$('loading').textContent='Eroare de inițializare: '+e.message;console.error(e);}
})();
