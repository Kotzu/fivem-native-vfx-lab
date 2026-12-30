import {createCloakPreview} from './cloak-preview.js';
import {createEquipment} from './cloak-equipment.js';
import {SETTINGS,VERSION,VISUAL_REVISION,PRESETS,SWEEP_DURATION,envelope,advanceMotion} from '../shared/cloak.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeSoftwareRenderer} from './software.js';
import {createTrailPreview} from './trail-preview.js';
import {createWorldPreview} from './world-preview.js';

const $=id=>document.getElementById(id);
const note=(s='',error=false)=>{$('notice').textContent=s;$('notice').classList.toggle('error',error)};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sourceCommit='cda393ef2224dd36b1f2959c7e1c13acc90a697e';
const sourceUrl=sex=>'https://raw.githubusercontent.com/gtax-dev/gtav-tattoo-editor/'+sourceCommit+'/public/peds/freemode_'+sex+'.glb';
const catalogURL='../lab/catalog.json?v=soles35';
const state={sex:null,ped:null,bones:new Map(),rest:[],item:null,rule:'',names:[],pair:null,selectedBone:'root',time:0,total:5,playing:false,scale:1,filter:'all',items:[],follow:false,pose:'idle',elapsed:0,walk:false,seq:true,light:'studio',loading:false,clip:null,trailMode:false,autoWalk:false,autoRun:false,runLatch:false,gaitPhase:0};
const scene=new THREE.Scene();scene.background=new THREE.Color(0x171b21);scene.fog=new THREE.Fog(0x171b21,13,39);
const camera=new THREE.PerspectiveCamera(47,1,.045,100);camera.position.set(3.2,2.1,5.6);
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.4));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;}catch(e){renderer=makeSoftwareRenderer($('canvas'),()=>({arena,actor,fxGroup,skelGroup,trailGroup,lightMode:state.light,cloak:state.cloak}));note('WebGL indisponibil. Preview software al geometriei reale și YPT; calitate redusă.');}
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.05,0);controls.enableDamping=true;controls.dampingFactor=.1;controls.minDistance=1.1;controls.maxDistance=32;controls.maxPolarAngle=Math.PI*.48;controls.enablePan=true;controls.update();
const ambient=new THREE.HemisphereLight(0xd0e1ff,0x353942,1.3);scene.add(ambient);
const key=new THREE.DirectionalLight(0xe4eeff,3.8);key.position.set(-4,7,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.1,far:35});key.shadow.normalBias=.025;key.shadow.bias=-.00015;scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0xa6c8ef,1.5);rim.position.set(6,5,-6);scene.add(rim);
const fill=new THREE.DirectionalLight(0xf6e9d8,.45);fill.position.set(-7,1,-1);scene.add(fill);
const actor=new THREE.Group(),poseRoot=new THREE.Group(),fxGroup=new THREE.Group(),skelGroup=new THREE.Group(),arena=new THREE.Group(),trailGroup=new THREE.Group();actor.add(poseRoot);scene.add(actor,fxGroup,skelGroup,arena,trailGroup);
let cloakGPU=null;
if(!renderer.isSoftware){
 renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();note('Imaginea se reîncarcă automat…',true);});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{state.cloakErrorReported=false;note('Imaginea a fost restabilită.');});
}
const equipment=createEquipment(actor,id=>({...boneAnchor(id),key:state.bones.get(id)?.o.uuid}));equipment.rig.visible=false;
const trail=createTrailPreview(THREE,window.FiveMFootTrail,trailGroup);trail.toggle(false);
const worldGroup=new THREE.Group();fxGroup.add(worldGroup);const worldFX=createWorldPreview(THREE,window.FiveMWorldFX,worldGroup);
const floorMat=new THREE.MeshStandardMaterial({color:0x343b46,roughness:.88,metalness:.08});
const wallMat=new THREE.MeshStandardMaterial({color:0x1e252e,roughness:.9});
const boxMat=new THREE.MeshStandardMaterial({color:0x343c47,roughness:.77});
const edgeMat=new THREE.MeshBasicMaterial({color:0x596572,transparent:true,opacity:.35});
const wallGrid=new THREE.LineBasicMaterial({color:0x526170,transparent:true,opacity:.22});
// An original, static backdrop makes background refraction inspectable at head height.
const cloakPattern=document.createElement('canvas');cloakPattern.width=1024;cloakPattern.height=512;
const patternCtx=cloakPattern.getContext('2d');patternCtx.fillStyle='#414b47';patternCtx.fillRect(0,0,1024,512);
for(let x=0;x<1024;x+=32){patternCtx.fillStyle=['#68716a','#293d36','#879083','#4c5a51'][(x/32)%4];patternCtx.fillRect(x+2,0,23,512);patternCtx.fillStyle='#a5afa0';patternCtx.fillRect(x+7,0,2,512);}
for(let y=16;y<512;y+=61){patternCtx.fillStyle='#222d2b';patternCtx.fillRect(0,y,1024,6);patternCtx.fillStyle='#a0a895';patternCtx.fillRect(0,y+6,1024,2);}
for(let i=0;i<75;i++){const x=(i*173)%1024,y=(i*97)%512;patternCtx.fillStyle=i%3?'#3c4740':'#bcc1a8';patternCtx.fillRect(x,y,9+(i%5)*7,3);}
const cloakBackdrop=new THREE.CanvasTexture(cloakPattern);cloakBackdrop.colorSpace=THREE.SRGBColorSpace;cloakBackdrop.wrapS=cloakBackdrop.wrapT=THREE.RepeatWrapping;cloakBackdrop.repeat.set(3,1);
const cloakFloorPattern=document.createElement('canvas');cloakFloorPattern.width=cloakFloorPattern.height=512;
const floorCtx=cloakFloorPattern.getContext('2d');floorCtx.fillStyle='#b7bfba';floorCtx.fillRect(0,0,512,512);
for(let y=0;y<512;y+=128)for(let x=0;x<512;x+=128){floorCtx.fillStyle=['#a4afa8','#c0c6c0','#8f9d94','#b4bdb5'][((x+y*3)/128)%4];floorCtx.fillRect(x+2,y+2,124,124);floorCtx.strokeStyle='#5e716b';floorCtx.lineWidth=2;floorCtx.strokeRect(x+5,y+5,118,118);for(let n=0;n<9;n++){floorCtx.fillStyle=n%2?'#7b8b83':'#cbd0c8';floorCtx.fillRect(x+12+(n*31)%99,y+15+(n*17)%90,5+(n*7)%29,2);}}
const cloakFloor=new THREE.CanvasTexture(cloakFloorPattern);cloakFloor.colorSpace=THREE.SRGBColorSpace;cloakFloor.wrapS=cloakFloor.wrapT=THREE.RepeatWrapping;cloakFloor.repeat.set(10,9);
let detailedBackdrop=false;
function updateCloakBackdrop(){const enabled=state.item?.engine==='cloak'&&$('cloakBackdrop').checked;if(enabled===detailedBackdrop)return;detailedBackdrop=enabled;wallMat.map=enabled?cloakBackdrop:null;wallMat.color.set(enabled?0xa9b3a7:0x1e252e);wallMat.needsUpdate=true;floorMat.map=enabled?cloakFloor:null;floorMat.needsUpdate=true;}
const gridParts=[];
function solid(w,h,d,x,y,z,mat=boxMat,edges=true){const geom=new THREE.BoxGeometry(w,h,d);const o=new THREE.Mesh(geom,mat);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=true;arena.add(o);if(edges){const outline=new THREE.LineSegments(new THREE.EdgesGeometry(geom),edgeMat);o.add(outline)}return o;}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(42,36),floorMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;arena.add(ground);
const grid=new THREE.GridHelper(40,40,0x78838d,0x596470);grid.position.y=.007;grid.material.transparent=true;grid.material.opacity=.6;arena.add(grid);gridParts.push(grid);
function linedWall(x,z,w,h,side=false){
 const verts=[];for(let i=0;i<=w;i++){const a=i-w/2; if(side)verts.push(x,0,z+a,x,h,z+a);else verts.push(x+a,0,z,x+a,h,z);}
 for(let i=0;i<=h;i++){if(side)verts.push(x,i,z-w/2,x,i,z+w/2);else verts.push(x-w/2,i,z,x+w/2,i,z);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));const o=new THREE.LineSegments(g,wallGrid);arena.add(o);gridParts.push(o);
}
// Open test chamber. No geography, traffic or copyrighted environment resources.
solid(34,7,.28,0,3.5,-13,wallMat,false);linedWall(0,-12.84,34,7);
solid(.28,7,27,-16.9,3.5,0,wallMat,false);linedWall(-16.73,0,26,7,true);
solid(.28,7,27,16.9,3.5,0,wallMat,false);linedWall(16.73,0,26,7,true);
solid(34,.3,.7,0,7,-12.7,wallMat);solid(.7,.3,25,-16.6,7,0,wallMat);solid(.7,.3,25,16.6,7,0,wallMat);
solid(5,.25,7,9,.125,-6);solid(5,1.05,4,9,.525,-9.6);solid(5,.25,1.7,9,.125,-1.7);
function label(text,x,y,z,w=1.5){let c=document.createElement('canvas');c.width=512;c.height=192;let ctx=c.getContext('2d');ctx.clearRect(0,0,512,192);ctx.font='bold 110px Arial';ctx.fillStyle='#c0cad4';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,98);let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;let o=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.375),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));o.position.set(x,y,z);arena.add(o);}
solid(2,1,1.25,-6,.5,-2.5);label('1 M',-6,.5,-1.865,1.3);
solid(2,2,1.25,-6,1,-5);label('2 M',-6,1,-4.365,1.3);
solid(3,.5,2,-6,.25,1);label('0.5 M',-6,.25,2.012,1.5);
for(let x of [-10,-5,0,5,10]){let mat=new THREE.MeshBasicMaterial({color:0x8597ab});solid(2.4,.045,.045,x,6.8,-12.45,mat,false)}
// Small metric tick crosses instead of dense decoration.
const tickverts=[];for(let x=-15;x<=15;x+=2)for(let z=-12;z<=12;z+=2)tickverts.push(x-.09,.013,z,x+.09,.013,z,x,.013,z-.09,x,.013,z+.09);
let tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tickverts,3));const ticks=new THREE.LineSegments(tg,new THREE.LineBasicMaterial({color:0x82919f,transparent:true,opacity:.55}));arena.add(ticks);gridParts.push(ticks);
const manager=new THREE.LoadingManager();manager.setURLModifier(u=>{if(/^(blob:|data:)/i.test(u))return u;throw Error('GLB trebuie să conțină toate texturile și buffer-ele.');});
const loader=new GLTFLoader(manager);
const vtmp=new THREE.Vector3(),qtmp=new THREE.Quaternion(), boneMarkerGeom=new THREE.SphereGeometry(.027,8,6),boneMat=new THREE.MeshBasicMaterial({color:0x66d4e5,transparent:true,opacity:.75,depthTest:false}),selMat=new THREE.MeshBasicMaterial({color:0xaaffb7,depthTest:false});
let selectedMarkers=[],boneLines=null,boneDots=[],modelRequest=0,mixer=null;
const attachmentPreferences=new Map();
const bonePairs={bothHands:['18905','57005'],bothFeet:['14201','52301'],bothForearms:['61163','28252'],bothShoulders:['64729','10706'],bothCalves:['63931','36864']};
const pairLabels={bothHands:'Both hands',bothFeet:'Both feet',bothForearms:'Both forearms',bothShoulders:'Both shoulders',bothCalves:'Both calves'};
const groupOrder=['Head & face','Spine & pelvis','Left arm & hand','Right arm & hand','Left leg & foot','Right leg & foot','Fingers','Helpers / clothing'];
function boneGroup(b){
 const n=b.name;
 if(/Finger/i.test(n))return 'Fingers';
 if(/Head|Neck|Hair|^FB_|^FACIAL/i.test(n))return 'Head & face';
 if(/^SKEL_(?:ROOT|Spine|Pelvis)|^IK_Root/i.test(n))return 'Spine & pelvis';
 if(/(?:Arm|Clavicle|Hand|Elbow)/i.test(n))return /_L_/i.test(n)?'Left arm & hand':'Right arm & hand';
 if(/(?:Thigh|Calf|Foot|Toe|Knee)/i.test(n))return /_L_/i.test(n)?'Left leg & foot':'Right leg & foot';
 return 'Helpers / clothing';
}
function validAnchor(id){return id==='root'||(bonePairs[id]?bonePairs[id].every(x=>state.bones.has(x)):state.bones.has(id))}
function defaultAnchor(){return attachmentPreferences.get(state.item?.id)||(state.item?.id==='heal-bandage-hands-v2'?'bothHands':'root')}
function renderBoneMenu(){
 const select=$('bone'),query=$('boneSearch').value.trim().toLowerCase();
 select.replaceChildren(new Option('Full body · centered at feet','root'));
 const pairGroup=document.createElement('optgroup');pairGroup.label='Paired attachments';
 for(const [id,ids] of Object.entries(bonePairs))if(validAnchor(id)&&(!query||pairLabels[id].toLowerCase().includes(query)||ids.some(x=>x.includes(query))||id===state.selectedBone))pairGroup.append(new Option(pairLabels[id]+' · '+ids.join(' + '),id));
 if(pairGroup.children.length)select.append(pairGroup);
 const entries=[...state.bones.values()].sort((a,b)=>a.name.localeCompare(b.name));let matched=0;
 for(const name of groupOrder){
  const group=document.createElement('optgroup');group.label=name;
  for(const b of entries)if(boneGroup(b)===name&&(!query||b.name.toLowerCase().includes(query)||b.id.includes(query)||name.toLowerCase().includes(query)||state.selectedBone===b.id)){
   group.append(new Option(b.name+' · '+b.id,b.id));matched++;
  }
  if(group.children.length)select.append(group);
 }
 select.value=state.selectedBone;$('boneMatches').textContent=state.bones.size?matched+' / '+state.bones.size+' bones':'Load a ped';
}

