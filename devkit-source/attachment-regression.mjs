import fs from 'node:fs';import assert from 'node:assert/strict';import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
const src=fs.readFileSync(new URL('./main.js',import.meta.url),'utf8');
const parts=src.slice(src.indexOf('function byName('),src.indexOf("$('pose').onchange"));
const groupFn=new Function(src.slice(src.indexOf('function boneGroup('),src.indexOf('function validAnchor('))+'\nreturn boneGroup')();
for(const sex of ['male','female']){
 const d=fs.readFileSync('/tmp/devkit-'+sex+'.glb');const g=await new GLTFLoader().parseAsync(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength),'');
 const root=g.scene;root.updateMatrixWorld(true);const seen=new Set();root.traverse(o=>{if(o.isSkinnedMesh){o.bind(o.skeleton);if(!seen.has(o.skeleton)){seen.add(o.skeleton);o.skeleton.calculateInverses()}}});root.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(root,true),actor=new THREE.Group(),poseRoot=new THREE.Group(),holder=new THREE.Group();holder.add(root);holder.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);actor.add(poseRoot);poseRoot.add(holder);
 const state={ped:holder,pose:'idle',bones:new Map(),rest:[],time:0,elapsed:0};
 root.traverse(o=>{if(o.isBone){const [id,name]=o.name.split(';');state.bones.set(id,{id,name,o});state.rest.push({o,p:o.position.clone(),q:o.quaternion.clone()})}});
 assert.equal(state.bones.size,128);const groups={};for(const b of state.bones.values()){const name=groupFn(b);groups[name]=(groups[name]||0)+1;}
 assert.equal(Object.values(groups).reduce((a,b)=>a+b),128);
 const runner=new Function('THREE','state','actor','poseRoot','keys','qtmp','blinkActive','sequenceDelay','mixer',parts+'\nreturn updatePose')(THREE,state,actor,poseRoot,new Set(),new THREE.Quaternion(),()=>true,()=>.30,null);
 const localHands=()=>['18905','57005'].map(id=>poseRoot.worldToLocal(state.bones.get(id).o.getWorldPosition(new THREE.Vector3())).toArray());
 state.time=.15;runner(0,false);const a=localHands();state.time=.55;runner(0,false);const b=localHands();for(let i=0;i<2;i++)for(let j=0;j<3;j++)assert(Math.abs(a[i][j]-b[i][j])<1e-5,'blink changed relative hand pose');
 assert(Math.sign(a[0][0])!==Math.sign(a[1][0]),'hands must be on opposite sides');console.log(sex,'128 bones',groups,'stable hands',a,b);
}
