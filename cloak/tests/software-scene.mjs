import fs from 'node:fs';import * as THREE from 'three';import {createRequire} from 'node:module';const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');import {makeSoftwareRenderer} from '../src/software.js';import {createEquipment} from '../src/cloak-equipment.js';
globalThis.document={createElement:()=>createCanvas(1,1)};
const canvas=createCanvas(1,1);canvas.cloneNode=()=>createCanvas(1,1);canvas.replaceWith=()=>{};
const scene=new THREE.Scene();scene.background=new THREE.Color(0x263138);const actor=new THREE.Group(),body=new THREE.Group(),arena=new THREE.Group(),fxGroup=new THREE.Group(),skelGroup=new THREE.Group(),trailGroup=new THREE.Group();actor.add(body);scene.add(actor,arena);
const mat=new THREE.MeshStandardMaterial({color:0x54616a});function shape(geom,x,y,z){const m=new THREE.Mesh(geom,mat);m.position.set(x,y,z);body.add(m);return m;}
shape(new THREE.SphereGeometry(.11,20,16),0,1.66,0);shape(new THREE.CapsuleGeometry(.18,.38,8,16),0,1.16,0);for(const s of [-1,1]){shape(new THREE.CapsuleGeometry(.07,.49,8,12),s*.30,1.09,0);shape(new THREE.CapsuleGeometry(.085,.65,8,12),s*.115,.49,0);shape(new THREE.BoxGeometry(.14,.11,.25),s*.115,.06,.045);}
const grid=new THREE.GridHelper(12,48,0x80969b,0x52646b);arena.add(grid);const back=new THREE.Mesh(new THREE.PlaneGeometry(12,5,12,5),new THREE.MeshBasicMaterial({color:0x6a746f}));back.position.set(0,2.4,-2);arena.add(back);const wire=new THREE.LineSegments(new THREE.WireframeGeometry(back.geometry),new THREE.LineBasicMaterial({color:0xaab4a5}));wire.position.copy(back.position);arena.add(wire);
const camera=new THREE.PerspectiveCamera(42,1.6,.045,100);camera.position.set(2.5,1.9,4.7);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
const equipment=createEquipment(actor,id=>({p:new THREE.Vector3(id==='24818'?0:.32,id==='24818'?1.4:1.04,0),q:new THREE.Quaternion()}));equipment.update();
const opts={time:2,mode:'hold',strength:8,rim:.12,turbulence:.65,motion:.5};let cloak=null;
const renderer=makeSoftwareRenderer(canvas,()=>({arena,actor,fxGroup,skelGroup,trailGroup,lightMode:'studio',cloak}));renderer.setSize(900,570);
for(const [bag,weapon] of [['backpack','rifle'],['duffle','sword'],['backpack','bat']]){
 equipment.set(bag,weapon,true);equipment.update();scene.updateMatrixWorld(true);
 for(const mode of ['original','cloak','mask']){
  cloak=mode==='original'?null:{...opts,showMask:mode==='mask'};
  await new Promise(r=>setTimeout(r,70));renderer.render(scene,camera);fs.writeFileSync('tests/'+bag+'-'+weapon+'-'+mode+'.png',renderer.domElement.toBuffer('image/png'));
 }
}
console.log('PASS full software scene rendered with backpack/rifle, duffle/sword, backpack/bat');
