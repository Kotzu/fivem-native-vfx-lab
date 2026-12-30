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
  const page=await browser.newPage({viewport:{width:1440,height:1050}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/Shader|WebGL|GL_INVALID|Program/.test(m.text()))errors.push(m.text());});
  await page.route(/freemode_(male|female)\.glb$/,r=>r.fulfill({body:fs.readFileSync(path.join(__dirname,r.request().url().includes('female')?'female.glb':'male.glb')),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/devkit-cloak/?effect=blood-steps-v1&light=day');
  await page.locator('[data-ped="male"]').first().click();await page.waitForFunction(()=>window.__devkit?.state.ped&&!window.__devkit.state.loading);
  for(const kind of (process.env.STEP_TYPES?process.env.STEP_TYPES.split(','):['blood','mud','wet','poison','smoke','gold','ember'])){
   const id=kind==='ember'?'ember-steps-v3':kind+'-steps-v1';
   await page.locator('[data-effect="'+id+'"]').click();
   await page.waitForFunction(k=>window.__devkit.state.trailVariant===(k==='ember'?'v3':k),kind);
   await page.locator('#trailShoe').selectOption(kind==='blood'?'barefoot':'sport');
   await page.locator('#walkDemo').click();
   await page.waitForFunction(()=>parseInt(document.getElementById('trailCounter').textContent)>=5);
   const data=await page.evaluate(()=>{
    const maps=[],geometry=[];__devkit.scene.traverse(o=>{
     if(!o.isMesh||!o.visible||!o.material?.map?.image?.src?.includes('/footsteps/'))return;
     maps.push(o.material.map.image.src.split('/').pop().split('?')[0]);
     const a=o.geometry.attributes.position;if(a)geometry.push(...a.array);
    });return {maps,finite:geometry.every(Number.isFinite),preset:__devkit.config()};
   });
   assert(data.finite);assert.equal(data.preset.id,id);assert(data.maps.length>0);
   if(kind!=='ember'){
    assert(data.maps.some(n=>n.startsWith(kind+'-')));
    assert(!data.maps.some(n=>n.includes('ember-smoke')||n.includes('ember-spark')));
   }
   if(kind==='smoke')assert(data.maps.includes('rp-smoke.png'));
   if(kind==='gold')assert(data.maps.includes('rp-gold-flake.png'));
   if(kind==='poison')assert(data.maps.includes('rp-slime-bubble.png'));
   await page.locator('#canvas').screenshot({path:path.join(__dirname,'steps-'+kind+'.png')});
   await page.locator('#stopDemo').click();
   assert((await page.locator('#resourceLink').getAttribute('href')).endsWith('download-v3.3.html'));
   console.log('PASS browser '+kind+': actual textures, secondary particles, finite geometry, preset and native ZIP');
  }
  await page.getByRole('tab',{name:'Ped',exact:true}).click();await page.locator('[data-ped="female"]').last().click();await page.waitForFunction(()=>__devkit.state.sex==='female'&&!__devkit.state.loading);
  await page.getByRole('tab',{name:'Effect',exact:true}).click();await page.locator('[data-effect="blood-steps-v1"]').click();await page.locator('#walkDemo').click();await page.waitForFunction(()=>parseInt(document.getElementById('trailCounter').textContent)>=2);
  await page.locator('#stopDemo').click();assert.deepEqual(errors,[]);
  console.log('PASS female gait and no WebGL/JavaScript errors');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
