const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{
  let file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)){res.writeHead(404);return res.end();}
  res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async()=>{
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.7}));
  await page.route(/freemode_(male|female)\.glb$/,r=>r.fulfill({body:fs.readFileSync(path.join(__dirname,r.request().url().includes('female')?'female.glb':'male.glb')),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/devkit-cloak/?effect=kinetic-resonance-v1&v=kr37');
  await page.evaluate(()=>{const e=document.getElementById('shadow');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.equal(await page.locator('#trailTitle').textContent(),'Kinetic Resonance · Aura + Footprints');
  await page.locator('#trailShoe').selectOption('combat');
  await page.locator('[data-ped="male"]').first().click();await page.waitForFunction(()=>window.__devkit?.state.ped&&!__devkit.state.loading);
  await page.waitForFunction(()=>{const found=new Set();__devkit.scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material?.map?.image?.src)for(const n of ['kr-filament','kr-mist','kr-spark'])if(o.material.map.image.src.includes(n))found.add(n);});return found.size===3;});
  await page.locator('#front').click();await page.locator('#canvas').hover();await page.mouse.wheel(0,-550);
  await page.waitForFunction(()=>__devkit.state.elapsed>1.4);
  await page.screenshot({clip:await page.locator('#canvas').boundingBox(),path:path.join(__dirname,'kinetic-idle.png'),timeout:15000});
  await page.evaluate(()=>{window.__contacts=[];const proto=FiveMFootTrail.Trail.prototype,original=proto.observe;proto.observe=function(side,sample,now){const hit=original.call(this,side,sample,now);if(hit)__contacts.push({...this.frame(now)[0]});return hit;};});
  await page.locator('#walkDemo').click();await page.waitForFunction(()=>__contacts.length>=6);
  await page.locator('#stopDemo').click();
  assert.deepEqual(await page.evaluate(()=>[...new Set(__contacts.map(p=>p.side))].sort()),['L','R']);
  await page.screenshot({clip:await page.locator('#canvas').boundingBox(),path:path.join(__dirname,'kinetic-walk.png'),timeout:15000});
  const opacity=await page.evaluate(()=>{const values=[];__devkit.state.ped.traverse(o=>{if(o.isSkinnedMesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])values.push(mat.opacity);});return values;});assert(opacity.every(v=>v===1),'effect must not hide or make the character transparent');
  await page.locator('[data-effect="blood-steps-v1"]').click();
  assert.equal(await page.evaluate(()=>{let n=0;__devkit.scene.traverse(o=>{if(o.isMesh&&o.visible&&/kr-|kinetic-/.test(o.material?.map?.image?.src||''))n++;});return n;}),0);
  await page.locator('[data-effect="kinetic-resonance-v1"]').click();
  await page.getByRole('tab',{name:'Ped',exact:true}).click();await page.locator('[data-ped="female"]').last().click();await page.waitForFunction(()=>__devkit.state.sex==='female'&&!__devkit.state.loading);
  await page.getByRole('tab',{name:'Effect',exact:true}).click();
  await page.waitForFunction(()=>{let n=0;__devkit.scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material?.map?.image?.src?.includes('kr-filament'))n++;});return n>=8;});
  assert.deepEqual(errors,[]);console.log('PASS actual WebGL M/F: idle aura, mist and sparks, L/R walking trail, opaque ped, switching styles cleans Kinetic');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
