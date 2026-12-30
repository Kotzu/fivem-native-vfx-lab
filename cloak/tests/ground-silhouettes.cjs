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
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.7}));
  await page.route(/freemode_(male|female)\.glb$/,r=>r.fulfill({body:fs.readFileSync(path.join(__dirname,r.request().url().includes('female')?'female.glb':'male.glb')),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/devkit-cloak/?effect=blood-steps-v1&v=soles35');
  await page.evaluate(()=>{const e=document.getElementById('shadow');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.locator('#trailShoe').selectOption('combat');
  await page.locator('[data-ped="male"]').first().click();
  await page.waitForFunction(()=>window.__devkit?.state.ped&&!__devkit.state.loading);
  await page.evaluate(()=>{
   window.__contacts=[];const proto=FiveMFootTrail.Trail.prototype,original=proto.observe;
   proto.observe=function(side,sample,now){const hit=original.call(this,side,sample,now);if(hit)__contacts.push({...this.frame(now)[0]});return hit;};
  });
  await page.locator('#walkDemo').click();
  await page.waitForFunction(()=>__contacts.length>=6);
  await page.locator('#stopDemo').click();
  const drawn=await page.evaluate(()=>{
   const rows=[],m=FiveMFootTrail.math;
   __devkit.scene.traverse(mesh=>{
    const img=mesh.material?.map?.image;if(!mesh.isMesh||!mesh.visible||!img?.src?.includes('blood-combat-'))return;
    const pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,points=Array.from({length:4},(_,i)=>[pos.getX(i),-pos.getZ(i),pos.getY(i)]);
    const print=__contacts.find(p=>p.quad.every((v,i)=>m.length(m.sub(v,points[i]))<.01));if(!print)return;
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
    const a=ctx.getImageData(0,0,c.width,c.height).data;
    const run=y=>{let best=[],current=[];for(let x=0;x<c.width;x++){if(a[(Math.round(y*c.height/512)*c.width+x)*4+3]>35)current.push(x);else{if(current.length>best.length)best=current;current=[];}}if(current.length>best.length)best=current;return [best[0]/2,best.at(-1)/2];};
    const ball=run(160),arch=run(265),shape=(arch[0]-ball[0])-(ball[1]-arch[1]);
    rows.push({side:print.side,shape,u0:uv.getX(0),texture:new URL(img.src).pathname.split('/').at(-1)});
   });return rows;
  });
  assert.deepEqual(new Set(drawn.map(p=>p.side)),new Set(['L','R']));
  for(const p of drawn){assert(p.shape>=12);assert.equal(p.u0,p.side==='L'?1:0);}
  console.log('PASS actual WebGL ground soles: '+JSON.stringify(drawn));
  await page.screenshot({clip:await page.locator('#canvas').boundingBox(),path:path.join(__dirname,'ground-soles35.png'),timeout:15000});
  await page.screenshot({clip:await page.locator('.trailSwatches').boundingBox(),path:path.join(__dirname,'pair-soles35.png'),timeout:15000});
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
