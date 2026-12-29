const fs=require('fs'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
(async()=>{
 const server=http.createServer((req,res)=>{res.setHeader('content-type',req.url.endsWith('.js')?'text/javascript':'text/html');res.end(req.url.endsWith('.js')?fs.readFileSync('tests/gpu-fixture.bundle.js'):'<body><script src="/test.js"></script></body>');});
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'],headless:true});
 try{
  const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.ready);
  for(const showMask of [false,true]){
   const r=await page.evaluate(opts=>window.testRender(opts),{showMask});assert.deepEqual(r.errors,[]);assert.equal(r.error,null);assert(r.restored);assert(r.targets.every(t=>t.type===1009));
   fs.writeFileSync('tests/gpu-rgba8-'+showMask+'.png',Buffer.from(r.image.split(',')[1],'base64'));
  }
  const instanced=await page.evaluate(()=>window.testRender({instances:true,showMask:true}));assert.deepEqual(instanced.errors,[]);assert.deepEqual(instanced.samples,[255,255]);assert(instanced.restored);
  const a=await page.evaluate(()=>window.testRender({flowTime:0})),b=await page.evaluate(()=>window.testRender({flowTime:4}));assert.deepEqual(b.errors,[]);
  const {PNG}=require('pngjs'),orange=image=>{const p=PNG.sync.read(Buffer.from(image.split(',')[1],'base64'));let n=0;for(let i=0;i<p.data.length;i+=4)if(p.data[i]>120&&p.data[i]>p.data[i+1]*1.3&&p.data[i+1]>p.data[i+2]*1.15)n++;return n;};
  const visible=await page.evaluate(()=>window.testRender({mode:'off'}));assert(orange(visible.image)>500,'Visible actor fixture missing');assert.equal(orange(a.image),0,'Actor texture leaked through full camouflage');
  const clean=await page.evaluate(()=>window.cleanFrame()),moving=await page.evaluate(()=>window.testRender({flowTime:0,motion:1}));
  const deviation=image=>{const p=PNG.sync.read(Buffer.from(image.split(',')[1],'base64')).data,c=PNG.sync.read(Buffer.from(clean.split(',')[1],'base64')).data;let n=0;for(let i=0;i<p.length;i+=4)n+=Math.abs(p[i]-c[i])+Math.abs(p[i+1]-c[i+1])+Math.abs(p[i+2]-c[i+2]);return n;};
  const walk=await page.evaluate(()=>window.testRender({flowTime:0,motion:.5})),movingLater=await page.evaluate(()=>window.testRender({flowTime:4,motion:1}));
  const restError=deviation(a.image),walkError=deviation(walk.image),runError=deviation(moving.image);
  console.log('Background deviation · rest/walk/run:',restError,walkError,runError);
  assert(restError<runError*.02,'Stationary cloak should leave only a near-invisible optical residue');
  assert(walkError>restError*20&&runError>walkError*1.05,'Movement must reveal increasingly stronger background refraction');
  assert.notEqual(moving.image,movingLater.image,'Moving interference must continue with the activation sweep paused');
  for(const [name,r] of [['still',a],['walk',walk],['run',moving]])fs.writeFileSync('tests/gpu-'+name+'.png',Buffer.from(r.image.split(',')[1],'base64'));


  const classic=await page.evaluate(()=>window.testRender({variant:'classic',motion:0,flowTime:0}));
  const glass=await page.evaluate(()=>window.testRender({variant:'glass',motion:0,flowTime:0}));
  for(const [name,r] of [['classic',classic],['glass',glass]]){assert.equal(r.error,null);assert.deepEqual(r.errors,[]);assert(r.restored);assert(deviation(r.image)>restError*20);fs.writeFileSync('tests/gpu-'+name+'.png',Buffer.from(r.image.split(',')[1],'base64'));}
  assert.notEqual(classic.image,glass.image,'Reference glass must differ from the preserved Predator version');
  const glassLater=await page.evaluate(()=>window.testRender({variant:'glass',flowTime:4,motion:0}));assert.equal(glassLater.image,glass.image,'A stationary glass surface must not generate a moving procedural pattern');
  const sweep=await page.evaluate(()=>window.testRender({variant:'glass',mode:'activate',time:.9,flowTime:0}));assert.equal(sweep.error,null);assert.deepEqual(sweep.errors,[]);fs.writeFileSync('tests/gpu-glass-sweep.png',Buffer.from(sweep.image.split(',')[1],'base64'));
  assert.equal(orange(glass.image),0,'Actor albedo must not leak into held glass camouflage');
  assert.equal(glass.targets.length,3,'Pure refraction must not render an environment cube');
  const back=await page.evaluate(()=>window.testRender({variant:'adaptive',flowTime:0,motion:0}));assert.equal(back.image,a.image,'Switching styles must preserve the adaptive look');
  for(const forceFail of [1,2,3,4]){
   const r=await page.evaluate(opts=>window.testRender(opts),{variant:'glass',reset:true,forceFail});assert.equal(r.error,'Injected render failure');assert(r.restored,'Failed refraction pass left the scene modified');
  }
  const glassReset=await page.evaluate(()=>window.testRender({variant:'glass',reset:true}));assert.equal(glassReset.error,null);assert(glassReset.restored);
  await page.evaluate(()=>window.flatBackground());
  const flat=await page.evaluate(()=>window.testRender({flowTime:0,motion:0})),flatClean=await page.evaluate(()=>window.cleanFrame());
  const p1=PNG.sync.read(Buffer.from(flat.image.split(',')[1],'base64')).data,p2=PNG.sync.read(Buffer.from(flatClean.split(',')[1],'base64')).data;let readable=0;
  for(let i=0;i<p1.length;i+=4)if(Math.max(Math.abs(p1[i]-p2[i]),Math.abs(p1[i+1]-p2[i+1]),Math.abs(p1[i+2]-p2[i+2]))>=4)readable++;
  console.log('Stationary silhouette pixels on a plain background:',readable);assert.equal(readable,0,'Stationary gray outline must disappear against a plain background');
  const flatThin=await page.evaluate(()=>window.testRender({variant:'classic',rim:.6,edgeWidth:.45})),flatThick=await page.evaluate(()=>window.testRender({variant:'classic',rim:.6,edgeWidth:3}));
  const rimPixels=image=>{const p=PNG.sync.read(Buffer.from(image.split(',')[1],'base64')).data;let n=0;for(let i=0;i<p.length;i+=4)if(Math.max(...[0,1,2].map(k=>Math.abs(p[i+k]-p2[i+k])))>=3)n++;return n;};
  const thinCount=rimPixels(flatThin.image),thickCount=rimPixels(flatThick.image);console.log('Outline pixels · thin/thick:',thinCount,thickCount);assert(thickCount>thinCount*1.5&&thickCount>0,'Outline width must change the actual rim band, not just opacity');
  const unlitPlasma=await page.evaluate(()=>window.testRender({variant:'glass',rim:0,motion:0}));assert.equal(unlitPlasma.image,flatClean,'A uniform background must pass through Plasma without white lighting patches or porcelain shading');
  const mid=(150*400+200)*4;assert(Math.max(...[0,1,2].map(k=>Math.abs(p1[mid+k]-p2[mid+k])))<=2,'Body-wide tint must not replace the clean background');
  for(const forceFail of [1,2,3,4]){
   const r=await page.evaluate(opts=>window.testRender(opts),{reset:true,forceFail});assert.equal(r.error,'Injected render failure');assert(r.restored,'Failed pass left the scene modified');
   const next=await page.evaluate(()=>window.testRender({reset:true}));assert.equal(next.error,null);assert(next.restored);
  }
  const incomplete=await page.evaluate(()=>window.testRender({reset:true,forceIncomplete:true}));assert.equal(incomplete.error,'Framebuffer incomplet');assert(incomplete.restored);
  const large=await page.evaluate(()=>window.testRender({reset:true,width:2400,height:1000}));assert.equal(large.error,null);assert(large.targets.every(t=>t.width<=2048&&t.height<=2048&&t.width*t.height<=1500000));assert.deepEqual(large.errors,[]);
  await page.evaluate(()=>window.loseContext());await page.waitForFunction(()=>window.isContextLost());await page.waitForTimeout(100);
  await page.evaluate(()=>window.restoreContext());await page.waitForFunction(()=>!window.isContextLost());
  const restored=await page.evaluate(()=>window.testRender({}));assert.equal(restored.error,null);assert(restored.restored);assert.deepEqual(restored.errors,[]);
  const restoredGlass=await page.evaluate(()=>window.testRender({variant:'glass'}));assert.equal(restoredGlass.error,null);assert(restoredGlass.restored);assert.deepEqual(restoredGlass.errors,[]);
  console.log('PASS GPU: RGBA8, refraction + mask, instanced equipment, animated waves, failures in all four passes, incomplete framebuffer, bounded targets, context loss/restoration');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
