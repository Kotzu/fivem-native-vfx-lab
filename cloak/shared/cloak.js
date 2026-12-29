export const VERSION='optical-cloak-1';
export const SETTINGS=Object.freeze({strength:6.5,rim:.12,turbulence:.65,dispersion:.28});
export function envelope(t,mode='sequence'){
 const s=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 if(mode==='hold')return 1;
 if(mode==='off')return 0;
 return s(t/1.35)*(1-s((t-6.65)/1.35));
}
export function field(x,y,t,motion=0){
 const a=Math.sin(x*.038+y*.019+t*.67),b=Math.sin(y*.049-x*.015-t*.51);
 return [a*.63+Math.sin(y*.083+t*.93)*.19,b*.59+Math.cos(x*.071-t*.81)*.21];
}
export const vertexShader=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const fragmentShader=`
precision highp float;
uniform sampler2D cleanFrame;
uniform sampler2D originalFrame;
uniform sampler2D shapeFrame;
uniform vec2 resolution;
uniform float time,amount,strength,rim,turbulence,dispersion,motion,showMask;
varying vec2 vUv;
vec2 flow(vec2 p){return vec2(sin(p.x*.038+p.y*.019+time*.67)*.63+sin(p.y*.083+time*.93)*.19,sin(p.y*.049-p.x*.015-time*.51)*.59+cos(p.x*.071-time*.81)*.21);}
void main(){
 vec2 px=1./resolution;
 vec4 shape=texture2D(shapeFrame,vUv);
 vec4 original=texture2D(originalFrame,vUv);
 if(showMask>.5){gl_FragColor=vec4(mix(original.rgb,vec3(.08,.75,.34),shape.a*.7),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 return;}
 if(shape.a<.001||amount<.001){gl_FragColor=original;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 return;}
 float aL=texture2D(shapeFrame,vUv-vec2(px.x*1.5,0.)).a;
 float aR=texture2D(shapeFrame,vUv+vec2(px.x*1.5,0.)).a;
 float aD=texture2D(shapeFrame,vUv-vec2(0.,px.y*1.5)).a;
 float aU=texture2D(shapeFrame,vUv+vec2(0.,px.y*1.5)).a;
 vec2 grad=vec2(aL-aR,aD-aU);
 float edge=clamp(length(grad),0.,1.);
 vec2 normal=shape.rg*2.-1.;
 vec2 wave=flow(vec2(vUv.x,1.-vUv.y)*resolution);
 float revealAmount=smoothstep(shape.b-.075,shape.b+.075,amount*1.18-.08);
 float visibility=revealAmount*shape.a;
 float moving=clamp(motion,0.,1.);
 vec2 bend=(normal*(.42+.20*moving)+wave*turbulence*(.28+.46*moving)+grad*.23)*strength*px;
 vec2 at=clamp(vUv+bend,px,1.-px);
 vec2 split=bend*dispersion*.13;
 vec3 glass=vec3(texture2D(cleanFrame,clamp(at+split,px,1.-px)).r,texture2D(cleanFrame,at).g,texture2D(cleanFrame,clamp(at-split,px,1.-px)).b);
 float fresnel=pow(clamp(length(normal),0.,1.),5.);
 float shimmer=(sin(dot(wave,vec2(2.4,1.9))+time*.31)*.5+.5);
 glass=glass*(1.-edge*rim*.24)+vec3(.76,.87,.91)*(edge*rim*(.17+.28*shimmer)+fresnel*.011);
 float frontier=pow(max(0.,1.-abs(shape.b-(amount*1.18-.08))/.045),2.)*step(.01,amount)*step(amount,.99);
 glass+=vec3(.61,.78,.85)*frontier*.27;
 gl_FragColor=vec4(mix(original.rgb,glass,visibility),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
