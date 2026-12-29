import {opticalLayersAt,insetCoverageAt} from '../shared/optical-layers.js';
import {SETTINGS,envelope,field,opticalSignal} from '../shared/cloak.js';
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
 const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},sat=x=>Math.max(0,Math.min(1,x)),amount=envelope(opts.time,opts.mode,opts.fromAmount),strength=opts.strength??SETTINGS.strength,motion=sat(opts.motion||0),rim=opts.rim??SETTINGS.rim,classic=opts.variant==='classic',plasma=opts.variant==='glass';
 let loX=W,hiX=0,loY=H,hiY=0;for(let i=0;i<N;i++)if(shape[i]){const x=i%W,y=Math.floor(i/W);loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);}
 const centerX=(loX+hiX)/2,centerY=(loY+hiY)/2;
 const sample=(x,y,k)=>{x=Math.max(0,Math.min(W-1,Math.round(x)));y=Math.max(0,Math.min(H-1,Math.round(y)));return clean[(y*W+x)*4+k]};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x,j=i*4;if(opts.showMask){if(shape[i])for(let k=0;k<3;k++)source.data[j+k]=source.data[j+k]*.3+[80,230,150][k]*.7;continue;}
  if(amount<=0)continue;
  if(!shape[i]){for(let k=0;k<3;k++)source.data[j+k]=source.data[j+k]*(1-amount)+clean[j+k]*amount;continue;}
  const wave=field(x*720/H,y*720/H,opts.flowTime??opts.time,motion),turb=opts.turbulence??SETTINGS.turbulence;
  const transition=4*amount*(1-amount),noise=.025+.22*motion+.7*transition;
  const layers=opticalLayersAt(x,y,W,H,shape,H/720),shell=1-insetCoverageAt(x,y,W,H,shape,(classic?3.5:.85)*H/720),gain=(strength/16)*(.18+.08*motion);
  const dx=(x-centerX)*layers*gain+(nx[i]*(.36+.20*motion)+wave[0]*turb*noise)*strength*(H/720),dy=(y-centerY)*layers*gain-(ny[i]*(.36+.20*motion)+wave[1]*turb*noise)*strength*(H/720);
  const height=(plasma?Math.sin(x*.025*720/H+(opts.flowTime??opts.time)*1.7)*.012:0)+ys[i]+nx[i]*.016+ny[i]*.012+wave[0]*.002+wave[1]*.0015,front=amount*1.12-.06;
  const active=smooth(height-.015,height+.015,front),frontier=(amount>.001&&amount<.999)?Math.pow(Math.max(0,1-Math.abs(height-front)/.015),2):0;
  const fresnel=Math.pow(1-Math.sqrt(Math.max(0,1-Math.min(nx[i]*nx[i]+ny[i]*ny[i],1))),3.5),shimmer=.85+.15*Math.sin(wave[0]*2.8+wave[1]*1.9+(opts.flowTime??opts.time)*.4);
  const luma=Math.pow((.2126*sample(x+dx,y+dy,0)+.7152*sample(x+dx,y+dy,1)+.0722*sample(x+dx,y+dy,2))/255,2.2),polarity=luma<.30?1:-1;
  for(let k=0;k<3;k++){
   const split=1+(k===0?1:k===2?-1:0)*(opts.dispersion??SETTINGS.dispersion)*.10;
   const linear=Math.pow(sample(x+dx*split,y+dy*split,k)/255,2.2)+polarity*shell*(classic?.12:.035)*rim+[.78,.88,1][k]*fresnel*(classic?.06:.025)*rim*shimmer*(.8+.2*motion);
   const bent=Math.pow(Math.max(0,linear),1/2.2)*255,signal=classic||plasma?1:opticalSignal(motion,amount);
   let refracted=clean[j+k]*(1-signal)+bent*signal;
   if(plasma){
    const rx=x+(nx[i]*1.65+wave[0]*.15)*strength*H/720,ry=y-(ny[i]*1.65+wave[1]*.15)*strength*H/720;
    const reflection=sample(centerX+nx[i]*W*.55,H*.65-ny[i]*H*.5,k),reflectionWeight=.30+.58*fresnel;
    const highlight=Math.pow(Math.max(0,nx[i]*-.4+ny[i]*.8+Math.sqrt(Math.max(0,1-nx[i]*nx[i]-ny[i]*ny[i]))*.45),32)*60;
    refracted=sample(rx,ry,k)*(1-reflectionWeight)+Math.min(255,reflection*1.5)*reflectionWeight+highlight+shell*9+fresnel*12;
   }
   const sweep=frontier*(plasma?.7:.30),glass=refracted*(1-sweep)+(plasma?[.12,.85,1]:[.75,.90,1])[k]*sweep*255;
   source.data[j+k]=source.data[j+k]*(1-active)+glass*active;
  }
 }
 ctx.putImageData(source,0,0);return shape.reduce((a,b)=>a+(b>0),0);
}
