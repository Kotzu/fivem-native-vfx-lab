export const VERSION='optical-cloak-1';
export const VISUAL_REVISION='liquid-2';
export const SWEEP_DURATION=.85;
export const PRESETS=Object.freeze({
 subtle:Object.freeze({strength:10,rim:.12,turbulence:.6,dispersion:.10}),
 liquid:Object.freeze({strength:22,rim:.20,turbulence:.95,dispersion:.18}),
 intense:Object.freeze({strength:32,rim:.28,turbulence:1.2,dispersion:.24})
});
export const SETTINGS=PRESETS.liquid;
export function envelope(t,mode='sequence',from=mode==='deactivate'?1:0){
 const s=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 if(mode==='hold')return 1;
 if(mode==='off')return 0;
 if(mode==='activate')return from+(1-from)*s(t/SWEEP_DURATION);
 if(mode==='deactivate')return from*(1-s(t/SWEEP_DURATION));
 return s(t/SWEEP_DURATION)*(1-s((t-(8-SWEEP_DURATION))/SWEEP_DURATION));
}
// Optical coordinates are measured at a reference height of 720 pixels.
export function field(x,y,t,motion=0){
 t*=1+Math.max(0,Math.min(1,motion))*.3;
 const warp=Math.sin(x*.018+y*.024+t*.73)*2.8;
 return [
 Math.sin(y*.075+t*2.15+warp*.18)*Math.cos(x*.061-t*1.35)*.72+Math.sin(x*.029+y*.043+t*.91)*.22,
 Math.cos(x*.073+t*1.85+warp*.21)*Math.sin(y*.057+t*1.47)*.72+Math.cos(y*.031-x*.039-t*.83)*.22
 ];
}
export const vertexShader=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const fragmentShader=`
precision highp float;
uniform sampler2D cleanFrame,originalFrame,shapeFrame;
uniform vec2 resolution;
uniform float time,amount,strength,rim,turbulence,dispersion,motion,showMask;
varying vec2 vUv;
vec2 flow(vec2 p,float t){
 t*=1.+clamp(motion,0.,1.)*.3;
 float warp=sin(p.x*.018+p.y*.024+t*.73)*2.8;
 return vec2(
 sin(p.y*.075+t*2.15+warp*.18)*cos(p.x*.061-t*1.35)*.72+sin(p.x*.029+p.y*.043+t*.91)*.22,
 cos(p.x*.073+t*1.85+warp*.21)*sin(p.y*.057+t*1.47)*.72+cos(p.y*.031-p.x*.039-t*.83)*.22);
}
void main(){
 vec2 px=1./resolution;
 vec4 shape=texture2D(shapeFrame,vUv);
 vec3 original=texture2D(originalFrame,vUv).rgb;
 vec3 color=original;
 if(showMask>.5){color=mix(original,vec3(.08,.75,.34),shape.a*.7);}
 else if(amount>.0001){
  // The clean frame also removes the cloaked actor's shadow, gradually.
  if(shape.a<.001){color=mix(original,texture2D(cleanFrame,vUv).rgb,amount);}
  else{
   vec2 grad=vec2(
    texture2D(shapeFrame,vUv-vec2(px.x*1.5,0.)).a-texture2D(shapeFrame,vUv+vec2(px.x*1.5,0.)).a,
    texture2D(shapeFrame,vUv-vec2(0.,px.y*1.5)).a-texture2D(shapeFrame,vUv+vec2(0.,px.y*1.5)).a);
   float edge=clamp(length(grad),0.,1.);
   vec2 normal=shape.rg*2.-1.;
   vec2 wave=flow(vec2(vUv.x,1.-vUv.y)*resolution*(720./resolution.y),time);
   float moving=clamp(motion,0.,1.);
   vec2 bend=(normal*(.34+.12*moving)+wave*turbulence*(.76+.30*moving)+grad*.16)*strength*(resolution.y/720.)*px;
   vec2 at=clamp(vUv+bend,px,1.-px),split=bend*dispersion*.10;
   vec3 glass=vec3(texture2D(cleanFrame,clamp(at+split,px,1.-px)).r,texture2D(cleanFrame,at).g,texture2D(cleanFrame,clamp(at-split,px,1.-px)).b);
   float fresnel=pow(1.-sqrt(max(0.,1.-min(dot(normal,normal),1.))),2.5);
   float shimmer=.72+.28*sin(wave.x*2.8+wave.y*1.9+time*1.1);
   float caustic=pow(max(0.,1.-abs(wave.x+wave.y)*2.1),10.);
   glass=glass*(1.-edge*rim*.10)+vec3(.62,.85,.94)*((fresnel*.28+edge*.30)*rim*shimmer+caustic*.006*turbulence);
   float front=amount*1.12-.06;
   float height=shape.b+dot(wave,vec2(.004,.003));
   float visibility=smoothstep(height-.025,height+.025,front)*shape.a;
   float band=pow(max(0.,1.-abs(height-front)/.020),2.)*step(.001,amount)*step(amount,.999);
   glass+=vec3(.62,.86,1.)*band*.28;
   color=mix(original,glass,visibility);
  }
 }
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