function disposeObject(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v)}});for(const t of ts)t.dispose();for(const m of ms)m.dispose();for(const g of gs)g.dispose();}
function clearSkeleton(){skelGroup.clear();if(boneLines)boneLines.geometry.dispose();boneLines=null;boneDots=[];selectedMarkers=[];}
function boneKey(o){const m=/^(\d+);(.+)$/.exec(o.name);return m?{id:m[1],name:m[2]}:{id:o.name,name:o.name};}
function setupSkeleton(root){
 state.bones.clear();state.rest=[];let mesh=0;root.traverse(o=>{if(o.isMesh){mesh++;o.castShadow=true;o.receiveShadow=true;}if(o.isBone){const b=boneKey(o);if(!state.bones.has(b.id))state.bones.set(b.id,{...b,o});state.rest.push({o,q:o.quaternion.clone(),p:o.position.clone()});}});
 clearSkeleton();const entries=[...state.bones.values()].sort((a,b)=>a.name.localeCompare(b.name));
 for(const b of entries){const m=new THREE.Mesh(boneMarkerGeom,boneMat);m.userData.bone=b.id;m.renderOrder=10;skelGroup.add(m);boneDots.push({b,m});}
 const arr=new Float32Array(entries.filter(b=>b.o.parent?.isBone).length*6);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(arr,3));boneLines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x62bed9,transparent:true,opacity:.65,depthTest:false}));boneLines.frustumCulled=false;boneLines.renderOrder=9;skelGroup.add(boneLines);
 for(let i=0;i<2;i++){let m=new THREE.Mesh(boneMarkerGeom,selMat);m.scale.setScalar(1.7);m.renderOrder=12;skelGroup.add(m);m.visible=false;selectedMarkers.push(m);}
 $('meshes').textContent=mesh;$('bones').textContent=entries.length;
 $('boneSearch').value='';setBone(defaultAnchor(),false);
 return mesh;
}
function setBone(id,remember=true){
 if(!validAnchor(id))id='root';state.selectedBone=id;
 if(remember&&state.item)attachmentPreferences.set(state.item.id,id);
 $('blinkMovement').disabled=id!=='root';
 $('boneId').textContent=id==='root'?'Full body · ground center':bonePairs[id]?bonePairs[id].join(' + '):'Bone ID '+id;
 for(const b of document.querySelectorAll('[data-bone]')){b.disabled=!validAnchor(b.dataset.bone);b.classList.toggle('selected',b.dataset.bone===id)}
 $('attachmentMode').value=id==='root'?'full':'bone';
 $('boneControls').hidden=id==='root';
 renderBoneMenu();
}
async function loadPed(sex,file=null){
 let token=++modelRequest;state.loading=true;let label=file?file.name:'Freemode '+(sex==='male'?'Male':'Female');$('pedStatus').textContent='Încarc '+label+'...';note('Încarc modelul 3D și skin-urile…');$('empty').hidden=!!state.ped;
 try{
 const res=file?null:await fetch(sourceUrl(sex),{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});if(res&&!res.ok)throw Error('Sursa externă: HTTP '+res.status);const data=file?await file.arrayBuffer():await res.arrayBuffer();if(data.byteLength>50*1024*1024)throw Error('GLB depășește 50 MB');const gltf=await loader.parseAsync(data,'');const root=gltf.scene;
 if(token!==modelRequest){disposeObject(root);return}
 // GLB is already Y-up. Read the actual skinned bounding box, preserve its original metre scale.
 root.updateMatrixWorld(true);
 // GTAX's baked mesh positions are GTA Z-up within a Y-up parent, while the shipped inverse binds require reconstruction using the actual rest skeleton. Do not rebind arbitrary local GLBs.
 if(!file){const visited=new Set();root.traverse(o=>{if(o.isSkinnedMesh){o.bind(o.skeleton);if(!visited.has(o.skeleton)){visited.add(o.skeleton);o.skeleton.calculateInverses();}}});root.updateMatrixWorld(true);}
 const box=new THREE.Box3().setFromObject(root,true);if(box.isEmpty()||!Number.isFinite(box.min.y))throw Error('Model fără geometrie');
 if(state.ped){poseRoot.remove(state.ped);disposeObject(state.ped)}
 stopDemo();trail.reset();state.gaitPhase=0;const holder=new THREE.Group();holder.add(root);holder.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);poseRoot.add(holder);state.ped=holder;state.sex=sex||'local';state.pedName=label;state.pose='idle';$('pose').value='idle';
 const mesh=setupSkeleton(root);$('clips').textContent=gltf.animations.length;
 mixer=gltf.animations.length?new THREE.AnimationMixer(root):null;for(const o of Array.from($('pose').options).filter(o=>o.value.startsWith('clip:')))o.remove();gltf.animations.forEach((c,i)=>$('pose').add(new Option(c.name||'Clip '+(i+1),'clip:'+i)));state.clips=gltf.animations;
 $('pedBadge').textContent=label+' · '+state.bones.size+' bones';$('pedStatus').textContent=label+' · '+mesh+' skinned/mesh · '+state.bones.size+' bones · '+(file?'local':'GTAX, sursă externă');$('empty').hidden=true;
 document.querySelectorAll('[data-ped]').forEach(x=>x.classList.toggle('selected',x.dataset.ped===sex));
 note('Model încărcat. Atașamentele folosesc bone-urile reale. '+(renderer.isSoftware?'CPU preview: texturi eșantionate și umbre aproximate.':'Animațiile procedurale sunt doar pentru test.'));
 cameraPreset(state.trailMode?(state.trailVariant==='kinetic'?'kineticCam':'trailCam'):['reward-ascension-v5','reward-ascension-v6','reward-ascension-v7-world'].includes(state.item?.id)?'wide':'front');
 }catch(e){if(token!==modelRequest)return;$('pedStatus').textContent='Import eșuat · '+e.message;$('empty').hidden=!!state.ped;note('Nu pot încărca '+label+'. Dacă sursa blochează CORS, importă un GLB autorizat local. '+e.message,true);}
 finally{if(token===modelRequest)state.loading=false;}
}
document.querySelectorAll('[data-ped]').forEach(b=>b.onclick=()=>loadPed(b.dataset.ped));
$('pedFile').onchange=e=>{let f=e.target.files[0];if(f)loadPed(null,f);e.target.value=''};
$('bone').onchange=e=>setBone(e.target.value);document.querySelectorAll('[data-bone]').forEach(b=>b.onclick=()=>setBone(b.dataset.bone));
$('boneSearch').oninput=renderBoneMenu;
$('attachmentMode').onchange=e=>{if(e.target.value==='full'){setBone('root');return}if(!state.bones.size){note('Selectează mai întâi un ped.',true);setBone('root',false);return}const prior=attachmentPreferences.get(state.item?.id);setBone(prior&&prior!=='root'&&validAnchor(prior)?prior:state.bones.has('24818')?'24818':[...state.bones.keys()][0]);$('boneSearch').focus()};
setBone('root');
function byName(n){for(const b of state.bones.values())if(b.name===n)return b.o;return null;}
function worldV(axis){return axis.clone().applyQuaternion(actor.quaternion);}
function worldRotate(o,axis,angle){if(!o||!o.parent||!angle)return;o.parent.getWorldQuaternion(qtmp);const local=worldV(axis).applyQuaternion(qtmp.invert()).normalize();o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(local,angle));o.updateMatrixWorld(true);}
function aim(name,childName,direction){const o=byName(name),c=byName(childName);if(!o||!c||!o.parent)return;const from=c.getWorldPosition(new THREE.Vector3()).sub(o.getWorldPosition(new THREE.Vector3())).normalize();const to=worldV(direction).normalize();const delta=new THREE.Quaternion().setFromUnitVectors(from,to),p=o.parent.getWorldQuaternion(new THREE.Quaternion());o.quaternion.premultiply(p.clone().invert().multiply(delta).multiply(p));o.updateMatrixWorld(true);}
const X=new THREE.Vector3(1,0,0), Y=new THREE.Vector3(0,1,0);
function updatePose(dt,moving){
 if(!state.ped)return;poseRoot.position.x=blinkActive()?(state.time<sequenceDelay()?-1.75:1.75):0;state.ped.visible=!blinkActive()||Math.abs(state.time-sequenceDelay())>.045;
 if(!moving&&state.pose.startsWith('clip:')&&mixer){mixer.update(dt);actor.updateMatrixWorld(true);return;}
 for(const r of state.rest){r.o.quaternion.copy(r.q);r.o.position.copy(r.p);}
 poseRoot.position.y=0;actor.updateMatrixWorld(true);
 let mode=moving?(runningNow()?'run':'walk'):state.pose;
 if(mode==='rest')return;
 state.elapsed+=dt;const running=mode==='run',walking=mode==='walk'||running; if(walking)state.gaitPhase+=dt*(running?10:6);const phase=state.gaitPhase,amp=running?.65:.42,sw=walking?Math.sin(phase):0;
 for(const side of ['L','R']){
 const sign=side==='L'?1:-1;const shoulder=byName('SKEL_'+side+'_UpperArm');if(!shoulder)continue;const sx=poseRoot.worldToLocal(shoulder.getWorldPosition(new THREE.Vector3())).x;const actualSide=Math.sign(sx)||sign;
 if(mode==='aim'){
 aim('SKEL_'+side+'_UpperArm','SKEL_'+side+'_Forearm',new THREE.Vector3(actualSide*.20,-.12,.96));aim('SKEL_'+side+'_Forearm','SKEL_'+side+'_Hand',new THREE.Vector3(-actualSide*.35,.05,.94));
 }else if(mode==='hands'){
 aim('SKEL_'+side+'_UpperArm','SKEL_'+side+'_Forearm',new THREE.Vector3(actualSide*.26,-.80,.48));aim('SKEL_'+side+'_Forearm','SKEL_'+side+'_Hand',new THREE.Vector3(-actualSide*.55,.08,.75));
 }else{
 aim('SKEL_'+side+'_UpperArm','SKEL_'+side+'_Forearm',new THREE.Vector3(actualSide*.13,-.98,walking?-sign*sw*(running?.65:.34):.08));
 aim('SKEL_'+side+'_Forearm','SKEL_'+side+'_Hand',new THREE.Vector3(actualSide*.05,-.94,walking?-sign*sw*.30+.17:.12));
 }
 if(walking){
 worldRotate(byName('SKEL_'+side+'_Thigh'),X,sign*sw*amp);
 worldRotate(byName('SKEL_'+side+'_Calf'),X,Math.max(0,-sign*sw)*(running?.72:.46));
 worldRotate(byName('SKEL_'+side+'_Foot'),X,Math.max(0,sign*sw)*.17);
 }
 }
 if(!walking&&mode==='idle'){worldRotate(byName('SKEL_Spine2'),X,Math.sin(state.elapsed*1.6)*.012);}
 // Procedural contact correction keeps the animated reference feet near the floor.
 if(walking)poseRoot.position.y=.017+Math.abs(Math.sin(phase))*.035;
 actor.updateMatrixWorld(true);
}
$('pose').onchange=e=>{state.pose=e.target.value;if(mixer)mixer.stopAllAction();for(const r of state.rest){r.o.position.copy(r.p);r.o.quaternion.copy(r.q);}if(state.pose.startsWith('clip:')&&mixer){const clip=state.clips[+state.pose.split(':')[1]];if(clip)mixer.clipAction(clip).reset().play()}};
function anchorIds(){return bonePairs[state.selectedBone]||[state.selectedBone]}
function boneAnchor(id){const b=state.bones.get(id);if(b){return {p:b.o.getWorldPosition(new THREE.Vector3()),q:b.o.getWorldQuaternion(new THREE.Quaternion()),bone:true};}return{p:actor.getWorldPosition(new THREE.Vector3()),q:actor.getWorldQuaternion(new THREE.Quaternion()),bone:false}}
function skeletonFrame(){
 let show=!state.trailMode&&$('showBones').checked&&!!state.ped?.visible;const selected=anchorIds();let all=show&&$('boneView').value==='all';let pos=boneLines?.geometry.attributes.position;let i=0;for(const {b,m} of boneDots){m.visible=all;m.position.copy(b.o.getWorldPosition(vtmp));m.material=selected.includes(b.id)?selMat:boneMat;if(all&&b.o.parent?.isBone&&pos){let p=b.o.parent.getWorldPosition(new THREE.Vector3());pos.setXYZ(i++,p.x,p.y,p.z);pos.setXYZ(i++,m.position.x,m.position.y,m.position.z);}}if(pos){pos.needsUpdate=true;boneLines.visible=all;}
 const ids=anchorIds();selectedMarkers.forEach((m,i)=>{m.visible=show&&ids[i]!==undefined&&ids[i]!=='root';if(m.visible)m.position.copy(boneAnchor(ids[i]).p);});
 const label=$('boneLabel');if(state.selectedBone!=='root'&&state.ped&&show){const p=boneAnchor(ids[0]).p.project(camera);if(p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1){label.hidden=false;label.textContent=pairLabels[state.selectedBone]||state.bones.get(ids[0])?.name||'';label.style.left=(p.x*.5+.5)*$('stage').clientWidth+'px';label.style.top=(-p.y*.5+.5)*$('stage').clientHeight+'px';}else label.hidden=true;}else label.hidden=true;
}
let pointerDown;renderer.domElement.addEventListener('pointerdown',e=>{pointerDown=[e.clientX,e.clientY];renderer.domElement.focus({preventScroll:true});});renderer.domElement.addEventListener('pointerup',e=>{if(!$('showBones').checked||!pointerDown||Math.hypot(e.clientX-pointerDown[0],e.clientY-pointerDown[1])>5)return;const r=renderer.domElement.getBoundingClientRect();const ndc=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);const ray=new THREE.Raycaster();ray.setFromCamera(ndc,camera);const hit=ray.intersectObjects(boneDots.map(x=>x.m).filter(x=>x.visible),false)[0];if(hit)setBone(hit.object.userData.bone)});
const keys=new Set();
const editing=()=>/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');
const aliases={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
const moveKey=k=>aliases[k.toLowerCase()]||k.toLowerCase();
function runningNow(){return state.autoRun||state.runLatch||keys.has('shift')}
function stopDemo(){state.autoWalk=state.autoRun=false;keys.clear();}
window.addEventListener('keydown',e=>{if(editing())return;const k=moveKey(e.key);if(['w','a','s','d','shift'].includes(k)){if(k!=='shift'){state.autoWalk=false;state.autoRun=false;}keys.add(k);e.preventDefault()}if(k===' '&&!/^(BUTTON|A)$/.test(document.activeElement?.tagName||'')){e.preventDefault();togglePlay()}});
window.addEventListener('keyup',e=>keys.delete(moveKey(e.key)));window.addEventListener('blur',stopDemo);
document.querySelectorAll('[data-move]').forEach(b=>{const key=b.dataset.move;const end=()=>{keys.delete(key);b.classList.remove('pressed')};b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);state.autoWalk=state.autoRun=false;keys.add(key);b.classList.add('pressed')});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,end);});
$('runToggle').onclick=()=>{state.runLatch=!state.runLatch;$('runToggle').setAttribute('aria-pressed',String(state.runLatch));$('runToggle').classList.toggle('selected',state.runLatch);};
function cameraPreset(mode){state.follow=mode==='follow'||mode==='trailCam'||mode==='kineticCam';const p=actor.position;if(mode==='kineticCam'){camera.position.copy(p).add(new THREE.Vector3(1.35,1.7,3.0));controls.target.copy(p).add(new THREE.Vector3(0,1.0,-.45));}else if(mode==='trailCam'){camera.position.copy(p).add(new THREE.Vector3(2.6,3.8,-6.2));controls.target.copy(p).add(new THREE.Vector3(0,.35,-1.7));}else if(mode==='wide'){if(!state.trailMode&&['reward-ascension-v5','reward-ascension-v6','reward-ascension-v7-world'].includes(state.item?.id)){camera.position.copy(p).add(new THREE.Vector3(7,10,27));controls.target.copy(p).add(new THREE.Vector3(0,9.3,0));}else{camera.position.copy(p).add(new THREE.Vector3(8,6.8,14));controls.target.copy(p).add(new THREE.Vector3(0,3.0,0));}}else if(mode==='follow'){camera.position.copy(p).add(new THREE.Vector3(0,2.6,-4.8));controls.target.copy(p).add(new THREE.Vector3(0,1.25,0));}else{camera.position.copy(p).add(new THREE.Vector3(2.3,1.95,5.2));controls.target.copy(p).add(new THREE.Vector3(0,1.02,0));}controls.update();for(const k of ['front','follow','wide','trailCam'])$(k).classList.toggle('selected',k===(mode==='kineticCam'?'front':mode))}
for(const k of ['front','follow','wide','trailCam'])$(k).onclick=()=>cameraPreset(k);
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen?.();
function movement(dt){if(!state.ped)return false;const dir=new THREE.Vector3();if(state.autoWalk){if(actor.position.z>=9.5){stopDemo();return false;}dir.set(0,0,1);}else{const z=new THREE.Vector3();camera.getWorldDirection(z);z.y=0;z.normalize();const r=new THREE.Vector3().crossVectors(z,Y).normalize();if(keys.has('w'))dir.add(z);if(keys.has('s'))dir.sub(z);if(keys.has('d'))dir.add(r);if(keys.has('a'))dir.sub(r);}if(dir.lengthSq()<.01)return false;dir.normalize();const prev=actor.position.clone();actor.position.addScaledVector(dir,dt*(runningNow()?4.7:1.75));actor.position.x=clamp(actor.position.x,-14.5,14.5);actor.position.z=clamp(actor.position.z,-11,11);const desired=Math.atan2(dir.x,dir.z);actor.rotation.y+=Math.atan2(Math.sin(desired-actor.rotation.y),Math.cos(desired-actor.rotation.y))*Math.min(1,dt*10);if(state.follow){const d=actor.position.clone().sub(prev);camera.position.add(d);controls.target.add(d)}return actor.position.distanceToSquared(prev)>1e-8;}
function startTrailDemo(run){if(!state.ped){note('Alege Male sau Female înainte de demo.',true);return;}stopDemo();trail.reset();actor.position.set(0,0,-6);actor.rotation.y=0;state.gaitPhase=0;state.autoWalk=true;state.autoRun=run;state.pose='idle';$('pose').value='idle';cameraPreset(state.trailVariant==='kinetic'?'kineticCam':'trailCam');}
$('walkDemo').onclick=()=>startTrailDemo(false);$('runDemo').onclick=()=>startTrailDemo(true);$('stopDemo').onclick=stopDemo;$('clearTrail').onclick=()=>{stopDemo();trail.reset();};
const layout=document.querySelector('.layout'),mobile=matchMedia('(max-width: 1050px)');
function setPane(pane){
 document.querySelectorAll('[data-pane]').forEach(b=>{const active=b.dataset.pane===pane;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});
 document.querySelectorAll('[data-inspector]').forEach(s=>s.hidden=s.dataset.inspector!==pane||(pane==='effect'&&(state.item?.engine==='cloak'&&!state.trailMode?!['cloakPanel'].includes(s.id):s.id==='cloakPanel'||(s.id==='trailPanel'?!state.trailMode:state.trailMode))));
 $('inspectorTitle').textContent={effect:state.trailMode?'Ground trail':'Effect settings',character:'Model & animation',scene:'Environment'}[pane];
}
document.querySelectorAll('[data-pane]').forEach(b=>b.onclick=()=>setPane(b.dataset.pane));
function panelOpen(name){return mobile.matches?$(name+'Panel').classList.contains('drawer-open'):!layout.classList.contains('hide-'+name);}
function setPanel(name,open){
 const other=name==='library'?'inspector':'library';
 if(mobile.matches){$(name+'Panel').classList.toggle('drawer-open',open);if(open)$(other+'Panel').classList.remove('drawer-open');$('drawerShade').hidden=!document.querySelector('.drawer-open');}
 else layout.classList.toggle('hide-'+name,!open);
 for(const p of ['library','inspector'])$(p+'Toggle').setAttribute('aria-expanded',String(panelOpen(p)));
}
for(const name of ['library','inspector']){$(name+'Toggle').onclick=()=>setPanel(name,!panelOpen(name));$('close'+name[0].toUpperCase()+name.slice(1)).onclick=()=>setPanel(name,false);}
function closeDrawers(){if(mobile.matches){setPanel('library',false);setPanel('inspector',false);}}
$('drawerShade').onclick=closeDrawers;document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawers();});
function syncPanels(){for(const name of ['library','inspector']){$(name+'Panel').classList.remove('drawer-open');$(name+'Toggle').setAttribute('aria-expanded',String(panelOpen(name)));}$('drawerShade').hidden=true;}
mobile.addEventListener('change',syncPanels);syncPanels();setPane('effect');
function lightMode(k){state.light=k;const config={studio:[0x171b21,1.3,3.8,1.5,1.15],day:[0x6a8297,2.2,4.0,1.2,1.10],night:[0x0b111c,.47,.8,1.2,1.0]}[k];scene.background.set(config[0]);scene.fog.color.set(config[0]);ambient.intensity=config[1];key.intensity=config[2];rim.intensity=config[3];renderer.toneMappingExposure=config[4];document.querySelectorAll('[data-light]').forEach(b=>b.classList.toggle('active',b.dataset.light===k));}
document.querySelectorAll('[data-light]').forEach(b=>b.onclick=()=>lightMode(b.dataset.light));$('grid').onchange=e=>gridParts.forEach(x=>x.visible=e.target.checked);$('shadow').onchange=e=>{renderer.shadowMap.enabled=e.target.checked;};
$('reset').onclick=()=>{stopDemo();trail.reset();actor.position.set(0,0,0);actor.rotation.set(0,0,0);state.time=0;state.playing=false;state.elapsed=state.gaitPhase=0;updatePlay();cameraPreset(state.trailMode?(state.trailVariant==='kinetic'?'kineticCam':'trailCam'):'front')};
let engine=null,engineRule='',frameCache=new Map(),textureCache=new Map(),imageCache=new Map(),spritePool=[],fxToken=0,loadedBytes=null,frameCount=0;
function nativeError(){return engine.UTF8ToString(engine._rk_error())}
function parseYPT(bytes){const p=engine._malloc(bytes.length);if(!p)throw Error('Memorie WASM insuficientă');try{engine.HEAPU8.set(bytes,p);if(!engine._rk_load(p,bytes.length))throw Error(nativeError());return JSON.parse(engine.UTF8ToString(engine._rk_names()));}finally{engine._free(p)}}
function clearTextures(){for(const t of textureCache.values())t.dispose();for(const t of imageCache.values())t.then(im=>im?.close?.()).catch(()=>{});textureCache.clear();imageCache.clear();}
function getImage(name){if(!name)return Promise.resolve(null);if(!imageCache.has(name)){const len=engine.ccall('rk_texture','number',['string'],[name]);const p=engine._rk_image();if(len&&p){const b=engine.HEAPU8.slice(p,p+len);imageCache.set(name,createImageBitmap(new Blob([b],{type:'image/png'})).catch(()=>null));}else imageCache.set(name,Promise.resolve(null));}return imageCache.get(name)}
function sampleRule(name,time){if(!engine||!name||time<0||time>8)return[];const frame=Math.round(time*60);const cacheKey=name+'|'+frame+'|'+state.scale.toFixed(2);let rows=frameCache.get(cacheKey);if(rows)return rows;if(engineRule!==name){if(!engine.ccall('rk_select','number',['string'],[name]))throw Error(nativeError());engineRule=name;}if(!engine._rk_seek(frame/60,state.scale))throw Error(nativeError());rows=JSON.parse(engine.UTF8ToString(engine._rk_frame())).filter(r=>r.slice(0,15).every(Number.isFinite)&&r[9]>.005&&Math.abs(r[3])>.001&&Math.abs(r[4])>.001);frameCache.set(cacheKey,rows);if(frameCache.size>350)frameCache.delete(frameCache.keys().next().value);return rows;}
const pendingTexture=new Set();let textureGeneration=0;
function frameTexture(row){
 const name=row[15],cols=Math.max(1,row[11]|0),rs=Math.max(1,row[12]|0),frame=clamp(row[10]|0,0,cols*rs-1),fu=!!row[13],fv=!!row[14];if(!name)return null;
 const k=[name,frame,cols,rs,fu,fv].join(':');if(textureCache.has(k))return textureCache.get(k);if(pendingTexture.has(k))return null;
 pendingTexture.add(k);const gen=textureGeneration;getImage(name).then(image=>{if(gen!==textureGeneration||!image)return;let t=new THREE.Texture(image);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.repeat.set((fu?-1:1)/cols,(fv?-1:1)/rs);t.offset.set((frame%cols+(fu?1:0))/cols,(Math.floor(frame/cols)+(fv?1:0))/rs);t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;textureCache.set(k,t);}).finally(()=>pendingTexture.delete(k));return null;
}
function sprite(i){if(!spritePool[i]){const m=new THREE.SpriteMaterial({transparent:true,opacity:1,depthWrite:false,depthTest:true,toneMapped:false});const o=new THREE.Sprite(m);fxGroup.add(o);spritePool[i]=o;}return spritePool[i]}
const offsetGTA=()=>new THREE.Vector3(clamp(Number($('ox').value)||0,-20,20),clamp(Number($('oy').value)||0,-20,20),clamp(Number($('oz').value)||0,-20,20));
const gameToThree=v=>new THREE.Vector3(v.x,v.z,-v.y);
function renderRows(rows,anchors,start=0){let i=start;for(const a of anchors){
 const boneSpace=a.bone&&$('followRotation').checked;let off=offsetGTA();off=boneSpace?off.applyQuaternion(a.q):gameToThree(off).applyQuaternion(actor.quaternion);
 for(const row of rows){if(i>=4500)break;const t=frameTexture(row);if(!t)continue;const o=sprite(i++);const p=new THREE.Vector3(row[0],row[1],row[2]);if(boneSpace)p.applyQuaternion(a.q);else p.copy(gameToThree(p)).applyQuaternion(actor.quaternion);o.position.copy(a.p).add(off).add(p);o.scale.set(Math.abs(row[3]),Math.abs(row[4]),1);o.material.rotation=row[5]*Math.PI/180;o.material.opacity=clamp(row[9],0,1);o.material.color.setRGB(clamp(row[6],0,2),clamp(row[7],0,2),clamp(row[8],0,2),THREE.LinearSRGBColorSpace);if(o.material.map!==t){o.material.map=t;o.material.needsUpdate=true;}o.visible=true;
 }
 }return i}
