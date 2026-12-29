import * as THREE from 'three';
import {vertexShader,fragmentShader,SETTINGS,envelope,variantIndex} from '../shared/cloak.js';
export function createCloakPreview(renderer){
 // RGBA8 needs no optional float framebuffer extension on mobile GPUs.
 const colorType=THREE.UnsignedByteType;
 let failed=null;
 const clean=new THREE.WebGLRenderTarget(1,1,{type:colorType,generateMipmaps:false}),original=clean.clone(),shape=clean.clone();
 const environment=new THREE.WebGLCubeRenderTarget(128,{type:colorType,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const environmentCamera=new THREE.CubeCamera(.05,100,environment),worldCenter=new THREE.Vector3(),lastEnvironmentPosition=new THREE.Vector3();
 let environmentReady=false,lastEnvironmentTime=-Infinity;
 const uniforms={environmentFrame:{value:environment.texture},viewToWorld:{value:new THREE.Matrix3()},inverseProjection:{value:new THREE.Matrix4()},cleanFrame:{value:clean.texture},originalFrame:{value:original.texture},shapeFrame:{value:shape.texture},resolution:{value:new THREE.Vector2(1,1)},lensCenter:{value:new THREE.Vector2(.5,.5)}};
 for(const [k,v] of Object.entries({...SETTINGS,time:0,amount:0,motion:0,showMask:0,variant:0}))uniforms[k]={value:v};
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false}),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material),post=new THREE.Scene(),cam=new THREE.Camera();post.add(quad);
 const maskCache=new Map(),validatedTargets=new Set(),depth=new THREE.MeshBasicMaterial({colorWrite:false}),bounds=new THREE.Box3(),size=new THREE.Vector2(),center=new THREE.Vector3();
 const maskFor=m=>{
  if(maskCache.has(m))return maskCache.get(m);
  const mask=new THREE.ShaderMaterial({side:m.side,alphaTest:m.alphaTest||0,uniforms:{map:{value:m.map},cutoff:{value:m.alphaTest||.01},useMap:{value:m.map?1:0},baseY:{value:0},bodyHeight:{value:1.8}},vertexShader:`
   varying vec3 nView;varying float height;varying vec2 tex;
   uniform float baseY,bodyHeight;
   #include <common>
   #include <batching_pars_vertex>
   #include <morphtarget_pars_vertex>
   #include <skinning_pars_vertex>
   void main(){
    tex=uv;
    #include <batching_vertex>
    #include <beginnormal_vertex>
    #include <morphinstance_vertex>
    #include <morphnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    nView=normalize(transformedNormal);
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    vec4 world=vec4(transformed,1.);
    #ifdef USE_BATCHING
    world=batchingMatrix*world;
    #endif
    #ifdef USE_INSTANCING
    world=instanceMatrix*world;
    #endif
    world=modelMatrix*world;height=clamp((world.y-baseY)/bodyHeight,0.,1.);
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,fragmentShader:`precision highp float;varying vec3 nView;varying float height;varying vec2 tex;uniform sampler2D map;uniform float cutoff,useMap;
   void main(){if(useMap>.5&&texture2D(map,tex).a<cutoff)discard;vec3 n=normalize(nView);if(!gl_FrontFacing)n=-n;gl_FragColor=vec4(n.xy*.5+.5,height,1.);}`});
  maskCache.set(m,mask);return mask;
 };
 function target(rt){
  renderer.setRenderTarget(rt);
  if(validatedTargets.has(rt))return;
  const gl=renderer.getContext();
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplet');
  validatedTargets.add(rt);
 }
 function render(scene,camera,actor,opts){
  if(renderer.getContext().isContextLost())return false;
  if(failed){renderer.render(scene,camera);return true;}
  renderer.getDrawingBufferSize(size);const scale=Math.min(1,2048/Math.max(size.x,size.y),Math.sqrt(1500000/(size.x*size.y)));size.set(Math.max(1,Math.floor(size.x*scale)),Math.max(1,Math.floor(size.y*scale)));if(clean.width!==size.x||clean.height!==size.y){for(const rt of [clean,original,shape])rt.setSize(size.x,size.y);validatedTargets.clear();uniforms.resolution.value.copy(size);}
  for(const k of Object.keys(SETTINGS))uniforms[k].value=Number(opts[k]??SETTINGS[k]);
  uniforms.variant.value=variantIndex(opts.variant);uniforms.viewToWorld.value.setFromMatrix4(camera.matrixWorld);uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
  uniforms.time.value=opts.flowTime??opts.time;uniforms.amount.value=envelope(opts.time,opts.mode,opts.fromAmount);uniforms.motion.value=opts.motion||0;uniforms.showMask.value=opts.showMask?1:0;
  const previous=renderer.getRenderTarget(),clear=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha(),bg=scene.background,fog=scene.fog,saved=[],visible=actor.visible,priorError=renderer.debug.onShaderError,shadowUpdate=renderer.shadowMap.autoUpdate,autoClear=renderer.autoClear,xrEnabled=renderer.xr.enabled,used=new Set();
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{failed=gl.getProgramInfoLog(program)||gl.getShaderInfoLog(fragment)||'GPU shader error';if(priorError)priorError(gl,program,vertex,fragment);};
  try{
   renderer.autoClear=true;renderer.initRenderTarget(environment);
   target(original);renderer.clear();renderer.render(scene,camera);uniforms.viewToWorld.value.setFromMatrix4(camera.matrixWorld);
   actor.visible=false;target(clean);renderer.clear();renderer.render(scene,camera);
   bounds.setFromObject(actor,true);bounds.getCenter(worldCenter);
   if(uniforms.variant.value===2&&uniforms.amount.value>.0001&&!opts.showMask){
    const envTime=opts.flowTime??opts.time;
    if(!environmentReady||envTime<lastEnvironmentTime||envTime-lastEnvironmentTime>=.25||worldCenter.distanceToSquared(lastEnvironmentPosition)>.04){
     renderer.shadowMap.autoUpdate=false;environmentCamera.position.copy(worldCenter);environmentCamera.update(renderer,scene);renderer.shadowMap.autoUpdate=shadowUpdate;
     environmentReady=true;lastEnvironmentTime=envTime;lastEnvironmentPosition.copy(worldCenter);
    }
   }
   actor.visible=visible;
   bounds.setFromObject(actor,true);bounds.getCenter(center).project(camera);uniforms.lensCenter.value.set(center.x*.5+.5,center.y*.5+.5);const height=Math.max(.1,bounds.max.y-bounds.min.y);
   const members=new Set();actor.traverse(o=>members.add(o));
   scene.traverse(o=>{
    if(o.isMesh){saved.push([o,o.material]);const replace=m=>{
     if(!members.has(o))return depth;
     used.add(m);
     const n=maskFor(m);n.visible=m.visible;n.uniforms.baseY.value=bounds.min.y;n.uniforms.bodyHeight.value=height;return n;
    };o.material=Array.isArray(o.material)?o.material.map(replace):replace(o.material);}
    else if(o.isLine||o.isSprite){saved.push([o,o.visible,'visible']);o.visible=false;}
   });
   renderer.shadowMap.autoUpdate=false;
   scene.background=null;scene.fog=null;renderer.setClearColor(0,0);target(shape);renderer.clear();renderer.render(scene,camera);
  }catch(e){failed=e.message||String(e);}
  finally{
   for(const [o,v,k] of saved)o[k||'material']=v;
   actor.visible=visible;scene.background=bg;scene.fog=fog;renderer.shadowMap.autoUpdate=shadowUpdate;renderer.autoClear=autoClear;renderer.xr.enabled=xrEnabled;renderer.setClearColor(clear,alpha);renderer.setRenderTarget(previous);
   for(const [m,mask] of maskCache)if(!used.has(m)){mask.dispose();maskCache.delete(m);}
  }
  if(!failed){try{renderer.render(post,cam);}catch(e){failed=e.message||String(e);}}
  renderer.debug.onShaderError=priorError;
  if(failed){renderer.setRenderTarget(previous);renderer.render(scene,camera);}
  return true;
 }
 function reset(){failed=null;environmentReady=false;lastEnvironmentTime=-Infinity;validatedTargets.clear();for(const rt of [clean,original,shape,environment])rt.dispose();}
 renderer.domElement.addEventListener('webglcontextrestored',reset);
 return {render,get error(){return failed;},reset,dispose(){renderer.domElement.removeEventListener('webglcontextrestored',reset);for(const rt of [clean,original,shape,environment])rt.dispose();for(const m of maskCache.values())m.dispose();maskCache.clear();material.dispose();depth.dispose();quad.geometry.dispose();}};
}
