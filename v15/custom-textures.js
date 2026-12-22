'use strict';
// Smooth, analytically antialiased sprite artwork for GENERATED Legacy RSC7/68 YPT only.
// No proprietary game image or external overlay. The bytes are embedded in the streamed texture.
(function(){
 const sprites=Object.freeze({
  halo:'Halou auriu neted',column:'Coloană luminoasă',ribbon:'Val de lumină',ring:'Inel eliptic neted',crown:'Arc superior',glint:'Reflex stelat fin',surge:'Undă de lumină fluidă',wash:'Lumină ambientală soft',silk:'Văl de lumină fluid'
 });
 const S=128,PIX=S*S*4,cl=(x)=>Math.max(0,Math.min(1,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)},gauss=(x,w)=>Math.exp(-((x/w)**2));
 function paint(style){
  if(!Object.hasOwn(sprites,style))throw Error('Unknown smooth sprite');
  const data=new Uint8Array(PIX);
  // 4x supersampling smooths thin rims and keeps transparency at boundaries.
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   let alpha=0;
   for(let dy of [.125,.375,.625,.875])for(let dx of [.125,.375,.625,.875]){
    const u=(x+dx)*2/S-1,v=(y+dy)*2/S-1,r=Math.hypot(u,v);
    let a=0;
    if(style==='halo'){a=gauss(r,.48)*sm((1-r)*3.1)}
    if(style==='column'){
     const end=sm((1-Math.abs(v))*4.2),core=gauss(u,.30)*.80,glow=gauss(u,.64)*.34;
     a=(core+glow)*end*(.72+.28*gauss(v,.72));
    }
    if(style==='ribbon'){
     const mid=.30*Math.sin(v*2.7+.3),w=u-mid;
     const taper=sm((1-Math.abs(v))*3.8)*sm((1-Math.abs(u))*5);
     a=(.82*gauss(w,.105)+.42*gauss(w,.31))*taper;
    }
    if(style==='ring'){
     // Thin ellipse with a warm broad luminous sheath; one uninterrupted shape.
     const e=Math.hypot(u/.82,v/.58),d=e-1;
     a=(.93*gauss(d,.048)+.39*gauss(d,.145))*sm((1-Math.abs(u))*7)*sm((1-Math.abs(v))*7);
    }
    if(style==='crown'){
     const ax=u/.82,ay=(v+.17)/.62,e=Math.hypot(ax,ay),d=e-1;
     const upper=sm((-.10-v)*5.5),edge=sm((1-Math.abs(u))*6.5);
     a=(.91*gauss(d,.045)+.40*gauss(d,.12))*upper*edge*sm((1-Math.abs(v))*7);
    }
    if(style==='surge'){
     const e=Math.hypot(u/.83,v/.57),d=e-1;
     const weight=.52+.48*sm((v+.45)/.85);
     a=(.77*gauss(d,.085)+.42*gauss(d,.22)+.14*gauss(e,.78))*weight*sm((1-Math.abs(u))*6)*sm((1-Math.abs(v))*6);
    }
    if(style==='wash'){
     a=(.43*gauss(r,.66)+.22*gauss(u,.45)*gauss(v,.72))*sm((1-r)*3.2);
    }
    if(style==='silk'){
     const mid=.19*Math.sin(v*2.35+.2),w=u-mid;
     const width=.29+.13*gauss(v+.18,.62);
     const tip=sm((1-Math.abs(v))*2.6)*sm((1-Math.abs(u))*3.8);
     a=(.69*gauss(w,width)+.29*gauss(w,width*1.72))*tip;
    }
    if(style==='glint'){
     // Small soft central highlight, no noisy grain or hard pixel edges.
     const core=gauss(r,.19),h=gauss(v,.055)*gauss(u,.43),vert=gauss(u,.055)*gauss(v,.43);
     a=(core+.46*(h+vert)+.22*gauss(r,.43))*sm((1-r)*5);
    }
    alpha+=cl(a);
   }
   const i=(y*S+x)*4;
   data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*alpha/16);
  }
  return data;
 }
 // RSC7 page size fields: checked against the actual inflate size before using any offset.
 function pages(f){
  return 512*2**(f&15)*(((f>>>27)&1)+2*((f>>>26)&1)+4*((f>>>25)&1)+8*((f>>>24)&1)+16*((f>>>17)&127)+32*((f>>>11)&63)+64*((f>>>7)&15)+128*((f>>>5)&3)+256*((f>>>4)&1));
 }
 async function inflate(data){return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}
 async function deflate(data){return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())}
 async function patch(bytes,name,layers){
  if(!layers.some(l=>l.sprite))return bytes;
  if(!/^[a-z0-9_]{1,48}$/.test(name))throw Error('Invalid YPT name');
  if(bytes.length<16||String.fromCharCode(...bytes.slice(0,4))!=='RSC7')throw Error('Invalid generated RSC7');
  const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(header.getUint32(4,true)!==68)throw Error('Smooth sprites require Legacy RSC7/68');
  const system=pages(header.getUint32(8,true)),graphics=pages(header.getUint32(12,true));
  const raw=await inflate(bytes.slice(16));if(system+graphics!==raw.length)throw Error('Generated YPT page sizes do not match');
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),enc=new TextEncoder(),used=new Set(),cache=new Map();
  for(let i=0;i<layers.length;i++){
   const style=layers[i].sprite;if(!style)continue;
   const lookup=enc.encode(name+'_t'+i+'\0'),found=[];
   for(let at=0;at+0x50<=system;at+=8){
    const ptr=view.getUint32(at,true);
    if(ptr<0x50000000||ptr>=0x50000000+system||view.getUint32(at+4,true)!==0)continue;
    const pos=ptr-0x50000000;
    if(pos+lookup.length>system||!lookup.every((v,j)=>raw[pos+j]===v))continue;
    // Legacy Texture name pointer + dimensions + RGBA8 format + graphics data pointer.
    if(view.getUint16(at+0x28,true)!==S||view.getUint16(at+0x2a,true)!==S||view.getUint32(at+0x30,true)!==0x20)continue;
    const gp=view.getUint32(at+0x48,true);if(view.getUint32(at+0x4c,true)!==0||gp<0x60000000||gp-0x60000000+PIX>graphics)continue;
    found.push(system+gp-0x60000000);
   }
   if(found.length!==1||used.has(found[0]))throw Error('Could not uniquely resolve generated sprite '+i+' ('+style+')');
   used.add(found[0]);if(!cache.has(style))cache.set(style,paint(style));raw.set(cache.get(style),found[0]);
  }
  const packed=await deflate(raw),result=new Uint8Array(16+packed.length);
  result.set(bytes.slice(0,16));result.set(packed,16);return result;
 }
 const api={sprites,paint,patch};
 if(typeof window!=='undefined')window.VFXSmoothTextures=api;else module.exports=api;
})();
