import {insetGLSL} from './optical-layers.js';
export const VERSION='optical-cloak-1';
export const VISUAL_REVISION='predator-7';
export const VARIANTS=Object.freeze({adaptive:0,classic:1,glass:2});
export function variantIndex(value){return VARIANTS[value]??0;}
export const SWEEP_DURATION=1.8;
export const PRESETS=Object.freeze({
 subtle:Object.freeze({strength:10,rim:.12,turbulence:.16,dispersion:.02}),
 predator:Object.freeze({strength:16,rim:.20,turbulence:.24,dispersion:.04}),
 intense:Object.freeze({strength:22,rim:.28,turbulence:.32,dispersion:.06})
});
export const SETTINGS=PRESETS.predator;
export function envelope(t,mode='sequence',from=mode==='deactivate'?1:0){
 const s=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 if(mode==='hold')return 1;
 if(mode==='off')return 0;
 if(mode==='activate')return from+(1-from)*s(t/SWEEP_DURATION);
 if(mode==='deactivate')return from*(1-s(t/SWEEP_DURATION));
 return s(t/SWEEP_DURATION)*(1-s((t-(8-SWEEP_DURATION))/SWEEP_DURATION));
}
// Rest is a barely perceptible optical residue; movement exposes the refraction.
export function opticalSignal(motion,amount=1){
 const m=Math.max(0,Math.min(1,motion)),transition=4*amount*(1-amount);
 return .01+.99*Math.max(m*(2-m),transition*.8);
}
export function advanceMotion(current,target,dt){
 target=Math.max(0,Math.min(1,target));
 const next=current+(target-current)*(1-Math.exp(-Math.max(0,dt)*(target>current?12:7)));
 return target===0&&next<.0002?0:next;
}
// Optical coordinates are measured at a reference height of 720 pixels.
export function field(x,y,t,motion=0){
 t*=.12+Math.max(0,Math.min(1,motion))*.55;
 return [
 Math.sin(x*.41+y*.27+t*1.1)*Math.sin(y*.35-x*.19-t*.8)*.45+Math.cos(x*.11-y*.16+t*.31)*.12,
 Math.cos(y*.39-x*.23+t*.9)*Math.sin(x*.33+y*.17+t*.7)*.45+Math.sin(y*.13+x*.14-t*.27)*.12
 ];
}
export const vertexShader=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const fragmentShader=`
precision highp float;
uniform sampler2D cleanFrame,originalFrame,shapeFrame;
uniform samplerCube environmentFrame;
uniform mat3 viewToWorld;
uniform mat4 inverseProjection;
uniform vec2 resolution,lensCenter;
uniform float time,amount,strength,rim,turbulence,dispersion,motion,showMask,variant;
varying vec2 vUv;
vec2 flow(vec2 p,float t){
 t*=.12+clamp(motion,0.,1.)*.55;
 return vec2(
 sin(p.x*.41+p.y*.27+t*1.1)*sin(p.y*.35-p.x*.19-t*.8)*.45+cos(p.x*.11-p.y*.16+t*.31)*.12,
 cos(p.y*.39-p.x*.23+t*.9)*sin(p.x*.33+p.y*.17+t*.7)*.45+sin(p.y*.13+p.x*.14-t*.27)*.12);
}
${insetGLSL}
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
   vec2 normal=shape.rg*2.-1.;
   vec2 wave=flow(vec2(vUv.x,1.-vUv.y)*resolution*(720./resolution.y),time);
   float moving=clamp(motion,0.,1.);
   float transition=4.*amount*(1.-amount);
   // Nested inward masks rescale the clean environment around the actor.
   // The image steps follow limbs and equipment, instead of sliding over them.
   float refScale=resolution.y/720.;
   float layers=opticalLayers(vUv,px,refScale);
   float classic=step(.5,variant)*(1.-step(1.5,variant));
   float shell=1.-insetCoverage(vUv,px*mix(.85,3.5,classic)*refScale);
   float lensGain=(strength/16.)*(.18+.08*moving);
   vec2 lens=(vUv-lensCenter)*layers*lensGain;
   vec2 bend=lens+(normal*(.36+.20*moving)+wave*turbulence*(.025+.22*moving+.7*transition))*strength*refScale*px;
   vec2 at=clamp(vUv+bend,px,1.-px),split=bend*dispersion*.10;
   vec3 glass=vec3(texture2D(cleanFrame,clamp(at+split,px,1.-px)).r,texture2D(cleanFrame,at).g,texture2D(cleanFrame,clamp(at-split,px,1.-px)).b);
   float fresnel=pow(1.-sqrt(max(0.,1.-min(dot(normal,normal),1.))),3.5);
   float shimmer=.85+.15*sin(wave.x*2.8+wave.y*1.9+time*.4);
   // Subpixel optical edge; all highlights settle almost completely at rest.
   float backgroundLuma=dot(glass,vec3(.2126,.7152,.0722));
   float polarity=backgroundLuma<.30?1.:-1.;
   glass+=vec3(polarity*shell*mix(.035,.12,classic))*rim;
   glass+=vec3(.78,.88,1.)*fresnel*mix(.025,.06,classic)*rim*shimmer*(.8+.2*moving);
   float signal=mix(.01+.99*max(moving*(2.-moving),transition*.8),1.,classic);
   glass=mix(texture2D(cleanFrame,vUv).rgb,glass,signal);
   if(variant>1.5){
    // Clear refractive shell with actual scene reflections, not clothing colors.
    vec2 micro=flow(vec2(vUv.x,1.-vUv.y)*resolution*(440./resolution.y)+normal*13.,time*.55);
    vec3 n=normalize(vec3(normal+micro*(.17+.05*moving),sqrt(max(.025,1.-min(dot(normal,normal),.98)))));
    vec4 farPoint=inverseProjection*vec4(vUv*2.-1.,1.,1.);
    vec3 incident=normalize(farPoint.xyz/farPoint.w);
    vec3 worldN=normalize(viewToWorld*n),worldEye=normalize(viewToWorld*(-incident));
    vec3 reflection=textureCube(environmentFrame,viewToWorld*reflect(incident,n)).rgb;
    vec2 thick=(n.xy*1.65+micro*.28)*strength*refScale*px+lens*.42;
    vec2 refractAt=clamp(vUv+thick,px,1.-px),chromatic=thick*.012;
    vec3 transmitted=vec3(texture2D(cleanFrame,clamp(refractAt+chromatic,px,1.-px)).r,texture2D(cleanFrame,refractAt).g,texture2D(cleanFrame,clamp(refractAt-chromatic,px,1.-px)).b);
    float grazing=pow(1.-clamp(dot(n,-incident),0.,1.),3.);
    float spec=pow(max(0.,dot(reflect(-normalize(vec3(-.4,.8,.45)),worldN),worldEye)),36.);
    spec+=pow(max(0.,dot(reflect(-normalize(vec3(.6,.4,-.6)),worldN),worldEye)),32.)*.35;
    float seam=1.-insetCoverage(vUv,px*1.05*refScale);
    glass=mix(transmitted,reflection*1.85,.30+.58*grazing);
    glass+=vec3(.88,.96,1.)*(spec*.68+grazing*.085+seam*.025)*(0.65+rim*1.75);
   }
   float front=amount*1.12-.06;
   float height=shape.b+normal.x*.016+normal.y*.012+dot(wave,vec2(.002,.0015));
   if(variant>1.5)height+=sin(vUv.x*resolution.x*(.025*720./resolution.y)+time*1.7)*.012;
   float visibility=smoothstep(height-.015,height+.015,front)*shape.a;
   float band=pow(max(0.,1.-abs(height-front)/(variant>1.5?.025:.015)),2.)*step(.001,amount)*step(amount,.999);
   glass=mix(glass,variant>1.5?vec3(.12,.85,1.8):vec3(.75,.90,1.),band*(variant>1.5?.7:.30));
   color=mix(original,glass,visibility);
   if(variant>1.5)color+=vec3(.08,.38,.80)*band*.7;
  }
 }
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
