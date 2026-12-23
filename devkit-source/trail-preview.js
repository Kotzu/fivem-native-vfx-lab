// DevKit world-space preview. Uses the identical native/shared trail-core.js and texture PNGs.
// The browser's gait/ground contacts are procedural; native FiveM has its own real raycast path.
export function createTrailPreview(THREE,core,group){
 const trail=new core.Trail(),slots=[];
 let enabled=false,ready=false,loadPromise=null,error=null;
 const loader=new THREE.TextureLoader();
 const toGame=v=>[v.x,-v.z,v.y];
 function makeQuad(map,order){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(8),2));g.setIndex([0,1,2,0,2,3]);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,depthTest:true,side:THREE.DoubleSide,toneMapped:false}));
  m.visible=false;m.frustumCulled=false;m.renderOrder=order;group.add(m);return m;
 }
 async function load(){
  if(!loadPromise)loadPromise=Promise.all(['scorch','heat'].map(name=>loader.loadAsync('../footsteps/assets/'+name+'.png'))).then(maps=>{
   // Shared core UVs are image-space (v=0 at the toe/top of both PNGs).
   // TextureLoader defaults to flipY=true, which would place the toe at the heel.
   // Preserve the native image-space convention just like GLTFLoader does.
   maps.forEach(t=>{t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;});
   for(let i=0;i<core.CONFIG.limit;i++)slots.push({scorch:makeQuad(maps[0],10+(core.CONFIG.limit-i)*2),hot:makeQuad(maps[1],11+(core.CONFIG.limit-i)*2)});
   ready=true;
  }).catch(e=>{error=e;throw e;});
  return loadPromise;
 }
 function reset(){trail.clear();for(const slot of slots)slot.hot.visible=slot.scorch.visible=false;}
 function toggle(value){enabled=value;group.visible=value;if(!value)reset();}
 function sample({moving,phase,foot,forward,now}){
  if(!enabled)return;
  if(!moving){trail.resetFeet();return;}
  for(const side of ['L','R']){
   const p=foot(side);if(!p)continue;
   // Same alternating stance as the reference rig's procedural leg swing. At plant time,
   // place the quad at the actual foot bone projected to the flat arena floor.
   const stance=(side==='L'?1:-1)*Math.sin(phase)>=0;
   const projected=p.clone();projected.y=0;
   trail.observe(side,{hit:Math.abs(projected.x)<=16&&Math.abs(projected.z)<=13,pos:toGame(projected),normal:[0,0,1],forward:toGame(forward),height:stance?.035:.24,moving:true},now);
  }
  trail.expire(now);
 }
 function setQuad(mesh,p,hot){
  const position=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,tex=core.uv(p.side),extra=hot?.002:0;
  p.quad.forEach((v,i)=>{position.setXYZ(i,v[0],v[2]+extra,-v[1]);uv.setXY(i,tex[i][0],tex[i][1]);});
  position.needsUpdate=uv.needsUpdate=true;mesh.material.opacity=hot?p.heat:p.scorch;mesh.material.color.setRGB(...(hot?p.tint:[1,1,1]));mesh.visible=mesh.material.opacity>.005;
 }
 function frame(now){
  const frame=enabled?trail.frame(now):[];
  if(ready)slots.forEach((slot,i)=>{const p=frame[i];if(!p){slot.hot.visible=slot.scorch.visible=false;}else{setQuad(slot.scorch,p,false);setQuad(slot.hot,p,true);}});
  return {count:frame.length,contacts:trail.serial,ready,error};
 }
 return {load,toggle,reset,sample,frame,config:core.CONFIG};
}
