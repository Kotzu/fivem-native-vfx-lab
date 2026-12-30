const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const packaged=path.resolve(__dirname,'../fivemro_native_vfx_tester');
const root=fs.existsSync(packaged)?packaged:path.resolve(__dirname,'../../native-tester/fivemro_native_vfx_tester');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../cloak')]}));
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.GetParentResourceName=()=> 'vfxlab';window.calls=[];const real=window.fetch;
   window.fetch=async(url,options)=>{
    if(String(url).startsWith('https://vfxlab/')){calls.push({url:String(url),data:JSON.parse(options.body)});return new Response(JSON.stringify({ok:true,opened:true}),{headers:{'content-type':'application/json'}});}
    return real(url,options);
   };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/html/index.html');
  await page.getByRole('button',{name:'Kinetic Resonance · Drift + Ground',exact:true}).click();
  assert((await page.locator('#trailInfo').textContent()).includes('glezne'));
  await page.getByRole('button',{name:'Play & hide',exact:true}).click();
  assert.equal((await page.evaluate(()=>calls.at(-1).data)).id,'kinetic-resonance-v1');
  await page.getByRole('button',{name:'Ember Steps V3',exact:true}).click();
  assert.equal(await page.locator('#profile').inputValue(),'auto');
  await page.getByRole('button',{name:'Play & hide',exact:true}).click();
  const call=await page.evaluate(()=>calls.at(-1));assert(call.url.endsWith('/play'));assert.equal(call.data.profile,'auto');assert.equal(call.data.id,'ember-steps-v3');assert.equal(call.data.hide,true);
  await page.evaluate(()=>window.postMessage({type:'emberShoe',label:'Black Work Boots',profileLabel:'Bocanc de lucru',source:'metadata'},'*'));
  await page.waitForFunction(()=>document.getElementById('detectedShoe').textContent.includes('Bocanc de lucru'));
  await page.evaluate(()=>window.postMessage({type:'emberShoe',label:'<img src=x onerror=alert(1)>',profileLabel:'Talpă neutră',source:'unknown'},'*'));
  await page.waitForFunction(()=>document.getElementById('detectedShoe').textContent.includes('pattern neutru'));
  assert.equal(await page.locator('#detectedShoe img').count(),0);assert.equal(await page.locator('#profile').inputValue(),'auto');
  await page.getByRole('button',{name:'Ember Steps V1',exact:true}).click();assert.equal(await page.locator('#detectedShoe').isVisible(),false);
  await page.getByRole('button',{name:'■ Stop',exact:true}).click();assert((await page.evaluate(()=>calls.at(-1).url)).endsWith('/stop'));
  await page.getByRole('button',{name:'Predator',exact:true}).click();
  assert.equal(await page.locator('#selectedName').textContent(),'Predator · Native cloak');
  assert(await page.locator('#predatorControls').isVisible());assert(!await page.locator('#controls').isVisible());
  await page.locator('#cloakProfile').selectOption('ghost');
  await page.getByRole('button',{name:'Activează și închide',exact:true}).click();
  const cloak=await page.evaluate(()=>calls.at(-1));assert(cloak.url.endsWith('/play'));assert.equal(cloak.data.id,'predator-native-v1');assert.equal(cloak.data.cloakProfile,'ghost');assert.equal(cloak.data.hide,true);
  await page.evaluate(()=>window.postMessage({type:'predatorState',active:false,armed:true,allowed:true,cooldown:5},'*'));
  await page.waitForFunction(()=>document.getElementById('predatorState').textContent.includes('5 s'));
  await page.getByRole('button',{name:'Dezactivează',exact:true}).click();assert((await page.evaluate(()=>calls.at(-1).url)).endsWith('/stop'));
  await page.getByRole('button',{name:'Trails',exact:true}).click();
  await page.evaluate(()=>window.postMessage({type:'open',selectedEffect:'predator-native-v1'},'*'));
  await page.waitForFunction(()=>document.getElementById('predatorControls').hidden===false);
  for(const size of [{width:1280,height:900},{width:640,height:520}]){
   await page.setViewportSize(size);
   const before=await page.locator('footer').boundingBox();
   await page.locator('.nativeSettings').evaluate(e=>e.scrollTop=e.scrollHeight);
   await page.locator('#effects').evaluate(e=>e.scrollTop=e.scrollHeight);
   const after=await page.locator('footer').boundingBox();
   assert.equal(before.y,after.y,'Play/Stop moved with a scrollable panel');
   assert(after.y+after.height<=size.height,'footer extends outside viewport');
   for(const id of ['query','hide','play','playHide','stop'])assert(await page.locator('#'+id).isVisible(),id+' became inaccessible');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  assert.deepEqual(errors,[]);console.log('PASS Chromium NUI: Auto request, detected category, unknown fallback, safe label rendering, V1, Stop, Predator category/profiles/activation/status and menu selection');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
