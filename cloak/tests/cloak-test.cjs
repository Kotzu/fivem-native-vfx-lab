const fs=require('fs'),assert=require('node:assert/strict');
async function mod(path){return import(require('url').pathToFileURL(require('path').resolve(path)).href);}
(async()=>{
 const {attachedGraph,validateFrame}=await mod('native/geometry-contract.js');const parents={2:1,3:2,4:3,5:999,8:7,7:8,12:0};
 const api={exists:e=>e>0,parent:e=>parents[e]||0,model:e=>100+e,appearance:e=>'outfit-'+e};
 const graph=attachedGraph(1,[4,3,2,5,7,8],12,api);assert.deepEqual(graph.map(n=>n.entity),[1,12,2,3,4]);
 const frame={format:'optical-cloak-1',exact:true,time:1000,entities:graph};assert(validateFrame(graph,frame,1020).ok);assert(!validateFrame(graph,frame,1120).ok);
 for(const field of ['model','parent','appearance']){let bad=JSON.parse(JSON.stringify(frame));bad.entities[2][field]=null;assert(!validateFrame(graph,bad,1020).ok);}
 assert(!validateFrame(graph,{...frame,entities:graph.slice(1)},1020).ok);
 const {envelope,field,SWEEP_DURATION,opticalSignal,advanceMotion,variantIndex}=await mod('shared/cloak.js');assert.equal(envelope(0),0);assert.equal(envelope(2),1);assert.equal(envelope(8),0);assert.equal(envelope(0,'hold'),1);
 for(let t=0;t<10;t+=.1){assert(envelope(t)>=0&&envelope(t)<=1);assert(field(20,30,t).every(Number.isFinite));}
 assert.equal(envelope(SWEEP_DURATION,'activate'),1);assert.equal(envelope(SWEEP_DURATION,'deactivate'),0);
 const halfway=envelope(.4,'activate');assert(halfway>0&&halfway<1);assert.equal(envelope(0,'deactivate',halfway),halfway);assert.equal(envelope(SWEEP_DURATION,'deactivate',halfway),0);
 for(let t=0;t<=SWEEP_DURATION;t+=.01){assert(envelope(t,'activate',.3)>=.3);assert(envelope(t,'deactivate',.8)<=.8);}

 assert.equal(variantIndex('classic'),1);assert.equal(variantIndex('glass'),2);assert.equal(variantIndex('adaptive'),0);assert.equal(variantIndex('unknown'),0);
 assert.equal(opticalSignal(0),.01);assert.equal(opticalSignal(1),1);assert(opticalSignal(.5)>.7);
 let motion=0;for(let i=0;i<30;i++)motion=advanceMotion(motion,1,1/60);assert(motion>.99);
 for(let i=0;i<90;i++)motion=advanceMotion(motion,0,1/60);assert.equal(motion,0);
 const a30=Array.from({length:30}).reduce(m=>advanceMotion(m,.5,1/30),0),a120=Array.from({length:120}).reduce(m=>advanceMotion(m,.5,1/120),0);assert(Math.abs(a30-a120)<1e-10,'Motion envelope must be frame-rate independent');
 const {opticalLayersAt,insetCoverageAt}=await mod('shared/optical-layers.js');
 const rect=new Float32Array(100*100);for(let y=10;y<90;y++)for(let x=10;x<90;x++)rect[y*100+x]=1;
 assert.equal(opticalLayersAt(50,50,100,100,rect,1),1);
 assert(opticalLayersAt(11,50,100,100,rect,1)<opticalLayersAt(20,50,100,100,rect,1));
 assert.equal(insetCoverageAt(11,50,100,100,rect,3.5),0);
 rect[50*100+52]=0;assert.equal(insetCoverageAt(50,50,100,100,rect,2),0,'Inset must preserve a gap beside equipment');
 const {createCanvas}=require('@napi-rs/canvas'),{softwareCloak}=await mod('src/cloak-software.js');
 const canvas=createCanvas(80,80),ctx=canvas.getContext('2d'),bg=createCanvas(80,80),b=bg.getContext('2d');
 for(let y=0;y<80;y++){b.fillStyle='rgb('+y*3+',90,60)';b.fillRect(0,y,80,1)}ctx.drawImage(bg,0,0);
 const job={points:[[20,10],[60,10],[60,70],[20,70]],depth:[2,2,2,2],height:[1,1,0,0],normal:[.3,.3],z:2};
 const smaller={points:[[30,20],[50,20],[50,60],[30,60]],depth:[1,1,1,1],z:1};
 const n=softwareCloak(ctx,bg,[job],[smaller],{time:2,mode:'hold',showMask:true});assert.equal(n,1600);
 const image=ctx.getImageData(0,0,80,80).data;assert.equal(image[(40*80+40)*4],120);assert(image[(40*80+25)*4+1]>image[(40*80+25)*4]);assert.equal(image[(40*80+10)*4],120);
 ctx.drawImage(bg,0,0);softwareCloak(ctx,bg,[job],[],{time:2,mode:'hold'});const d=ctx.getImageData(0,0,80,80).data;assert.equal(d[(2*80+2)*4],bg.getContext('2d').getImageData(2,2,1,1).data[0]);
 fs.writeFileSync('tests/mask-test.png',canvas.toBuffer('image/png'));
 console.log('PASS attachment descendants, current weapon, unsupported/mismatched/stale geometry rejection, transition bounds, exact polygon mask and foreground depth');
})();
