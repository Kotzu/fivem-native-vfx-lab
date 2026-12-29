import * as THREE from 'three';
import {createCloakPreview} from '../src/cloak-preview.js';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(400,300);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#445566');scene.add(new THREE.AmbientLight(0xffffff,2));
const camera=new THREE.PerspectiveCamera(45,4/3,.1,100);camera.position.set(0,1.3,4);camera.lookAt(0,1,0);
const actor=new THREE.Group();scene.add(actor);
const bodyMaterial=new THREE.MeshStandardMaterial({color:'#ee8833'});
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.3,.9,8,16),bodyMaterial);body.position.y=1;actor.add(body);
const instances=new THREE.InstancedMesh(new THREE.BoxGeometry(.25,.3,.2),bodyMaterial,2);
instances.setMatrixAt(0,new THREE.Matrix4().makeTranslation(-.85,1,0));
instances.setMatrixAt(1,new THREE.Matrix4().makeTranslation(.85,1,0));instances.visible=false;actor.add(instances);
const pattern=document.createElement('canvas');pattern.width=pattern.height=512;const ctx=pattern.getContext('2d');ctx.fillStyle='#8496a8';ctx.fillRect(0,0,512,512);ctx.strokeStyle='#253b4d';ctx.lineWidth=2;for(let i=0;i<512;i+=24){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,512);ctx.moveTo(0,i);ctx.lineTo(512,i);ctx.stroke();}const texture=new THREE.CanvasTexture(pattern);texture.colorSpace=THREE.SRGBColorSpace;
const wall=new THREE.Mesh(new THREE.PlaneGeometry(10,8),new THREE.MeshBasicMaterial({map:texture}));wall.position.set(0,2,-2);scene.add(wall);
const cloak=createCloakPreview(renderer),gl=renderer.getContext();
window.failures=[];renderer.debug.onShaderError=(gl,p,vs,fs)=>window.failures.push({program:gl.getProgramInfoLog(p),vertex:gl.getShaderInfoLog(vs),fragment:gl.getShaderInfoLog(fs)});
window.testRender=opts=>{
 if(opts.reset)cloak.reset();
 if(opts.width){renderer.setSize(opts.width,opts.height);camera.aspect=opts.width/opts.height;camera.updateProjectionMatrix();}
 body.visible=!opts.instances;instances.visible=!!opts.instances;
 const targets=[],setTarget=renderer.setRenderTarget.bind(renderer),render=renderer.render.bind(renderer),check=gl.checkFramebufferStatus.bind(gl);
 const background=scene.background,shadow=renderer.shadowMap.autoUpdate,autoClear=renderer.autoClear,xrEnabled=renderer.xr.enabled;
 let pass=0;
 renderer.setRenderTarget=rt=>{if(rt&&!targets.includes(rt))targets.push(rt);setTarget(rt);};
 renderer.render=(...args)=>{if(++pass===opts.forceFail)throw Error('Injected render failure');return render(...args);};
 if(opts.forceIncomplete)gl.checkFramebufferStatus=()=>gl.FRAMEBUFFER_INCOMPLETE_ATTACHMENT;
 try{
  cloak.render(scene,camera,actor,{time:2,mode:'hold',...opts});
  let samples=[];
  if(opts.instances&&!cloak.error){
   const shape=targets[2],pixels=new Uint8Array(shape.width*shape.height*4);renderer.readRenderTargetPixels(shape,0,0,shape.width,shape.height,pixels);
   samples=[-.85,.85].map(x=>{const p=new THREE.Vector3(x,1,0).project(camera);const i=Math.floor((p.y*.5+.5)*shape.height)*shape.width+Math.floor((p.x*.5+.5)*shape.width);return pixels[i*4+3];});
  }
  return {image:renderer.domElement.toDataURL(),errors:window.failures,error:cloak.error,samples,
   targets:targets.map(t=>({width:t.width,height:t.height,type:t.texture.type})),
   restored:actor.visible&&body.material===bodyMaterial&&instances.material===bodyMaterial&&scene.background===background&&renderer.shadowMap.autoUpdate===shadow&&renderer.autoClear===autoClear&&renderer.xr.enabled===xrEnabled&&renderer.getRenderTarget()===null};
 }finally{renderer.setRenderTarget=setTarget;renderer.render=render;gl.checkFramebufferStatus=check;}
};
const loseExtension=gl.getExtension('WEBGL_lose_context');
window.loseContext=()=>loseExtension.loseContext();
window.restoreContext=()=>loseExtension.restoreContext();
window.isContextLost=()=>gl.isContextLost();
window.cleanFrame=()=>{actor.visible=false;try{cloak.render(scene,camera,actor,{time:2,mode:'hold',motion:0});return renderer.domElement.toDataURL();}finally{actor.visible=true;}};
window.flatBackground=()=>{wall.material.map=null;wall.material.color.set('#8496a8');wall.material.needsUpdate=true;};
window.ready=true;
