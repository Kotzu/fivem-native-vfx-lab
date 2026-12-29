// World-space preview uses the same authored ground textures, deterministic emission and quad math as FiveM.
export function createTrailPreview(THREE,core,group){
 let trail=new core.Trail();const variants=new Map(),promises=new Map(),profileMaps=new Map();
 let enabled=false,variant='v2',error=null,profile='sport';
 const loader=new THREE.TextureLoader(),toGame=v=>[v.x,-v.z,v.y];
 const textures={v1:['scorch','heat'],v2:['ember-scorch-v2','ember-heat-v2','ember-smoke-v2','ember-spark-v2']};
 const namesV3=[...new Set([...Object.values(core.PROFILES).flatMap(p=>[p.scorch,p.heat]),'ember-smoke-v2','ember-spark-v2'])];
 textures.v3=namesV3;textures['v2.2']=textures.v2;
 function makeQuad(map,order,airborne=false){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(8),2));g.setIndex([0,1,2,0,2,3]);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,depthTest:true,side:THREE.DoubleSide,toneMapped:false}));
  m.visible=false;m.frustumCulled=false;m.renderOrder=order;m.userData.airborne=airborne;group.add(m);return m;
 }
 async function load(v=variant){
  if(!promises.has(v))promises.set(v,Promise.all(textures[v].map(name=>loader.loadAsync((v==='v3'?'../footsteps/v3/assets/':'../footsteps/assets/')+name+'.png'))).then(maps=>{
   maps.forEach(t=>{t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;});
   if(v==='v3')namesV3.forEach((name,i)=>profileMaps.set(name,maps[i]));
   const initial=v==='v3'?core.PROFILES.sport:null;
   const shade=v==='v3'?profileMaps.get(initial.scorch):maps[0],heat=v==='v3'?profileMaps.get(initial.heat):maps[1];
   const puff=v==='v3'?profileMaps.get('ember-smoke-v2'):maps[2],spark=v==='v3'?profileMaps.get('ember-spark-v2'):maps[3];
   const slots=[];
   for(let i=0;i<core.CONFIG.limit;i++){
    const slot={scorch:makeQuad(shade,10+(core.CONFIG.limit-i)*2),hot:makeQuad(heat,11+(core.CONFIG.limit-i)*2),smoke:[],spark:[]};
    if(v!=='v1'){
     for(let k=0;k<core.EMISSION.smokeSlots;k++)slot.smoke.push(makeQuad(puff,100,true));
     for(let k=0;k<core.EMISSION.sparkSlots;k++)slot.spark.push(makeQuad(spark,100,true));
    }
    slots.push(slot);
   }
   variants.set(v,slots);
  }).catch(e=>{error=e;promises.delete(v);throw e;}));
  return promises.get(v);
 }
 function hide(slot){slot.hot.visible=slot.scorch.visible=false;for(const m of [...slot.smoke,...slot.spark])m.visible=false;}
 function reset(){trail.clear();for(const slots of variants.values())for(const slot of slots)hide(slot);}
 function setVariant(v){if(v!==variant){reset();variant=v;trail=new core.Trail({profileEnabled:v==='v3',...(v==='v2.2'?{width:.3078,length:.4698}:{})});trail.setProfile(profile);error=null;}}
 function setProfile(id){if(trail.setProfile(id)){profile=id;return true;}return false;}
 function toggle(value){enabled=value;group.visible=value;if(!value)reset();}
 function sample({moving,phase,foot,forward,now}){
  if(!enabled)return;if(!moving){trail.resetFeet();return;}
  for(const side of ['L','R']){
   const p=foot(side);if(!p)continue;
   const stance=(side==='L'?1:-1)*Math.sin(phase)>=0,projected=p.clone();projected.y=0;
   trail.observe(side,{hit:Math.abs(projected.x)<=16&&Math.abs(projected.z)<=13,pos:toGame(projected),normal:[0,0,1],forward:toGame(forward),height:stance?.035:.24,moving:true},now);
  }
  trail.expire(now);
 }
 function geometry(mesh,points,tex,extra=0){
  const position=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;
  points.forEach((v,i)=>{position.setXYZ(i,v[0],v[2]+extra,-v[1]);uv.setXY(i,tex[i][0],tex[i][1]);});
  position.needsUpdate=uv.needsUpdate=true;
 }
 function setGround(mesh,p,hot){
  if(variant==='v3'){const def=core.PROFILES[p.profile]||core.PROFILES.sport;mesh.material.map=profileMaps.get(hot?def.heat:def.scorch);}
  geometry(mesh,p.quad,core.uv(p.side),hot?.002:0);
  mesh.material.opacity=hot?p.heat:p.scorch;mesh.material.color.setRGB(...(hot?p.tint:[1,1,1]));mesh.visible=mesh.material.opacity>.005;
 }
 function frame(now,camera){
  const frame=enabled?trail.frame(now):[],slots=variants.get(variant);
  let smokeCount=0,sparks=0;const airborne=[],eye=camera?toGame(camera.position):null;
  if(slots)slots.forEach((slot,i)=>{hide(slot);const p=frame[i];if(!p)return;
   setGround(slot.scorch,p,false);setGround(slot.hot,p,true);
   if(variant==='v1'||!eye)return;
   for(const e of core.emissions(p)){
    const mesh=slot[e.kind][e.slot];geometry(mesh,core.billboard(e,eye),core.BILLBOARD_UV);mesh.material.opacity=e.alpha;
    mesh.material.color.setRGB(...e.tint);mesh.visible=true;airborne.push({mesh,d:core.math.length(core.math.sub(e.center,eye))});
    if(e.kind==='smoke')smokeCount++;else sparks++;
   }
  });
  airborne.sort((a,b)=>b.d-a.d).forEach(({mesh},i)=>mesh.renderOrder=100+i);
  return {count:frame.length,contacts:trail.serial,ready:!!slots,error,smokeCount,sparks};
 }
 return {load,toggle,reset,setVariant,setProfile,sample,frame,config:core.CONFIG};
}
