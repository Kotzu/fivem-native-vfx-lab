import * as THREE from 'three';import {createCloakPreview} from '../src/cloak-preview.js';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(400,300);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#445566');scene.add(new THREE.AmbientLight(0xffffff,2));
const camera=new THREE.PerspectiveCamera(45,4/3,.1,100);camera.position.set(0,1.3,4);camera.lookAt(0,1,0);
const actor=new THREE.Group();scene.add(actor);const m=new THREE.Mesh(new THREE.CapsuleGeometry(.3,.9,8,16),new THREE.MeshStandardMaterial({color:'#ee8833'}));m.position.y=1;actor.add(m);
const mat=new THREE.MeshBasicMaterial({color:'#8496a8'});const wall=new THREE.Mesh(new THREE.PlaneGeometry(10,8),mat);wall.position.set(0,2,-2);scene.add(wall);
if(new URLSearchParams(location.search).has('byte')){const has=renderer.extensions.has.bind(renderer.extensions);renderer.extensions.has=name=>name==='EXT_color_buffer_float'?false:has(name);}
const cloak=createCloakPreview(renderer);window.failures=[];renderer.debug.onShaderError=(gl,p,vs,fs)=>window.failures.push({program:gl.getProgramInfoLog(p),vertex:gl.getShaderInfoLog(vs),fragment:gl.getShaderInfoLog(fs)});
window.testRender=opts=>{if(opts.forceFail){const render=renderer.render.bind(renderer);let once=true;renderer.render=(...args)=>{if(once){once=false;throw Error('Injected render failure');}return render(...args)};}cloak.render(scene,camera,actor,{time:2,mode:'hold',...opts});return {image:renderer.domElement.toDataURL(),errors:window.failures,error:cloak.error};};window.ready=true;