function blinkActive(){return !state.trailMode&&!state.item?.playback&&state.item?.id?.startsWith('void')&&!!state.pair&&$('sequence').checked&&$('blinkMovement')?.checked&&state.selectedBone==='root';}
function sequenceDelay(){if(state.item?.engine==='world')return state.item.delay/1000;if(state.item?.id==='heal-bandage-hands-v2')return .24;if(['reward-ascension-v6','reward-ascension-v5','reward-ascension-v4'].includes(state.item?.id))return .30;if(state.item?.id==='reward-ascension-v3')return .46;if(state.item?.id==='reward-ascension-v2')return .54;if(state.item?.id?.startsWith('void'))return (state.item.ms||300)/1000;if(state.item?.playback==='heal')return .35;return .46;}
function drawFX(){let n=0;
 if(state.item?.engine==='cloak'&&!state.trailMode){worldFX.clear();for(const sprite of spritePool)sprite.visible=false;frameCount=0;$('particles').textContent='Geometrie exactă · '+(renderer.isSoftware?'CPU':'WebGL');return;}
 if(state.item?.engine==='world'&&!state.trailMode){
  for(const s of spritePool)s.visible=false;
  const anchors=anchorIds().map(boneAnchor).map(a=>({...a,p:a.p.clone().add(gameToThree(offsetGTA()).applyQuaternion(actor.quaternion))}));
  const phase=$('sequence').checked?'sequence':state.rule;
  const dest=state.selectedBone==='root'?worldV(new THREE.Vector3(0,0,Number($('worldSpread').value)||0)):null;
  n=worldFX.render(state.time,anchors,camera,{scale:state.scale,phase,dest,effect:state.item.id,clip:state.item.clip,forward:worldV(new THREE.Vector3(0,0,1)),body:state.selectedBone==='root'});frameCount=n;$('particles').textContent=n+' world sprites';return;
 }worldFX.clear();
 if(state.trailMode||!engine||!state.rule||!state.item){for(const s of spritePool)s.visible=false;frameCount=0;return;}
 const anchors=anchorIds().map(boneAnchor);
 try{if(state.pair&&$('sequence').checked){const a=sampleRule(state.pair[0],state.time),b=sampleRule(state.pair[1],state.time-sequenceDelay());if(blinkActive()){let left=anchors.map(x=>({...x,p:x.p.clone().add(worldV(new THREE.Vector3(-1.75,0,0)))})),right=anchors.map(x=>({...x,p:x.p.clone().add(worldV(new THREE.Vector3(1.75,0,0)))}));n=renderRows(a,left);n=renderRows(b,right,n);}else{n=renderRows(a,anchors);n=renderRows(b,anchors,n);}}
 else n=renderRows(sampleRule(state.rule,state.time),anchors);
 }catch(e){if(state.playing){state.playing=false;updatePlay();note('RageKit: '+e.message,true)}}
 for(let i=n;i<spritePool.length;i++)spritePool[i].visible=false;$('particles').textContent=n+' PTFX';frameCount=n;
}
function updatePlay(){$('play').textContent=state.playing?'Ⅱ Pause':'▶ Play';$('play').disabled=!state.rule;$('export').disabled=!state.rule;$('copyNative').disabled=!state.rule;$('copyNative').textContent=(state.item?.engine==='world'||state.item?.sourcePreview)?'Copy preset JSON':'Copy native Lua';}
function updateDuration(){if(state.item?.engine==='cloak'){state.total=8;$('seek').max=8000;$('duration').textContent='8.00s';return;}if(state.item?.engine==='world'){state.total=state.item.clip?state.item.duration/1000:state.item.duration/1000-($('sequence').checked?0:state.item.delay/1000);if(state.item.clip&&state.clipReady&&!$('sequence').checked)state.total=window.FiveMWorldFX.duration({effect:state.item.id,phase:state.rule});$('seek').max=Math.round(state.total*1000);$('duration').textContent=state.total.toFixed(2)+'s';state.time=clamp(state.time,0,state.total);return;}state.total=state.item?.id?.startsWith('void')?2.3:state.item?.playback==='reward'?3.5:state.item?.playback==='heal'?3.0:5;state.total+=state.pair&&$('sequence').checked?sequenceDelay():0;$('seek').max=Math.round(state.total*1000);$('duration').textContent=state.total.toFixed(2)+'s';state.time=clamp(state.time,0,state.total)}
function togglePlay(){if(state.trailMode){if(state.autoWalk)stopDemo();else startTrailDemo(false);return;}if(!state.rule)return;if(state.item?.engine==='cloak'&&['activate','deactivate'].includes(state.cloakMode)&&state.time>=SWEEP_DURATION){selectCloakSequence();state.time=0;}if(state.time>=state.total)state.time=0;state.playing=!state.playing;updatePlay()}
$('play').onclick=togglePlay;$('restart').onclick=()=>{selectCloakSequence();state.time=0;state.playing=!!state.rule;updatePlay()};$('step').onclick=()=>{state.playing=false;state.time=Math.min(state.total,state.time+1/60);updatePlay()};$('seek').oninput=e=>{selectCloakSequence();state.playing=false;state.time=Number(e.target.value)/1000;updatePlay()};$('scale').oninput=e=>{state.scale=Number(e.target.value);$('scaleLabel').textContent=state.scale.toFixed(2)+'×';frameCache.clear()};$('rule').onchange=e=>{state.rule=e.target.value;$('sequence').checked=false;state.time=0;updateDuration();updatePlay()};$('sequence').onchange=()=>{state.time=0;updateDuration()};
let trailItems=[];
const trailKey=e=>e.style||e.version;
const surfaceTrail=v=>window.FiveMFootStyles.valid(v)&&v!=='ember';
state.trailVariant='v2';state.shoeProfile='sport';
function renderLibrary(){const search=$('search').value.toLowerCase();$('effects').replaceChildren();const match=[...trailItems,...state.items].filter(it=>(state.filter==='all'||(state.filter==='void'?it.id.startsWith('void'):it.playback===state.filter))&&[it.title,it.subtitle,...(it.tags||[])].join(' ').toLowerCase().includes(search));for(const it of match){let b=document.createElement('button');const isTrail=it.playback==='trail',active=isTrail?state.trailMode&&state.trailVariant===trailKey(it):!state.trailMode&&state.item?.id===it.id;b.className='effectCard'+(active?' active':'');b.dataset.effect=it.id;b.setAttribute('aria-pressed',String(active));b.innerHTML='<img loading="lazy" alt=""><span><strong></strong><small></small></span>';b.querySelector('img').src=isTrail?(it.style?'../footsteps/styles-assets/':it.version==='v3'?'../footsteps/v3/assets/':'../footsteps/assets/')+it.asset+'.png?v=soles35':it.engine==='world'&&!it.clip?'../lab/world/assets/'+(it.asset||'void-mist')+'.png':'../v18/library/'+it.thumb;if(it.engine==='cloak')b.querySelector('img').remove();b.querySelector('strong').textContent=it.title;b.querySelector('small').textContent=it.subtitle+' · '+it.version+(it.nativeState==='quarantined'?' · Native quarantined':it.engine==='ypt'?' · Native experimental':'');b.onclick=()=>{closeDrawers();if(isTrail)selectTrail(it);else loadEffect(it);};$('effects').append(b);}if(!match.length){const p=document.createElement('p');p.className='muted';p.textContent='Niciun efect găsit.';$('effects').append(p)}$('libraryCount').textContent=(state.items.length+trailItems.length)+' efecte · Cloak preview';}
function refreshShoeDisplay(){
 const p=window.FiveMFootTrail.PROFILES[state.shoeProfile],v=state.trailVariant,custom=surfaceTrail(v),d=window.FiveMFootStyles.TYPES[custom?v:'ember'];
 $('trailShoeRow').hidden=!(custom||v==='v3');
 if(custom){$('trailHeatSwatch').src='../footsteps/styles-assets/'+v+'-'+state.shoeProfile+'-0.png?v=soles35';$('trailScorchSwatch').src='../footsteps/styles-assets/'+v+'-'+state.shoeProfile+'-0.png?v=soles35';}
 else if(v==='v3'){$('trailHeatSwatch').src='../footsteps/v3/assets/'+p.heat+'.png';$('trailScorchSwatch').src='../footsteps/v3/assets/'+p.heat+'.png';}
 else{const name=v==='v1'?'heat':'ember-heat-v2';$('trailHeatSwatch').src=$('trailScorchSwatch').src='../footsteps/assets/'+name+'.png';}
 $('trailDimensions').textContent=custom||v==='v3'?p.width.toFixed(2)+' × '+p.length.toFixed(2)+' m':v==='v2.2'?'0.31 × 0.47 m':'0.38 × 0.58 m';
 $('trailLife').textContent=d.life+' s';$('trailFade').textContent=d.fadeTail+' s';
}
for(const [id,p] of Object.entries(window.FiveMFootTrail.PROFILES)){const o=document.createElement('option');o.value=id;o.textContent=p.label;$('trailShoe').append(o);}
$('trailShoe').onchange=()=>{state.shoeProfile=$('trailShoe').value;trail.setProfile(state.shoeProfile);refreshShoeDisplay();};
function selectTrail(item=trailItems[0]){
 state.cloak=null;equipment.rig.visible=false;for(const a of state.cloakImports||[])a.group.visible=false;++fxToken;state.trailMode=true;state.trailVariant=trailKey(item);state.playing=false;state.time=0;stopDemo();trail.setVariant(state.trailVariant);trail.setProfile(state.shoeProfile);trail.toggle(true);trail.reset();
 for(const sprite of spritePool)sprite.visible=false;
 $('fxTransport').hidden=true;$('trailTransport').hidden=false;$('export').hidden=false;$('export').disabled=false;$('resourceLink').hidden=false;$('resourceLink').href='../lab/download-v3.7.html';
 $('trailTitle').textContent=item.title+(item.style==='kinetic'?' · Aura + Footprints':' · Footprints');$('trailHeatSwatch').src='../footsteps/assets/'+item.asset+'.png';$('trailScorchSwatch').src='../footsteps/assets/'+(item.version!=='v1'?'ember-scorch-v2':'scorch')+'.png';
 $('trailSmokeRow').hidden=!(['smoke','kinetic'].includes(item.style)||!item.style&&item.version!=='v1');$('trailSmokeCount').textContent='0';
 $('trailDescription').textContent=item.style?window.FiveMFootStyles.TYPES[item.style].description+' Geometrie, texturi și animație comune cu FiveM; iluminarea și contactele depind de motor.':item.version==='v3'?'Alege talpa. Urmele deja create păstrează profilul lor. Aceleași texturi, dimensiuni, fum și răcire ca resource-ul FiveM V3.':item.version!=='v1'?'Urme carbonizate, fum cald vertical și scântei discrete. Mergi cu WASD sau pornește demo-ul.':'Versiunea incandescentă originală.';
 refreshShoeDisplay();setPane('effect');renderLibrary();cameraPreset(state.trailVariant==='kinetic'?'kineticCam':'trailCam');note(item.title+' · world space. Alege un ped și mergi.');trail.load(state.trailVariant).catch(e=>note('Texturile footprint nu s-au încărcat.',true));
}
function exitTrail(){state.trailMode=false;stopDemo();trail.toggle(false);$('fxTransport').hidden=false;$('trailTransport').hidden=true;$('export').hidden=false;setPane('effect');}
$('search').oninput=renderLibrary;document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));renderLibrary()});
async function loadWorld(item){
 const token=++fxToken;state.playing=false;exitTrail();worldFX.clear();for(const sprite of spritePool)sprite.visible=false;
 state.clipReady=false;state.item=item;setPane('effect');state.names=item.rules;state.pair=item.rules.length===2?item.rules:null;state.rule=item.rules[0];state.time=0;state.scale=1;
 $('rule').replaceChildren(...state.names.map(n=>{const o=document.createElement('option');o.textContent=n;o.value=n;return o;}));$('rule').disabled=false;
 $('sequenceRow').hidden=!state.pair;$('sequence').checked=true;$('blinkRow').hidden=true;$('worldSpreadRow').hidden=item.category!=='blink'||!state.pair;$('worldSpread').value='0';
 $('activeEffect').textContent=item.label;$('effectInfo').textContent=item.clip?'FiveM · 60 Hz · '+(item.duration/1000).toFixed(2)+' s':'FiveM · world space';
 $('compareRow').hidden=!item.clip;$('compare').checked=false;$('followRotation').parentElement.hidden=true;$('resourceLink').hidden=false;$('resourceLink').href='../lab/download-v3.7.html';
 $('openEditor').href=item.clip?'../v18/?effect='+item.id:'../lab/README-v3.md';$('boneSearch').value='';setBone(defaultAnchor(),false);$('scale').value='1';$('scaleLabel').textContent='1.00×';
 updateDuration();renderLibrary();updatePlay();cameraPreset(['reward-ascension-v5','reward-ascension-v6','reward-ascension-v7-world'].includes(item.id)?'wide':'front');
 try{await worldFX.load(item);if(token===fxToken){state.clipReady=true;state.time=0;state.playing=true;updateDuration();updatePlay();note(item.title+' · preset FiveM încărcat.');}}catch(e){if(token===fxToken)note('World textures: '+e.message,true);}
}
$('compare').onchange=async()=>{
 const entry=state.items.find(i=>i.id===state.item?.id);if(!entry?.clip)return;
 const useSource=$('compare').checked;
 if(useSource&&!engine){$('compare').checked=false;note('Decodorul pentru comparație se încarcă.',true);return;}
 const t=state.time,playing=state.playing,scale=state.scale,bone=state.selectedBone,phase=$('sequence').checked?'sequence':state.rule,spread=Number($('worldSpread').value);
 await loadEffect(useSource?{...entry,engine:'source',rules:entry.sourceRules,sourcePreview:true}:entry);
 if(state.item.id!==entry.id)return;
 $('compare').checked=!!state.item.sourcePreview;
 state.scale=scale;$('scale').value=scale;$('scaleLabel').textContent=scale.toFixed(2)+'×';setBone(bone,false);
 $('worldSpread').value=spread;$('sequence').checked=phase==='sequence';
 if(state.pair&&phase!=='sequence'){state.rule=state.pair[phase.endsWith('arrival')?1:0];$('rule').value=state.rule;}
 updateDuration();state.time=Math.min(t,state.total);state.playing=playing;updatePlay();
};
const cloakItem={id:'optical-cloak-v1',engine:'cloak',playback:'cloak',category:'cloak',version:'v7',title:'Predator Cloak',subtitle:'3 variante · camuflaj optic',tags:['cloak','camuflaj','Predator','invisibility','backpack','weapon']};
function cloakOptions(){return {time:state.time,flowTime:performance.now()/1000,variant:$('cloakVariant').value,mode:$('cloakHold').checked?'hold':state.cloakMode||'sequence',fromAmount:state.cloakFrom,strength:Number($('cloakStrength').value),turbulence:Number($('cloakFlow').value),rim:Number($('cloakRim').value),edgeWidth:Number($('cloakEdgeWidth').value),dispersion:state.cloakDispersion??SETTINGS.dispersion,showMask:$('cloakMask').checked,motion:state.cloakMotion||0};}
function refreshEquipment(){equipment.set($('cloakBag').value,$('cloakWeapon').value,$('cloakTactical').checked);}
for(const id of ['cloakBag','cloakWeapon','cloakTactical'])$(id).onchange=refreshEquipment;
$('cloakAttachFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{if(file.size>50e6)throw Error('GLB depășește 50 MB');const gltf=await loader.parseAsync(await file.arrayBuffer(),'');const root=gltf.scene;root.name=file.name;
 root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root,true);if(box.isEmpty())throw Error('GLB fără mesh');
 const group=new THREE.Group();group.add(root);const id=$('cloakAttachBone').value;actor.add(group);state.cloakImports??=[];state.cloakImports.push({group,id});note('Accesoriu încărcat la scară originală în metri. Originea GLB trebuie să fie punctul de atașare.');
 }catch(err){note(err.message,true);}
};
$('cloakClearImports').onclick=()=>{for(const a of state.cloakImports||[]){actor.remove(a.group);disposeObject(a.group);}state.cloakImports=[];};
function transitionCloak(activating){
 const current=cloakOptions();state.cloakFrom=envelope(current.time,current.mode,current.fromAmount);
 state.cloakMode=activating?'activate':'deactivate';$('cloakHold').checked=false;
 state.time=0;state.playing=true;updatePlay();
}
$('cloakActivate').onclick=()=>transitionCloak(true);
$('cloakDeactivate').onclick=()=>transitionCloak(false);
$('cloakHold').onchange=()=>{state.cloakMode='sequence';state.cloakFrom=0;};
function syncCloakControls(){
 const active=state.item?.engine==='cloak'&&!state.trailMode;$('cloakControls').hidden=!active;if(!active)return;
 const options=cloakOptions(),amount=envelope(options.time,options.mode,options.fromAmount),changing=state.playing&&['activate','deactivate'].includes(options.mode);
 const status=!state.ped?'ALEGE PERSONAJUL':changing?(options.mode==='activate'?'SE ACTIVEAZĂ…':'SE DEZACTIVEAZĂ…'):amount>.999?'ACTIV':amount<.001?'OPRIT':'TRANZIȚIE';
 if($('cloakState').textContent!==status)$('cloakState').textContent=status;
 $('cloakControls').dataset.state=amount>.999?'on':changing?'transition':'off';
 $('cloakActivate').disabled=!state.ped||(!changing&&amount>.999);$('cloakDeactivate').disabled=!state.ped||(!changing&&amount<.001);
 $('cloakActivate').setAttribute('aria-pressed',String(amount>.999));$('cloakDeactivate').setAttribute('aria-pressed',String(amount<.001));
}
function refreshCloakControls(){
 $('cloakVariantInfo').textContent={adaptive:'Aproape invizibil pe loc. Mișcarea dezvăluie distorsiunea fundalului.',classic:'Varianta anterioară: contur și refracție vizibile inclusiv pe loc.',glass:'Fundal deformat prin siluetă, fără reflexii de material sau pete de lumină.'}[$('cloakVariant').value];
 for(const [id,key] of [['cloakStrength','strength'],['cloakFlow','turbulence'],['cloakRim','rim'],['cloakEdgeWidth','edgeWidth']])$(id+'Value').textContent=Number($(id).value).toFixed(key==='strength'?0:2);
 for(const b of document.querySelectorAll('[data-cloak-preset]')){const p=PRESETS[b.dataset.cloakPreset],active=Number($('cloakStrength').value)===p.strength&&Number($('cloakFlow').value)===p.turbulence&&Number($('cloakRim').value)===p.rim;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));}
}
for(const b of document.querySelectorAll('[data-cloak-preset]'))b.onclick=()=>{const p=PRESETS[b.dataset.cloakPreset];$('cloakStrength').value=p.strength;$('cloakFlow').value=p.turbulence;$('cloakRim').value=p.rim;state.cloakDispersion=p.dispersion;refreshCloakControls();};
for(const id of ['cloakStrength','cloakFlow','cloakRim','cloakEdgeWidth'])$(id).oninput=refreshCloakControls;
$('cloakVariant').onchange=refreshCloakControls;
const cloakParams=new URLSearchParams(location.search),initialVariant=cloakParams.get('variant')||(cloakParams.get('v')==='predator5'?'classic':'adaptive');if(['adaptive','classic','glass'].includes(initialVariant))$('cloakVariant').value=initialVariant;
refreshCloakControls();
function selectCloakSequence(){if(state.item?.engine==='cloak'&&!state.trailMode){state.cloakMode='sequence';state.cloakFrom=0;$('cloakHold').checked=false;}}

