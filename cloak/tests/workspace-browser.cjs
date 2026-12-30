const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  for(const entry of ['devkit','devkit-cloak']){
   const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:.5}));
   await page.route(/freemode_(male|female)\.glb$/,r=>r.fulfill({body:fs.readFileSync(path.join(__dirname,'male.glb')),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+entry+'/?effect=kinetic-resonance-v1&v=ui38');
   await page.waitForFunction(()=>window.__devkit?.state.trailMode);
   assert.equal(await page.locator('#trailShoe').inputValue(),await page.evaluate(()=>__devkit.state.shoeProfile));
   assert.equal(await page.locator('#trailShoe').inputValue(),'sport');
   await page.locator('#trailShoe').selectOption('neutral');
   assert.equal(await page.evaluate(()=>__devkit.state.shoeProfile),'neutral');
   assert((await page.locator('#trailHeatSwatch').getAttribute('src')).includes('kinetic-neutral-0'));
   for(const pane of ['character','scene','effect']){
    await page.locator('[data-pane="'+pane+'"]').click();
    for(const id of ['trailPanel','characterSettings','sceneSettings'])assert.equal(await page.locator('#'+id).getAttribute('hidden'),null,id+' was hidden by navigation');
    assert(await page.locator('#libraryPanel').isVisible());assert(await page.locator('#inspectorPanel').isVisible());
   }
   await page.locator('#libraryToggle').click();await page.locator('#libraryToggle').click();assert(await page.locator('#libraryPanel').isVisible());
   await page.locator('#inspectorToggle').click();await page.locator('#inspectorToggle').click();assert(await page.locator('#inspectorPanel').isVisible());
   await page.locator('[data-effect="void-v7-world"]').click();
   await page.waitForFunction(()=>!__devkit.state.trailMode&&__devkit.state.item?.id==='void-v7-world');
   assert(await page.locator('#attachmentPanel').isVisible());assert.equal(await page.locator('#trailPanel').getAttribute('hidden'),'');
   assert(await page.locator('#characterSettings').isVisible());assert(await page.locator('#sceneSettings').isVisible());
   if(entry==='devkit-cloak'){
    const cloak=await page.evaluate(()=>__devkit.state.items.find(x=>x.engine==='cloak').id);
    await page.locator('[data-effect="'+cloak+'"]').click();await page.waitForFunction(()=>__devkit.state.item?.engine==='cloak');
    assert(await page.locator('#cloakPanel').isVisible());assert(await page.locator('#resourceLink').isVisible());
   }
   await page.locator('[data-effect="kinetic-resonance-v1"]').click();await page.waitForFunction(()=>__devkit.state.trailMode);
   await page.waitForFunction(()=>{let maps=0;__devkit.scene.traverse(o=>{if(o.geometry?.parameters?.width===42&&o.material?.map)maps++;});return maps===0;});
   await page.locator('[data-pane="effect"]').click();
   await page.locator('[data-ped="male"]').first().click();await page.waitForFunction(()=>__devkit.state.ped&&!__devkit.state.loading);
   await page.screenshot({path:path.join(__dirname,'workspace-'+entry+'-desktop.png')});
   for(const size of [{width:430,height:950},{width:950,height:430}]){
    await page.setViewportSize(size);
    for(const id of ['libraryToggle','inspectorToggle','toggleNui','sceneToggle']){
     await page.locator('#'+id).click();
     assert(await page.locator('#sceneToggle').isVisible());
     const box=await page.locator('#sceneToggle').boundingBox();assert(box.y+box.height<=size.height+1);
     const top=await page.locator('#sceneToggle').evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert(top,'bottom navigation is covered by a drawer');
    }
    await page.locator('#libraryToggle').click();await page.locator('[data-effect="blood-steps-v1"]').click();
    assert(!await page.locator('#libraryPanel').isVisible());
    await page.locator('#inspectorToggle').click();await page.locator('[data-pane="scene"]').click();
    await page.locator('[data-light="night"]').click();assert.equal(await page.evaluate(()=>__devkit.state.light),'night');
    await page.locator('[data-pane="effect"]').click();
    await page.waitForFunction(()=>document.querySelector('.inspectorBody').scrollTop<2);
    await page.locator('#trailShoe').selectOption('combat');
    await page.locator('#sceneToggle').click();
    await page.locator('#toggleNui').click();assert(!await page.locator('#nuiFrame').isVisible());
    const source='<body style="background:transparent;color:white"><button id="test">Overlay test</button></body>';
    await page.locator('#nuiHtml').fill(source);await page.locator('#runNui').click();
    assert(!await page.locator('#nuiPanel').isVisible());assert(await page.locator('#nuiFrame').isVisible());assert(await page.locator('#stopNui').isVisible());
    await page.locator('#stopNui').click();assert(!await page.locator('#nuiFrame').isVisible());
    await page.locator('#toggleNui').click();assert.equal(await page.locator('#nuiHtml').inputValue(),source);
    await page.locator('#runNui').click();await page.frameLocator('#nuiFrame').locator('#test').press('Escape');
    await page.waitForFunction(()=>document.getElementById('nuiFrame').hidden);
    await page.locator('#inspectorToggle').click();await page.keyboard.press('Escape');assert(!await page.locator('#inspectorPanel').isVisible());
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow');
   }
   await page.setViewportSize({width:430,height:950});await page.locator('#inspectorToggle').click();
   await page.locator('[data-pane="effect"]').click();await page.waitForFunction(()=>document.querySelector('.inspectorBody').scrollTop<2);
   await page.screenshot({path:path.join(__dirname,'workspace-'+entry+'-mobile.png')});
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS '+entry+': persistent desktop settings, effect switching, actual shoe state, mobile/landscape navigation and NUI escape/stop/source retention');
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
