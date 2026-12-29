import * as THREE from 'three';
import {vertexShader,fragmentShader,SETTINGS,envelope} from '../shared/cloak.js';
export function createCloakPreview(renderer){
 const colorType=renderer.extensions.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType;
 let failed=null;
 const clean=new THREE.WebGLRenderTarget(1,1,{type:colorType}),original=clean.clone(),shape=new THREE.WebGLRenderTarget(1,1);
 const uniforms={cleanFrame:{value:clean.texture},originalFrame:{value:original.texture},shapeFrame:{value:shape.texture},resolution:{value:new THREE.Vector2(1,1)}};
 for(const [k,v] of Object.entries({...SETTINGS,time:0,amount:0,motion:0,showMask:0}))uniforms[k]={value:v};
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false}),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material),post=new THREE.Scene(),cam=new THREE.Camera();post.add(quad);
 const maskCache=new Map(),depth=new THREE.MeshBasicMaterial({colorWrite:false}),bounds=new THREE.Box3(),size=new THREE.Vector2();
 const maskFor=m=>{
  if(maskCache.has(m))return maskCache.get(m);
  const mask=new THREE.ShaderMaterial({side:m.side,alphaTest:m.alphaTest||0,uniforms:{map:{value:m.map},cutoff:{value:m.alphaTest||.01},useMap:{value:m.map?1:0},baseY:{value:0},bodyHeight:{value:1.8}},vertexShader:`
   varying vec3 nView;varying float height;varying vec2 tex;
   uniform float baseY,bodyHeight;
   #include <common>
   #include <morphtarget_pars_vertex>
   #include <skinning_pars_vertex>
   void main(){
    tex=uv;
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
    vec4 world=modelMatrix*vec4(transformed,1.);height=clamp((world.y-baseY)/bodyHeight,0.,1.);
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,fragmentShader:`precision highp float;varying vec3 nView;varying float height;varying vec2 tex;uniform sampler2D map;uniform float cutoff,useMap;
   void main(){if(useMap>.5&&texture2D(map,tex).a<cutoff)discard;vec3 n=normalize(nView);if(!gl_FrontFacing)n=-n;gl_FragColor=vec4(n.xy*.5+.5,height,1.);}`});
  maskCache.set(m,mask);return mask;
 };
 function render(scene,camera,actor,opts){
  if(failed){renderer.render(scene,camera);return true;}
  renderer.getDrawingBufferSize(size);if(clean.width!==size.x||clean.height!==size.y){for(const rt of [clean,original,shape])rt.setSize(size.x,size.y);uniforms.resolution.value.copy(size);}
  for(const k of Object.keys(SETTINGS))uniforms[k].value=Number(opts[k]??SETTINGS[k]);
  uniforms.time.value=opts.time;uniforms.amount.value=envelope(opts.time,opts.mode);uniforms.motion.value=opts.motion||0;uniforms.showMask.value=opts.showMask?1:0;
  const previous=renderer.getRenderTarget(),clear=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha(),bg=scene.background,fog=scene.fog,saved=[],visible=actor.visible,priorError=renderer.debug.onShaderError;
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{failed=gl.getProgramInfoLog(program)||gl.getShaderInfoLog(fragment)||'GPU shader error';if(priorError)priorError(gl,program,vertex,fragment);};
  try{
   renderer.setRenderTarget(original);renderer.clear();renderer.render(scene,camera);
   actor.visible=false;renderer.setRenderTarget(clean);renderer.clear();renderer.render(scene,camera);actor.visible=visible;
   bounds.setFromObject(actor,true);const height=Math.max(.1,bounds.max.y-bounds.min.y);
   const members=new Set();actor.traverse(o=>members.add(o));
   scene.traverse(o=>{
    if(o.isMesh){saved.push([o,o.material]);const replace=m=>{
     if(!members.has(o))return depth;
     const n=maskFor(m);n.uniforms.baseY.value=bounds.min.y;n.uniforms.bodyHeight.value=height;return n;
    };o.material=Array.isArray(o.material)?o.material.map(replace):replace(o.material);}
    else if(o.isLine||o.isSprite){saved.push([o,o.visible,'visible']);o.visible=false;}
   });
   scene.background=null;scene.fog=null;renderer.setClearColor(0,0);renderer.setRenderTarget(shape);renderer.clear();renderer.render(scene,camera);
  }catch(e){failed=e.message||String(e);}
  finally{
   for(const [o,v,k] of saved)o[k||'material']=v;
   actor.visible=visible;scene.background=bg;scene.fog=fog;renderer.setClearColor(clear,alpha);renderer.setRenderTarget(previous);
  }
  if(!failed){try{renderer.render(post,cam);}catch(e){failed=e.message||String(e);}}
  renderer.debug.onShaderError=priorError;
  if(failed){renderer.setRenderTarget(previous);renderer.render(scene,camera);}
  return true;
 }
 return {render,get error(){return failed;},dispose(){for(const rt of [clean,original,shape])rt.dispose();for(const m of maskCache.values())m.dispose();material.dispose();depth.dispose();quad.geometry.dispose();}};
}
