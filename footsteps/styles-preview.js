// Browser adapter for the exact shared surface mark and emission commands used by FiveM.
export function createTrailPreview(THREE,core,group,styles=globalThis.FiveMFootStyles){
 let trail=new core.Trail(),enabled=false,variant='v2',profile='sport',error=null;
 const peel=new globalThis.FiveMBloodPeel.Peel(core);
 const kinetic=globalThis.FiveMKinetic?new globalThis.FiveMKinetic.Aura(core):null;
 const variants=new Map(),promises=new Map(),loader=new THREE.TextureLoader(),toGame=v=>[v.x,-v.z,v.y];
 const custom=v=>styles.valid(v)&&v!=='ember';
 function recipe(v){
  if(custom(v))return {base:'../footsteps/styles-assets/',names:styles.names(v)};
  if(v==='v3')return {base:'../footsteps/v3/assets/',names:[...new Set([...Object.values(core.PROFILES).flatMap(p=>[p.scorch,p.heat]),'ember-smoke-v2','ember-spark-v2'])]};
  return {base:'../footsteps/assets/',names:v==='v1'?['scorch','heat']:['ember-scorch-v2','ember-heat-v2','ember-smoke-v2','ember-spark-v2']};
 }
 function makeQuad(map,order,airborne=false){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(8),2));g.setIndex([0,1,2,0,2,3]);
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,depthTest:true,side:THREE.DoubleSide,toneMapped:false}));
  mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=order;mesh.userData.airborne=airborne;group.add(mesh);return mesh;
 }
 async function load(v=variant){
  if(!promises.has(v)){
   const r=recipe(v);
   promises.set(v,Promise.all(r.names.map(name=>loader.loadAsync(r.base+name+'.png?v=soles35'))).then(textures=>{
    const maps=new Map();textures.forEach((t,i)=>{t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;maps.set(r.names[i],t);});
    const slots=[];
    for(let i=0;i<core.CONFIG.limit;i++)slots.push({ground:[0,1].map(j=>makeQuad(textures[0],10+(core.CONFIG.limit-i)*2+j)),air:Array.from({length:6},()=>makeQuad(textures[0],100,true))});
    const peelMeshes=v==='blood'?Array.from({length:30},()=>makeQuad(textures[0],150)):[];
    const auraMeshes=v==='kinetic'?Array.from({length:globalThis.FiveMKinetic.LIMIT},()=>makeQuad(textures[0],200,true)):[];
    variants.set(v,{maps,slots,peelMeshes,auraMeshes});
   }).catch(e=>{if(v===variant)error=e;promises.delete(v);throw e;}));
  }
  return promises.get(v);
 }
 function hide(slot){for(const m of [...slot.ground,...slot.air])m.visible=false;}
 function reset(){trail.clear();peel.clear();kinetic?.clear();for(const {slots,peelMeshes,auraMeshes} of variants.values()){for(const slot of slots)hide(slot);for(const mesh of [...peelMeshes,...auraMeshes])mesh.visible=false;}}
 function setVariant(v){
  if(!custom(v)&&!['v1','v2','v2.2','v3'].includes(v))return false;
  if(v==='kinetic'&&!kinetic)throw Error('Kinetic graph not loaded');
  if(v!==variant){reset();variant=v;trail=new core.Trail({profileEnabled:custom(v)||v==='v3',...styles.options(custom(v)?v:'ember'),...(v==='v2.2'?{width:.3078,length:.4698}:{})});trail.setProfile(profile);error=null;}
  return true;
 }
 function setProfile(id){if(trail.setProfile(id)){profile=id;return true;}return false;}
 function toggle(value){enabled=value;group.visible=value;if(!value)reset();}
 function sample({moving,phase,foot,toe,bone,forward,now}){
  if(!enabled)return;
  if(variant==='kinetic'){
   const points={};for(const [key,[,name]] of Object.entries(globalThis.FiveMKinetic.BONES)){const p=bone?.(name);if(p)points[key]=toGame(p);}
   kinetic.sample(now,points,toGame(forward));
  }
  for(const side of ['L','R']){
   const p=foot(side);if(!p)continue;
   const toeBone=toe?.(side),tip=toeBone||p;
   if(!moving){if(variant==='blood')peel.sample(side,toGame(tip),now);continue;}
   const stance=(side==='L'?1:-1)*Math.sin(phase)>=0,projected=tip.clone();projected.y=0;
   const contact=toeBone?core.contactFrame(toGame(p),toGame(tip),toGame(projected),[0,0,1],toGame(forward)):{pos:toGame(projected),normal:[0,0,1],forward:toGame(forward)};
   const planted=trail.observe(side,{...contact,hit:Math.abs(contact.pos[0])<=16&&Math.abs(contact.pos[1])<=13,height:stance?.035:.24,moving:true},now);
   if(planted&&variant==='kinetic')kinetic.plant(trail.prints[0]);
   if(variant==='blood'){if(planted)peel.plant(trail.prints[0],toGame(tip),now);peel.sample(side,toGame(tip),now);}
  }
  if(!moving)trail.resetFeet();
  trail.expire(now);
 }
 function geometry(mesh,points,tex){
  const position=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;
  points.forEach((v,i)=>{position.setXYZ(i,v[0],v[2],-v[1]);uv.setXY(i,tex[i][0],tex[i][1]);});position.needsUpdate=uv.needsUpdate=true;
 }
 function draw(mesh,layer,maps){
  const map=maps.get(layer.texture);if(!map)throw Error('Missing footprint texture: '+layer.texture);
  mesh.material.map=map;geometry(mesh,layer.quad,layer.uv);mesh.material.opacity=layer.alpha;mesh.material.color.setRGB(...layer.tint);mesh.visible=layer.alpha>.003;
 }
 function frame(now,camera){
  const prints=enabled?trail.frame(now):[],data=variants.get(variant),eye=camera?toGame(camera.position):null,airborne=[];
  let smokeCount=0,sparks=0;
  if(data)data.slots.forEach((slot,i)=>{
   hide(slot);const p=prints[i];if(!p)return;
   const painted=styles.frame(custom(variant)?variant:'ember',p,core,custom(variant)?'v3':variant);
   painted.ground.forEach((layer,j)=>draw(slot.ground[j],layer,data.maps));
   if(!eye)return;
   painted.airborne.forEach((e,j)=>{
    const mesh=slot.air[j];draw(mesh,{...e,quad:core.billboard(e,eye),uv:core.BILLBOARD_UV},data.maps);
    airborne.push({mesh,d:core.math.length(core.math.sub(e.center,eye))});if(e.kind==='smoke')smokeCount++;else sparks++;
   });
  });
  if(data){
   for(const mesh of data.peelMeshes)mesh.visible=false;
   if(variant==='blood'&&eye)peel.frame(now,eye).forEach((layer,i)=>draw(data.peelMeshes[i],layer,data.maps));
   for(const mesh of data.auraMeshes)mesh.visible=false;
   if(variant==='kinetic'&&eye)kinetic.frame(now,eye).forEach((layer,i)=>{draw(data.auraMeshes[i],layer,data.maps);if(layer.texture==='kr-mist')smokeCount++;if(layer.texture==='kr-spark')sparks++;});
  }
  airborne.sort((a,b)=>b.d-a.d).forEach(({mesh},i)=>mesh.renderOrder=100+i);
  return {count:prints.length,contacts:trail.serial,ready:!!data,error,smokeCount,sparks};
 }
 return {load,toggle,reset,setVariant,setProfile,sample,frame,config:core.CONFIG};
}
