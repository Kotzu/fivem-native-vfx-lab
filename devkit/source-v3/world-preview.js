export function createWorldPreview(THREE,core,group){
 const loader=new THREE.TextureLoader(),maps=new Map(),pool=[];
 let loading=null,ready=false;
 const toGame=v=>[v.x,-v.z,v.y];
 async function load(){
  if(!loading)loading=Promise.all(core.TEXTURES.map(async name=>{const t=await loader.loadAsync('../lab/world/assets/'+name+'.png');t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;maps.set(name,t);})).then(()=>ready=true).catch(e=>{loading=null;throw e;});
  return loading;
 }
 function mesh(i){
  if(!pool[i]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(core.UV.flat()),2));g.setIndex([0,1,2,0,2,3]);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,depthTest:true,side:THREE.DoubleSide,toneMapped:false}));m.frustumCulled=false;m.userData.worldFX=true;group.add(m);pool[i]=m;}
  return pool[i];
 }
 function clear(){for(const m of pool)m.visible=false;}
 function render(t,anchors,camera,opts){
  if(!ready){clear();return 0;}
  const eye=toGame(camera.position),sprites=[];
  for(const anchor of anchors){const origin=toGame(anchor.p),destination=opts.dest?toGame(anchor.p.clone().add(opts.dest)):origin;
   sprites.push(...core.frame(t,{origin,destination,scale:opts.scale,phase:opts.phase,effect:opts.effect,body:opts.body}));
  }
  sprites.sort((a,b)=>core.math.length(core.math.sub(b.center,eye))-core.math.length(core.math.sub(a.center,eye)));
  const count=Math.min(sprites.length,core.MAX);
  for(let i=0;i<count;i++){const p=sprites[i],m=mesh(i),position=m.geometry.attributes.position;
   core.quad(p,eye).forEach((v,j)=>position.setXYZ(j,v[0],v[2],-v[1]));position.needsUpdate=true;
   m.material.map=maps.get(p.texture);m.material.opacity=p.alpha;m.renderOrder=150+i;m.visible=true;
  }
  for(let i=count;i<pool.length;i++)pool[i].visible=false;
  return count;
 }
 return {load,clear,render};
}
