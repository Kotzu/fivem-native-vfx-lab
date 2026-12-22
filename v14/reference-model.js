'use strict';
// CPU fallback for the bundled CC0 GLB (real triangles, UVs and embedded diffuse image).
// This is an approximate preview, not any Rockstar shader. The WebGL path uses the same GLB.
window.ReferenceModel=(()=>{
 let model=null, key='', surface=null, depth=null, sw=0,sh=0;const frames=new Map();
 const sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 async function setupGLB(data){
  const dv=new DataView(data);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Reference GLB header invalid');
  const jsonLen=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,jsonLen))),base=28+jsonLen;
  const primitive=j.meshes[0].primitives[0],mat=j.materials[primitive.material];
  function access(i,Type,components){const a=j.accessors[i],b=j.bufferViews[a.bufferView];if(b.byteStride&&b.byteStride!==Type.BYTES_PER_ELEMENT*components)throw Error('Unsupported reference layout');return new Type(data,base+(b.byteOffset||0)+(a.byteOffset||0),a.count*components)}
  const positions=access(primitive.attributes.POSITION,Float32Array,3),normals=access(primitive.attributes.NORMAL,Float32Array,3),uv=access(primitive.attributes.TEXCOORD_0,Float32Array,2),indices=access(primitive.indices,Uint32Array,1);
  const a=j.accessors[primitive.attributes.POSITION];const y0=a.min[1],t=j.textures[mat.pbrMetallicRoughness.baseColorTexture.index],img=j.images[t.source],v=j.bufferViews[img.bufferView];
  const bitmap=await createImageBitmap(new Blob([new Uint8Array(data,base+v.byteOffset,v.byteLength)],{type:img.mimeType}));
  const tc=document.createElement('canvas');tc.width=Math.min(bitmap.width,1024);tc.height=Math.min(bitmap.height,1024);const tx=tc.getContext('2d');tx.drawImage(bitmap,0,0,tc.width,tc.height);const tex=tx.getImageData(0,0,tc.width,tc.height).data;bitmap.close();
  model={positions,normals,uv,indices,y0,tex,tw:tc.width,th:tc.height};key='';frames.clear();return {triangles:indices.length/3,vertices:positions.length/3};
 }
 function render({W,H,eye,forward,right,up,focal,camera,offset=0,env='studio'}){
  if(!model)return null;const ratio=Math.min(1,600/H), w=Math.round(W*ratio),h=Math.round(H*ratio);
  const k=[w,h,...eye,...forward,offset,env].map(v=>typeof v==='number'?v.toFixed(5):v).join('|');const hit=frames.get(k);if(hit){surface=hit.surface;depth=hit.depth;sw=w;sh=h;return surface;}key=k;sw=w;sh=h;surface=document.createElement('canvas');const raster=surface.getContext('2d',{alpha:true});
  surface.width=w;surface.height=h;const image=raster.createImageData(w,h),pixels=image.data;depth=new Float32Array(w*h);depth.fill(Infinity);
  const {positions:p,normals:n,uv,indices:ind,y0,tex,tw,th}=model,count=p.length/3,xs=new Float32Array(count),ys=new Float32Array(count),zs=new Float32Array(count),lights=new Float32Array(count),qf=focal*ratio;
  const strength=env==='day'?.9:env==='night'?.75:.85,ambient=env==='night'?.38:.5;
  for(let i=0;i<count;i++){const ix=i*3;const v=[p[ix]+offset,p[ix+2]*-1,p[ix+1]-y0];const a=sub(v,eye),z=dot(a,forward);zs[i]=z;xs[i]=w/2+qf*dot(a,right)/z;ys[i]=h/2-qf*dot(a,up)/z;
   const normal=[n[ix],-n[ix+2],n[ix+1]],lit=Math.max(0,dot(normal,[-.32,-.58,.74]));lights[i]=Math.min(1.25,ambient+strength*lit);}
  for(let i=0;i<ind.length;i+=3){const a=ind[i],b=ind[i+1],c=ind[i+2];const z0=zs[a],z1=zs[b],z2=zs[c];if(z0<.08||z1<.08||z2<.08)continue;const x0=xs[a],x1=xs[b],x2=xs[c],y0s=ys[a],y1=ys[b],y2=ys[c];
   const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0s-y2);if(Math.abs(den)<.002)continue;
   const minX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),maxX=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2))),minY=Math.max(0,Math.floor(Math.min(y0s,y1,y2))),maxY=Math.min(h-1,Math.ceil(Math.max(y0s,y1,y2)));
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const px=x+.5,py=y+.5,B0=((y1-y2)*(px-x2)+(x2-x1)*(py-y2))/den,B1=((y2-y0s)*(px-x2)+(x0-x2)*(py-y2))/den,B2=1-B0-B1;if(B0<0||B1<0||B2<0)continue;const iz=B0/z0+B1/z1+B2/z2,z=1/iz,pos=y*w+x;if(z>=depth[pos])continue;depth[pos]=z;
    const k0=B0/z0*z,k1=B1/z1*z,k2=B2/z2*z,u=k0*uv[a*2]+k1*uv[b*2]+k2*uv[c*2],v=k0*uv[a*2+1]+k1*uv[b*2+1]+k2*uv[c*2+1],j=(Math.min(th-1,Math.max(0,Math.floor(v*th)))*tw+Math.min(tw-1,Math.max(0,Math.floor(u*tw))))*4,l=k0*lights[a]+k1*lights[b]+k2*lights[c],di=pos*4;
    pixels[di]=Math.min(255,tex[j]*l);pixels[di+1]=Math.min(255,tex[j+1]*l);pixels[di+2]=Math.min(255,tex[j+2]*l);pixels[di+3]=255;
   }
  }
  raster.putImageData(image,0,0);if(frames.size>=6)frames.delete(frames.keys().next().value);frames.set(k,{surface,depth});return surface;
 }
 function depthAt(x,y,w,h){if(!depth||x<0||y<0||x>=w||y>=h)return Infinity;return depth[Math.min(sh-1,Math.floor(y/h*sh))*sw+Math.min(sw-1,Math.floor(x/w*sw))]}
 return {setupGLB,render,depthAt,ready:()=>!!model,clear:()=>{model=null;key='';frames.clear();surface=null;depth=null}};
})();
