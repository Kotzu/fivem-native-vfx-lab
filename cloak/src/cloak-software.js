import {SETTINGS,envelope,field} from '../shared/cloak.js';
export function softwareCloak(ctx,background,actorJobs,occluders,opts){
 const W=ctx.canvas.width,H=ctx.canvas.height,N=W*H,source=ctx.getImageData(0,0,W,H),clean=background.getContext('2d').getImageData(0,0,W,H).data;
 const zbuf=new Float32Array(N);zbuf.fill(Infinity);const shape=new Float32Array(N),nx=new Float32Array(N),ny=new Float32Array(N),ys=new Float32Array(N);
 function raster(job,masked){
  const p=job.points;if(!p)return;
  for(let k=1;k<p.length-1;k++){
   const ids=[0,k,k+1],[a,b,c]=ids.map(i=>p[i]),d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<.001)continue;
   const loX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),hiX=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),loY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),hiY=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
    const u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/d,v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/d,w=1-u-v;if(Math.min(u,v,w)<0)continue;
    const dep=job.depth||p.map(()=>job.z),z=1/(u/dep[ids[0]]+v/dep[ids[1]]+w/dep[ids[2]]),i=y*W+x;if(z>=zbuf[i])continue;zbuf[i]=z;shape[i]=masked?1:0;
    if(masked){nx[i]=job.normal?.[0]||0;ny[i]=job.normal?.[1]||0;const h=job.height||[.5,.5,.5];ys[i]=(u*h[ids[0]]/dep[ids[0]]+v*h[ids[1]]/dep[ids[1]]+w*h[ids[2]]/dep[ids[2]])*z;}
   }
  }
 }
 for(const j of occluders)raster(j,false);for(const j of actorJobs)raster(j,true);
 const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},sat=x=>Math.max(0,Math.min(1,x)),amount=envelope(opts.time,opts.mode,opts.fromAmount),strength=opts.strength??SETTINGS.strength,motion=sat(opts.motion||0),rim=opts.rim??SETTINGS.rim;
 const sample=(x,y,k)=>{x=Math.max(0,Math.min(W-1,Math.round(x)));y=Math.max(0,Math.min(H-1,Math.round(y)));return clean[(y*W+x)*4+k]};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x,j=i*4;if(opts.showMask){if(shape[i])for(let k=0;k<3;k++)source.data[j+k]=source.data[j+k]*.3+[80,230,150][k]*.7;continue;}
  if(amount<=0)continue;
  if(!shape[i]){for(let k=0;k<3;k++)source.data[j+k]=source.data[j+k]*(1-amount)+clean[j+k]*amount;continue;}
  const m=(x,y)=>shape[Math.max(0,Math.min(H-1,y))*W+Math.max(0,Math.min(W-1,x))],gx=m(x-1,y)-m(x+1,y),gy=m(x,y+1)-m(x,y-1),edge=Math.min(1,Math.hypot(gx,gy)),wave=field(x*720/H,y*720/H,opts.flowTime??opts.time,motion),turb=opts.turbulence??SETTINGS.turbulence;
  const dx=(nx[i]*(.34+.12*motion)+wave[0]*turb*(.76+.30*motion)+gx*.16)*strength*(H/720),dy=-(ny[i]*(.34+.12*motion)+wave[1]*turb*(.76+.30*motion)+gy*.16)*strength*(H/720);
  const height=ys[i]+wave[0]*.004+wave[1]*.003,front=amount*1.12-.06;
  const active=smooth(height-.025,height+.025,front),frontier=(amount>.001&&amount<.999)?Math.pow(Math.max(0,1-Math.abs(height-front)/.020),2):0;
  const fresnel=Math.pow(1-Math.sqrt(Math.max(0,1-Math.min(nx[i]*nx[i]+ny[i]*ny[i],1))),2.5),shimmer=.72+.28*Math.sin(wave[0]*2.8+wave[1]*1.9+(opts.flowTime??opts.time)*1.1),caustic=Math.pow(Math.max(0,1-Math.abs(wave[0]+wave[1])*2.1),10);
  for(let k=0;k<3;k++){
   const split=1+(k===0?1:k===2?-1:0)*(opts.dispersion??SETTINGS.dispersion)*.10;
   const glass=sample(x+dx*split,y+dy*split,k)*(1-edge*rim*.10)+[.62,.85,.94][k]*((fresnel*.28+edge*.30)*rim*shimmer+caustic*.006*turb)*255+[.62,.86,1][k]*frontier*.28*255;
   source.data[j+k]=source.data[j+k]*(1-active)+glass*active;
  }
 }
 ctx.putImageData(source,0,0);return shape.reduce((a,b)=>a+(b>0),0);
}
