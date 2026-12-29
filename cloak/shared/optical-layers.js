// Nested silhouette insets: a small real-time analogue of Predator's optical mattes.
export const INSET_RADII=Object.freeze([.75,2,4,7,11,16,22,30]);
export const insetGLSL=`
float insetCoverage(vec2 uv,vec2 radius){
 float a=1.;
 a=min(a,texture2D(shapeFrame,uv+vec2(radius.x,0.)).a);
 a=min(a,texture2D(shapeFrame,uv-vec2(radius.x,0.)).a);
 a=min(a,texture2D(shapeFrame,uv+vec2(0.,radius.y)).a);
 a=min(a,texture2D(shapeFrame,uv-vec2(0.,radius.y)).a);
 vec2 d=radius*.70710678;
 a=min(a,texture2D(shapeFrame,uv+d).a);
 a=min(a,texture2D(shapeFrame,uv-d).a);
 a=min(a,texture2D(shapeFrame,uv+vec2(d.x,-d.y)).a);
 a=min(a,texture2D(shapeFrame,uv+vec2(-d.x,d.y)).a);
 return a;
}
float opticalLayers(vec2 uv,vec2 px,float scale){
 float inside=1.,layers=0.;
 ${INSET_RADII.map(r=>`inside=min(inside,insetCoverage(uv,px*${r.toFixed(2)}*scale));layers+=inside*.125;`).join('\n ')}
 return layers;
}`;
export function insetCoverageAt(x,y,width,height,mask,radius){
 const sample=(a,b)=>a<0||b<0||a>=width||b>=height?0:mask[b*width+a];
 const a=Math.round(radius),d=Math.round(radius*Math.SQRT1_2);
 return Math.min(sample(x+a,y),sample(x-a,y),sample(x,y+a),sample(x,y-a),sample(x+d,y+d),sample(x-d,y-d),sample(x+d,y-d),sample(x-d,y+d));
}
export function opticalLayersAt(x,y,width,height,mask,scale){
 let inside=1,layers=0;
 for(const r of INSET_RADII){inside=Math.min(inside,insetCoverageAt(x,y,width,height,mask,r*scale));layers+=inside*.125;}
 return layers;
}
