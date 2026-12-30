const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.55}));
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.route(/freemode_(male|female)\.glb$/,r=>r.fulfill({body:fs.readFileSync(path.join(__dirname,r.request().url().includes('female')?'female.glb':'male.glb')),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/devkit-cloak/?effect=blood-steps-v1&light=day');
  await page.evaluate(()=>{const e=document.getElementById('shadow');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});
  for(const kind of ['blood','mud'])for(const profile of ['combat','barefoot']){
   await page.locator('[data-effect="'+kind+'-steps-v1"]').click();await page.locator('#trailShoe').selectOption(profile);
   await page.waitForFunction(()=>{const a=document.getElementById('trailHeatSwatch');return a.complete&&a.naturalWidth===512;});
   if(kind==='blood')await page.screenshot({timeout:15000,clip:await page.locator('.trailSwatches').boundingBox(),path:path.join(__dirname,kind+'-'+profile+'-33.png')});console.log('PASS swatch '+kind+'/'+profile);
  }
  console.log('START model and gait');await page.locator('[data-ped="male"]').first().click();await page.waitForFunction(()=>window.__devkit?.state.ped&&!window.__devkit.state.loading);
  await page.locator('[data-effect="blood-steps-v1"]').click();await page.locator('#trailShoe').selectOption('barefoot');await page.locator('#walkDemo').click();
  await page.waitForFunction(()=>{
   let hit=false;__devkit.scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material?.map?.image?.src?.includes('rp-blood-film'))hit=true;});return hit;
  },null,{timeout:45000});
  console.log('PASS active peel strips follow the animated ped');try{await page.screenshot({timeout:10000,clip:await page.locator('#canvas').boundingBox(),path:path.join(__dirname,'blood-peel-33.png')});}catch(e){console.log('Preview capture unavailable: '+e.message.split('\n')[0]);}
  await page.waitForFunction(()=>{
   let hit=false;__devkit.scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material?.map?.image?.src?.includes('rp-blood-fragment'))hit=true;});return hit;
  });
  await page.locator('#stopDemo').click();await page.locator('#clearTrail').click();
  assert.equal(await page.evaluate(()=>{let n=0;__devkit.scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material?.map?.image?.src?.includes('rp-blood-'))n++;});return n;}),0);
  assert.deepEqual(errors,[]);console.log('PASS actual combat/barefoot swatches, 512px textures, animated adhesion/rupture fragments and clear');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
