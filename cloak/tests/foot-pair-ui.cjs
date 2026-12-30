const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.5}));
  for(const entry of ['devkit','devkit-cloak']){
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+entry+'/?effect=blood-steps-v1');
   await page.locator('#trailShoe').selectOption('barefoot');
   await page.waitForFunction(()=>document.getElementById('trailHeatSwatch').complete&&document.getElementById('trailHeatSwatch').naturalWidth===512);
   const pair=await page.evaluate(()=>{
    const left=document.getElementById('trailHeatSwatch'),right=document.getElementById('trailScorchSwatch');
    return {same:left.src===right.src,left:getComputedStyle(left).transform,right:getComputedStyle(right).transform,labels:Array.from(document.querySelectorAll('.trailSwatches figcaption'),e=>e.textContent)};
   });
   assert(pair.same);assert.equal(pair.left,'matrix(-1, 0, 0, 1, 0, 0)');assert.equal(pair.right,'none');assert.deepEqual(pair.labels,['Stângul','Dreptul']);
   if(entry==='devkit-cloak')await page.screenshot({clip:await page.locator('.trailSwatches').boundingBox(),path:path.join(__dirname,'feet-pair-fixed.png')});
   console.log('PASS '+entry+': labeled left/right pair with the left sole mirrored');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
