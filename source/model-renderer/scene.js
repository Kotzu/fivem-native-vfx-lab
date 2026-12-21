import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const $=id=>document.getElementById(id);
const scene=new THREE.Scene(), view=new THREE.PerspectiveCamera(60,1,.05,1600);
const stage=$('stage'), world=new THREE.Group(), ped=new THREE.Group(), effects=new THREE.Group();
scene.add(world,ped,effects);
const ambient=new THREE.HemisphereLight(0xc8dfff,0x6a645b,2.2), sun=new THREE.DirectionalLight(0xfff0d7,2.4);sun.position.set(-5,9,3);scene.add(ambient,sun);
let renderer;
const manager=new THREE.LoadingManager();
// Local GLB only: embedded buffer views or data URIs. Never request remote assets.
manager.setURLModifier(url=>{if(/^(blob:|data:)/i.test(url))return url;throw Error('GLB must contain all textures/buffers locally');});
const loader=new GLTFLoader(manager);
const grid=new THREE.GridHelper(40,40,0x436452,0x283a34);grid.position.y=-.02;scene.add(grid);
const sprites=[];const caches=new Map(), dummy=new THREE.CanvasTexture(makeDot());dummy.colorSpace=THREE.SRGBColorSpace;
function makeDot(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.82)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c}
function game(v){return new THREE.Vector3(v[0],v[2],-v[1])}
function init(){if(renderer)return;renderer=new THREE.WebGLRenderer({canvas:$('realScene'),antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;}
async function load(data){init();const gltf=await loader.parseAsync(data,'');const root=gltf.scene;let meshes=0,textures=0;root.traverse(o=>{if(o.isMesh){meshes++;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m.map)textures++;}if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();}});if(!meshes)throw Error('No visible mesh was found in the imported model');return {root,meshes,textures};}
function clear(group){const geo=new Set(),mats=new Set(),tex=new Set();group.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}});group.clear();for(const t of tex)t.dispose();for(const m of mats)m.dispose();for(const g of geo)g.dispose();}
function replaceWorld(group){clear(world);world.add(group);}
function replacePed(group){clear(ped);ped.add(group);ped.userData.ready=true;}
function prepareReference(root){root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root);root.position.y-=box.min.y;root.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){if('metalness' in m)m.metalness=0;}});return root;}
function hasWorld(){return world.children.length>0}
function hasPed(){return ped.children.length>0}
function setWorldOrigin(v){world.position.copy(game(v).multiplyScalar(-1))}
function frameTexture(image,frame,cols=1,rows=1,fu=false,fv=false){if(!image)return dummy;let a=caches.get(image);if(!a){a=new Map();caches.set(image,a)}let k=[frame,cols,rows,fu,fv].join(':');if(a.has(k))return a.get(k);const t=new THREE.Texture(image);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.repeat.set((fu?-1:1)/cols,(fv?-1:1)/rows);t.offset.set((frame%cols+(fu?1:0))/cols,(Math.floor(frame/cols)+(fv?1:0))/rows);t.needsUpdate=true;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;a.set(k,t);return t;}
function getSprite(i){if(!sprites[i]){const m=new THREE.SpriteMaterial({transparent:true,opacity:1,depthWrite:false,depthTest:true,toneMapped:false});const o=new THREE.Sprite(m);effects.add(o);sprites[i]=o;}return sprites[i]}
function showSprite(i,x,y,z,w,h,angle,r,g,b,alpha,tex){const o=getSprite(i);o.visible=alpha>.005;o.position.copy(game([x,y,z]));o.scale.set(w,h,1);o.material.rotation=angle;o.material.color.setRGB(r,g,b,THREE.LinearSRGBColorSpace);o.material.opacity=Math.max(0,Math.min(1,alpha));if(o.material.map!==tex){o.material.map=tex;o.material.needsUpdate=true;}}
function render({eye,target,s,particles,atlas,textures,requestTexture}){init();let w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h)renderer.setSize(w,h,false);const dp=renderer.getPixelRatio();if(renderer.domElement.width!==Math.floor(w*dp)||renderer.domElement.height!==Math.floor(h*dp))renderer.setSize(w,h,false);
 view.aspect=w/h;view.updateProjectionMatrix();view.position.copy(game(eye));view.lookAt(game(target));scene.background=new THREE.Color(s.env==='day'?0x8caaa9:s.env==='studio'?0x212a2b:0x101a22);ambient.intensity=s.env==='day'?2.8:s.env==='studio'?2.0:.67;sun.intensity=s.env==='day'?3.2:s.env==='studio'?2.6:.6;grid.visible=s.grid;
 let i=0;ped.visible=s.avatar&&hasPed();ped.position.set(0,0,0);
 if(s.mode==='native'){if(s.nativeBlink){ped.position.x=s.time>=s.blinkDelay?s.blinkDistance/2:-s.blinkDistance/2;ped.visible=ped.visible&&(s.time<s.blinkDelay-.045||s.time>=s.blinkDelay+.045);}for(const row of particles){let [x,y,z,sx,sy,a,r,g,b,alpha,frame,cols,rows,fu,fv,name]=row;if(name&&!textures.has(name))requestTexture(name);cols=Math.max(1,cols);rows=Math.max(1,rows);const tex=frameTexture(textures.get(name),Math.max(0,Math.min(cols*rows-1,Math.floor(frame))),cols,rows,!!fu,!!fv);if(alpha>.005)showSprite(i++,x,y,z,Math.abs(sx),Math.abs(sy),a*Math.PI/180,r,g,b,alpha,tex);}}
 else{const a=-s.distance/2,b=s.distance/2;ped.position.x=s.time>=.210?b:a;ped.visible=ped.visible&&(s.time<.184||s.time>=.276);for(const [kind,x,t] of [['out',a,s.time],['in',b,s.time-.09]])if(atlas[kind]&&t>=0&&t<1.034)showSprite(i++,x,0,.95,s.width,s.height,0,1,1,1,s.opacity/255,frameTexture(atlas[kind],Math.min(30,Math.floor(t*30)),8,4));}
 for(;i<sprites.length;i++)sprites[i].visible=false;renderer.render(scene,view);
}
function makeGroup(){return new THREE.Group()}
function place(group,root,e,origin){const object=clone(root);object.position.copy(game([e[1]-origin[0],e[2]-origin[1],e[3]-origin[2]]));object.quaternion.set(-e[4],-e[6],e[5],e[7]).normalize();object.scale.set(e[8],e[9],e[8]);group.add(object);}
function stats(group){let meshes=0,triangles=0,materials=0;group.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.map)materials++;}});return {meshes,triangles:Math.round(triangles),textured:materials};}
window.RealScene={init,load,prepareReference,makeGroup,place,replaceWorld,replacePed,hasWorld,hasPed,setWorldOrigin,render,stats,clearWorld:()=>clear(world),clearPed:()=>clear(ped)};