function loadCloak(item){
 if(!renderer.isSoftware&&!cloakGPU)cloakGPU=createCloakPreview(renderer);
 if(cloakGPU?.error){cloakGPU.reset();state.cloakErrorReported=false;}
 ++fxToken;state.playing=false;exitTrail();worldFX.clear();state.item=item;state.cloakMode='off';state.cloakFrom=0;state.cloakMotion=0;$('cloakHold').checked=false;state.rule='cloak';state.pair=null;state.time=0;state.cloak=cloakOptions();equipment.rig.visible=true;
 $('fxTransport').hidden=true;$('activeEffect').textContent=item.title;$('effectInfo').textContent='Browser · geometrie reală · FiveM în integrare';$('openEditor').href='../cloak/README.md';$('resourceLink').hidden=true;
 $('copyNative').disabled=true;$('export').disabled=false;$('compareRow').hidden=true;$('sequenceRow').hidden=true;$('blinkRow').hidden=true;$('worldSpreadRow').hidden=true;
 refreshEquipment();setPane('effect');updateDuration();updatePlay();renderLibrary();cameraPreset('front');
 note('Masca folosește toate mesh-urile vizibile ale personajului și accesoriilor. FiveM necesită un furnizor de geometrie identică.');
}
async function loadEffect(item,localFile=null){
 state.cloak=null;equipment.rig.visible=false;for(const a of state.cloakImports||[])a.group.visible=false;
 if(item.engine==='cloak'){for(const a of state.cloakImports||[])a.group.visible=true;return loadCloak(item);}

 if(item.engine==='world')return loadWorld(item);
 $('worldSpreadRow').hidden=true;worldFX.clear();
 const token=++fxToken;state.playing=false;updatePlay();note('Încarc '+item.title+'…');
 try{if(!engine)throw Error('RageKit nu este încă inițializat.');let bytes;if(localFile){if(localFile.size>100*1024*1024)throw Error('Fișierul depășește 100 MB.');bytes=new Uint8Array(await localFile.arrayBuffer());}else{const r=await fetch('../'+item.release+'/'+item.ypt);if(!r.ok)throw Error('YPT HTTP '+r.status);bytes=new Uint8Array(await r.arrayBuffer());}
 if(token!==fxToken)return;
 if(item.sha256&&globalThis.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',bytes);const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==item.sha256)throw Error('SHA-256 nu corespunde catalogului.');}if(token!==fxToken)return;
 const names=parseYPT(bytes);$('compareRow').hidden=!item.sourcePreview;$('compare').checked=!!item.sourcePreview;$('followRotation').parentElement.hidden=!!item.sourcePreview;$('followRotation').checked=false;if(!names.length)throw Error('YPT fără reguli');exitTrail();loadedBytes=bytes;state.item=item;setPane('effect');state.names=names;engineRule='';frameCache.clear();textureGeneration++;clearTextures();pendingTexture.clear();for(const s of spritePool)s.visible=false;
 const depart=names.find(n=>n.endsWith('_departure')),arrival=depart&&names.find(n=>n===depart.slice(0,-10)+'_arrival');state.pair=depart&&arrival?[depart,arrival]:null;state.rule=depart||names[0];$('rule').replaceChildren(...names.map(n=>new Option(n,n)));$('rule').value=state.rule;$('rule').disabled=false;$('sequenceRow').hidden=!state.pair;$('sequence').checked=!!state.pair;if($('blinkRow'))$('blinkRow').hidden=!(state.pair&&item.id.startsWith('void'));if($('blinkMovement'))$('blinkMovement').checked=false;$('activeEffect').textContent=item.title+' · '+(item.subtitle||'YPT import');$('effectInfo').textContent=names.length+' reguli · '+Math.round(bytes.length/1024)+' KB · '+(item.sha256?'YPT catalog':'local YPT');$('resourceLink').hidden=!item.zip;if(item.zip)$('resourceLink').href=item.sourcePreview?'../lab/download-v3.7.html':'../'+item.release+'/'+item.zip;$('openEditor').href=item.id==='reward-ascension-v6'?'../v18/?effect='+encodeURIComponent(item.id):item.release?'../'+item.release+'/?effect='+encodeURIComponent(item.id):'../v18/?view=studio';
 $('boneSearch').value='';setBone(defaultAnchor(),false);
 state.scale=1;$('scale').value='1';$('scaleLabel').textContent='1.00×';state.time=0;updateDuration();renderLibrary();state.playing=true;updatePlay();note(item.title+' · YPT original decodat. '+(state.pair?'Secvență în 2 faze (preview).':''));
 if(['reward-ascension-v5','reward-ascension-v6','reward-ascension-v7-world'].includes(item.id))cameraPreset('wide');
 }catch(e){if(token===fxToken){note('Eroare YPT: '+e.message,true);updatePlay();}}
}
$('yptFile').onchange=e=>{const f=e.target.files[0];if(f)loadEffect({id:'local-'+Date.now(),title:f.name,subtitle:'Local import',ypt:f.name},f);e.target.value=''};
async function bootEngine(){
 try{
  const r=await fetch(catalogURL,{cache:'no-store'});if(!r.ok)throw Error('Catalog HTTP '+r.status);const data=await r.json();
  data.effects.push(cloakItem);trailItems=data.effects.filter(x=>x.engine==='trail');state.items=data.effects.filter(x=>x.engine!=='trail');
  renderLibrary();const requested=new URL(location.href).searchParams.get('effect'),chosenTrail=trailItems.find(i=>i.id===requested);
  if(chosenTrail)selectTrail(chosenTrail);
  const first=state.items.find(i=>i.id===requested)||state.items.find(i=>i.engine==='world');
  if(!chosenTrail&&['world','cloak'].includes(first?.engine))await loadEffect(first);
  try{engine=await createRageKit({locateFile:n=>'../v12/'+n});$('engine').textContent='RageKit + shared world-space · '+(renderer.isSoftware?'CPU':'WebGL');$('engineDot').classList.add('ready');}
  catch(e){$('engine').textContent='World-space ready · YPT decoder unavailable';note('YPT decoder: '+e.message,true);}
  if(!chosenTrail&&first&&!['world','cloak'].includes(first.engine))await loadEffect(first);
  if(!chosenTrail&&state.item?.id===first?.id&&first?.engine!=='cloak'){state.playing=false;state.time=0;updatePlay();}
 }catch(e){note('Catalog: '+e.message,true);}
}
function nativeConfig(){if(state.item?.engine==='cloak'&&!state.trailMode)return {format:VERSION,visualRevision:VISUAL_REVISION,id:cloakItem.id,geometry:'exact-equipped-meshes',requires:'fivem-exact-geometry-provider',nativeValidated:false,settings:{...cloakOptions(),time:undefined,flowTime:undefined,fromAmount:undefined,motion:undefined},testEquipment:{bag:$('cloakBag').value,weapon:$('cloakWeapon').value,tactical:$('cloakTactical').checked}};if(state.trailMode){const item=trailItems.find(i=>trailKey(i)===state.trailVariant);return {format:'fivem-ro-vfxlab-v2',id:item.id,engine:'trail',phase:'sequence',bones:[null],offset:[0,0,0],scale:1,spread:0,profile:state.shoeProfile,previewOnly:true};}const item=state.item;if(item.engine==='world'||item.sourcePreview)return {format:'fivem-ro-vfxlab-v2',id:item.id,engine:'world',phase:$('sequence').checked||!state.pair?'sequence':state.rule.endsWith('arrival')?'arrival':'departure',bones:anchorIds().map(x=>x==='root'?null:Number(x)),offset:offsetGTA().toArray(),scale:state.scale,spread:Number($('worldSpread').value),previewOnly:true};const ids=anchorIds().map(x=>x==='root'?null:Number(x));if(ids.some(x=>x!==null&&!Number.isInteger(x)))throw Error('Bone-ul selectat nu are un ID numeric GTA.');return {format:'fivem-ro-vfxlab-v2',id:item.id,engine:'ypt',phase:$('sequence').checked?'sequence':state.rule?.endsWith('_arrival')?'arrival':'departure',dictionary:item.ypt.replace(/\.ypt$/i,''),effect:state.rule,rules:state.pair&&$('sequence').checked?state.pair:[state.rule],secondDelay:state.pair&&$('sequence').checked?sequenceDelay():0,model:state.sex==='male'?'mp_m_freemode_01':state.sex==='female'?'mp_f_freemode_01':'custom',bones:ids,attachmentMode:state.selectedBone==='root'?'fullBody':'bones',origin:state.selectedBone==='root'?'modelBoundsFloorCenter':'bone',offset:offsetGTA().toArray(),scale:state.scale,followBoneRotation:$('followRotation').checked,blinkPreview:blinkActive(),previewOnly:true};}
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('export').onclick=()=>{if(state.rule||state.trailMode)try{download('fivem-devkit-attachment.json',JSON.stringify(nativeConfig(),null,2),'application/json');}catch(e){note(e.message,true);}};
$('presetFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  const c=JSON.parse(await f.text()),entry=[...trailItems,...state.items].find(i=>i.id===c.id);
  if(!entry)throw Error('Preset ID absent from shared catalog');
  if(entry.engine==='trail'){selectTrail(entry);if(window.FiveMFootTrail.PROFILES[c.profile]){$('trailShoe').value=c.profile;state.shoeProfile=c.profile;trail.setProfile(c.profile);refreshShoeDisplay();}return;}
  if(entry.engine!=='cloak'&&(!Array.isArray(c.offset)||c.offset.length!==3||!c.offset.every(Number.isFinite)||!Array.isArray(c.bones)))throw Error('Invalid preset fields');
  if(entry.engine==='cloak'){loadCloak(entry);const s=c.settings||{};$('cloakVariant').value=['adaptive','classic','glass'].includes(s.variant)?s.variant:c.visualRevision==='predator-5'?'classic':'adaptive';for(const [id,k] of [['cloakStrength','strength'],['cloakFlow','turbulence'],['cloakRim','rim'],['cloakEdgeWidth','edgeWidth']])if(Number.isFinite(s[k]))$(id).value=s[k];if(Number.isFinite(s.dispersion))state.cloakDispersion=s.dispersion;refreshCloakControls();return;}
  await loadEffect(entry);state.playing=false;state.time=0;
  let id='root',ids=c.bones.filter(x=>x!==null);
  if(ids.length===1)id=String(ids[0]);else if(ids.length===2&&ids.includes(18905)&&ids.includes(57005))id='bothHands';else if(ids.length===2&&ids.includes(14201)&&ids.includes(52301))id='bothFeet';else if(ids.length===2&&ids.includes(61163)&&ids.includes(28252))id='bothForearms';else if(ids.length)throw Error('This bone pair is not supported by the browser selector');
  setBone(id,false);
  for(let i=0;i<3;i++)$(['ox','oy','oz'][i]).value=clamp(c.offset[i],-3,3);
  state.scale=clamp(Number(c.scale)||1,.1,4);$('scale').value=state.scale;$('scaleLabel').textContent=state.scale.toFixed(2)+'×';frameCache.clear();
  $('sequence').checked=c.phase==='sequence';
  if(state.pair&&c.phase!=='sequence'){state.rule=state.pair[c.phase==='arrival'?1:0];$('rule').value=state.rule;}
  if(entry.engine==='world')$('worldSpread').value=clamp(Number(c.spread)||0,0,10);
  updateDuration();updatePlay();note('Preset imported. Play to preview.');
 }catch(err){note('Preset import: '+err.message,true);}
};
function luaQuote(s){return '"'+String(s).replace(/[\\"]/g,'\\$&').replace(/[\r\n]/g,' ')+'"'}
function luaSnippet(){const c=nativeConfig(),[x,y,z]=c.offset;if(c.engine==='world')return '-- Use /vfxlab and select the catalog effect ID; import these settings manually.\n-- '+JSON.stringify(c)+'\n';
 const lines=['-- FiveM client-side visual effect; stream the matching YPT.','-- Full Body centers the ground-authored effect at the model bounds; check native offsets on your ped.','local dict = '+luaQuote(c.dictionary),'local ped = PlayerPedId()','if not DoesEntityExist(ped) then return end','RequestNamedPtfxAsset(dict)','local deadline = GetGameTimer() + 5000','while not HasNamedPtfxAssetLoaded(dict) and GetGameTimer() < deadline do Wait(0) end','if not HasNamedPtfxAssetLoaded(dict) then return end'];
 if(c.bones.includes(null))lines.push('local minDim, maxDim = GetModelDimensions(GetEntityModel(ped))','local cx, cy, cz = (minDim.x + maxDim.x) / 2.0, (minDim.y + maxDim.y) / 2.0, minDim.z');
 lines.push('local function play(rule)','    if not DoesEntityExist(ped) then return end');
 for(const b of c.bones)if(b===null)lines.push('    UseParticleFxAssetNextCall(dict)','    StartParticleFxNonLoopedOnEntity(rule, ped, cx + ('+x+'), cy + ('+y+'), cz + ('+z+'), 0.0, 0.0, 0.0, '+c.scale+', false, false, false)');
 else lines.push('    local bone = GetPedBoneIndex(ped, '+b+')','    if bone ~= -1 then','        UseParticleFxAssetNextCall(dict)','        StartParticleFxNonLoopedOnPedBone(rule, ped, '+[x,y,z,0,0,0].join(', ')+', bone, '+c.scale+', false, false, false)','    end');
 lines.push('end','play('+luaQuote(c.rules[0])+')');if(c.rules[1])lines.push('Wait('+Math.round(c.secondDelay*1000)+')','play('+luaQuote(c.rules[1])+')');return lines.join('\n')+'\n';
}
$('copyNative').onclick=async()=>{if(!state.rule)return;if(state.item?.engine==='cloak'){try{await navigator.clipboard.writeText(JSON.stringify(nativeConfig(),null,2));note('Preset copiat. Integrarea FiveM necesită geometria outfitului.');}catch(e){note(e.message,true);}return;}try{await navigator.clipboard.writeText((state.item?.engine==='world'||state.item?.sourcePreview)?JSON.stringify(nativeConfig(),null,2):luaSnippet());note('Preset copiat.');}catch(e){try{(state.item?.engine==='world'||state.item?.sourcePreview)?download('fivem-devkit-attachment.json',JSON.stringify(nativeConfig(),null,2),'application/json'):download('fivem-devkit-attachment.lua',luaSnippet(),'text/plain');note('Preset descărcat.')}catch(err){note(err.message,true)}}};
// NUI is an isolated overlay. No real network, API credentials or server effects.
const nuiSample='<!doctype html><html><head><style>body{margin:0;font:14px system-ui;color:#f0fff4}.hud{position:absolute;left:20px;bottom:52px;padding:14px;background:#11201ce8;border:1px solid #6c987c;border-radius:8px;min-width:170px}.bar{height:6px;background:#30473a;margin:5px 0 12px}.bar i{display:block;background:#7de6a1;height:100%;width:84%}button{background:#a3e6ba;color:#17291d;border:none;border-radius:4px;padding:6px 9px}</style></head><body><div class="hud"><b>Health <span id="health">84%</span></b><div class="bar"><i id="bar"></i></div><b id="cash">$1,250</b><p><button onclick="fetch(\x27https://\x27+GetParentResourceName()+\x27/reward\x27,{method:\x27POST\x27,body:JSON.stringify({action:\x27test\x27})})">Test callback</button></p></div><script>window.addEventListener("message",e=>{let d=e.data;if(d.action==="update"){if(Number.isFinite(d.health)){health.textContent=d.health+"%";bar.style.width=Math.max(0,Math.min(100,d.health))+"%"}if(Number.isFinite(d.cash))cash.textContent="$"+d.cash.toLocaleString("en-US")}});<\/script></body></html>';
$('nuiHtml').value=nuiSample;
function nuiLog(msg){const p=$('nuiLog');p.textContent+=new Date().toLocaleTimeString()+' · '+msg+'\n';p.scrollTop=p.scrollHeight;}
function runNui(){const text=$('nuiHtml').value;if(text.length>2000000){note('NUI mai mare de 2 MB.',true);return}const doc=new DOMParser().parseFromString(text,'text/html');const csp=doc.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'";const sc=doc.createElement('script');sc.textContent="window.GetParentResourceName=()=> 'devkit';window.fetch=async (url,opt={})=>{let u=new URL(String(url));if(u.protocol!=='https:'||u.hostname!=='devkit')throw Error('External requests disabled');let body=opt.body;try{body=JSON.parse(body)}catch{}parent.postMessage({__devkit:true,callback:u.pathname,body},'*');return new Response(JSON.stringify({ok:true,mock:true}),{headers:{'Content-Type':'application/json'}})};window.onerror=m=>parent.postMessage({__devkit:true,error:String(m)},'*');";doc.head.prepend(sc);doc.head.prepend(csp);$('nuiFrame').srcdoc='<!doctype html>'+doc.documentElement.outerHTML;$('nuiFrame').hidden=false;nuiLog('NUI preview started');}
$('toggleNui').onclick=()=>{$('nuiPanel').hidden=false;$('nuiPanel').scrollIntoView({behavior:'smooth',block:'nearest'});if(!$('nuiFrame').srcdoc)runNui();else $('nuiFrame').hidden=false;};
$('closeNui').onclick=()=>{$('nuiPanel').hidden=true;$('nuiFrame').hidden=true;};$('runNui').onclick=runNui;$('nuiFile').onchange=async e=>{const f=e.target.files[0];if(f&&f.size<2e6){$('nuiHtml').value=await f.text();runNui();}e.target.value=''};
$('sendNui').onclick=()=>{try{const d=JSON.parse($('nuiMessage').value);$('nuiFrame').contentWindow.postMessage(d,'*');nuiLog('SendNUIMessage '+JSON.stringify(d));}catch(e){nuiLog(e.message);}};
window.addEventListener('message',e=>{if(e.source===$('nuiFrame').contentWindow&&e.data?.__devkit)nuiLog(e.data.callback?'Callback '+e.data.callback+' '+JSON.stringify(e.data.body):'Error '+e.data.error)});
function resize(){const w=$('stage').clientWidth,h=$('stage').clientHeight;if(w&&h){if(!renderer.isSoftware)renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.4,Math.sqrt(2073600/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}}
new ResizeObserver(resize).observe($('stage'));resize();
let last=performance.now(),fpsAt=last,frames=0;
function tick(now){const elapsed=Math.max(0,Math.min(1.0,(now-last)/1000)),dt=Math.min(.12,elapsed);last=now;
 let moving=false;const stepping=state.trailMode&&(state.autoWalk||[...'wasd'].some(k=>keys.has(k)));const count=stepping?Math.max(1,Math.ceil(elapsed/.10)):1;const step=stepping?elapsed/count:dt;
 if(state.playing){const oneShot=state.item?.engine==='cloak'&&!state.trailMode&&['activate','deactivate'].includes(state.cloakMode),limit=oneShot?SWEEP_DURATION:state.total;state.time+=elapsed*(oneShot?1:Number($('speed').value));if(state.time>=limit){if(!oneShot&&$('loop').checked)state.time%=state.total;else{state.time=limit;state.playing=false;updatePlay()}}}
 for(let i=0;i<count;i++){moving=movement(step);updatePose(step,moving);if(state.trailMode)trail.sample({moving,phase:state.gaitPhase,bone:name=>byName(name)?.getWorldPosition(new THREE.Vector3()),foot:side=>byName('SKEL_'+side+'_Foot')?.getWorldPosition(new THREE.Vector3()),toe:side=>byName('SKEL_'+side+'_Toe0')?.getWorldPosition(new THREE.Vector3()),forward:worldV(new THREE.Vector3(0,0,1)),now:now/1000-(count-1-i)*step});}controls.update();skeletonFrame();drawFX();if(state.trailMode){const f=trail.frame(now/1000,camera);$('trailCounter').textContent=f.count+' / 10 urme';$('trailPanelCount').textContent=f.count+' / 10';$('trailSmokeCount').textContent=String(f.smokeCount);$('trailContacts').textContent=f.contacts+' contacte';$('trailState').textContent=!state.ped?'Alege un ped.':!f.ready?'Încarc texturile…':moving?(runningNow()?'Alergare':'Mers'):f.count?'Urmele se estompează automat.':state.trailVariant==='kinetic'?'Aura activă · WASD sau demo':'Gata · WASD sau demo';$('particles').textContent=f.count+(state.trailVariant==='kinetic'?' KINETIC FOOTPRINTS':' FOOTPRINTS')+(state.trailVariant==='v2'?' · '+f.smokeCount+' SMOKE':'');}if(state.item?.engine==='cloak'&&!state.trailMode){
 equipment.rig.visible=!!state.ped;equipment.update();
 for(const a of state.cloakImports||[]){const b=boneAnchor(a.id);a.group.position.copy(actor.worldToLocal(b.p.clone()));a.group.quaternion.copy(actor.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.q));}
 const targetMotion=moving?(runningNow()?1:.5):state.pose==='run'?1:state.pose==='walk'?.5:0;state.cloakMotion=advanceMotion(state.cloakMotion||0,targetMotion,elapsed);
 state.cloak=cloakOptions();
 }else state.cloak=null;
 syncCloakControls();
 updateCloakBackdrop();
 const rendered=state.cloak&&state.ped&&!renderer.isSoftware?cloakGPU.render(scene,camera,actor,state.cloak):renderer.render(scene,camera);if(cloakGPU?.error&&!state.cloakErrorReported){state.cloakErrorReported=true;state.playing=false;updatePlay();note('Camuflajul GPU nu a putut fi redat. Arena rămâne vizibilă. '+cloakGPU.error,true);}$('time').textContent=state.time.toFixed(2)+'s';$('seek').value=Math.round(state.time*1000);$('coords').textContent='X '+actor.position.x.toFixed(2)+' · Y '+(-actor.position.z).toFixed(2)+' · Z '+actor.position.y.toFixed(2);if(rendered!==false)frames++;if(now-fpsAt>700){$('fps').textContent=Math.round(1000*frames/(now-fpsAt))+' FPS';frames=0;fpsAt=now;}
 requestAnimationFrame(tick);
}
window.__devkit={state,scene,camera,actor,anchor:boneAnchor,sample:sampleRule,fxCount:()=>frameCount,config:nativeConfig}; // inspect only; used by automated local QA.
const initialLight=new URLSearchParams(location.search).get('light');if(['studio','day','night'].includes(initialLight))lightMode(initialLight);
renderLibrary();bootEngine();requestAnimationFrame(tick);

