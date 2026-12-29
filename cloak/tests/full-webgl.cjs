const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright'),{PNG}=require('pngjs');
const root=path.resolve(__dirname,'../..');
const serve=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(req.url.split('?')[0]);
 let file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)){res.writeHead(404);res.end();return;}
 res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
function stats(image){const png=PNG.sync.read(Buffer.from(image.split(',')[1],'base64'));let black=0,white=0,green=0;for(let i=0;i<png.data.length;i+=4){const [r,g,b]=png.data.slice(i,i+3);if(r<4&&g<4&&b<4)black++;if(r>251&&g>251&&b>251)white++;if(g>r*1.2&&g>b*1.1)green++;}return {black:black/(png.width*png.height),white:white/(png.width*png.height),green:green/(png.width*png.height)};}
(async()=>{serve.listen(0,'127.0.0.1');await new Promise(r=>serve.once('listening',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'],headless:true});try{
 const page=await browser.newPage({viewport:{width:1300,height:950}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/Shader|WebGL|GL_INVALID|Program/.test(m.text()))errors.push(m.text())});
 const modelRoute=async r=>{const sex=r.request().url().includes('freemode_female')?'female':'male';await r.fulfill({body:fs.readFileSync('tests/'+sex+'.glb'),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}})};
 await page.route(/freemode_(male|female)\.glb$/,modelRoute);
 await page.goto('http://127.0.0.1:'+serve.address().port+'/devkit-cloak/?effect=optical-cloak-v1');await page.waitForFunction(()=>window.__devkit?.state.item?.engine==='cloak');await page.locator('[data-ped="male"]').first().click();await page.waitForFunction(()=>window.__devkit?.state.ped&&!window.__devkit.state.loading);
 assert((await page.locator('#engine').textContent()).includes('WebGL'));
 await page.locator('#cloakBackdrop').uncheck();await page.waitForFunction(()=>window.__devkit.scene.children.some(o=>o.isGroup&&o.children.some(m=>m.isMesh&&m.material?.roughness===.88&&!m.material.map)));
 await page.locator('#cloakBackdrop').check();await page.waitForFunction(()=>window.__devkit.scene.children.some(o=>o.isGroup&&o.children.some(m=>m.isMesh&&m.material?.roughness===.88&&m.material.map)));
 assert.equal(await page.locator('#cloakControls').isVisible(),true);assert.equal(await page.locator('#fxTransport').isVisible(),false);assert.equal(await page.locator('#cloakState').textContent(),'OPRIT');assert.equal(await page.locator('#cloakDeactivate').isDisabled(),true);
 await page.locator('#cloakActivate').click();await page.waitForTimeout(1000);assert.equal(await page.evaluate(()=>window.__devkit.state.playing),true,'Activation should last longer than one second');await page.waitForFunction(()=>!window.__devkit.state.playing);assert.equal(await page.locator('#cloakState').textContent(),'ACTIV');
 await page.waitForTimeout(2500);assert.equal(await page.locator('#cloakState').textContent(),'ACTIV','Cloak must stay active after the sweep');


 if(!process.argv.includes('--responsive-only')){
 for(const [bag,weapon,pose] of [['backpack','rifle','aim'],['duffle','sword','walk'],['backpack','bat','idle']]){
  await page.locator('#cloakBag').selectOption(bag);await page.locator('#cloakWeapon').selectOption(weapon);await page.getByRole('tab',{name:'Ped',exact:true}).click();await page.locator('#pose').selectOption(pose);await page.getByRole('tab',{name:'Effect',exact:true}).click();
  for(const mask of [false,true]){await page.locator('#cloakMask').setChecked(mask);await page.waitForTimeout(150);const image=await page.locator('#canvas').evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>resolve(c.toDataURL()))));const s=stats(image);console.log(bag,weapon,pose,mask,s);assert(s.black<.85&&s.white<.85,'Blank canvas');if(mask)assert(s.green>.001,'Mask overlay not visible');fs.writeFileSync('tests/webgl-'+bag+'-'+weapon+'-'+mask+'.png',Buffer.from(image.split(',')[1],'base64'));}
 }
 await page.locator('#cloakMask').uncheck();
 for(const preset of ['subtle','intense','predator']){await page.locator('[data-cloak-preset="'+preset+'"]').click();assert.equal(await page.locator('[data-cloak-preset="'+preset+'"]').getAttribute('aria-pressed'),'true');}
 await page.locator('#cloakDeactivate').click();await page.waitForFunction(()=>window.__devkit.state.cloakMode==='deactivate'&&!window.__devkit.state.playing);assert.equal(await page.evaluate(()=>window.__devkit.state.cloak.fromAmount>0),true);
 await page.waitForTimeout(900);assert.equal(await page.evaluate(()=>window.__devkit.state.cloakMode), 'deactivate');assert.equal(await page.evaluate(()=>window.__devkit.state.playing),false);
 const originalImage=await page.locator('#canvas').evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>resolve(c.toDataURL()))));fs.writeFileSync('tests/predator-visible.png',Buffer.from(originalImage.split(',')[1],'base64'));
 await page.locator('#cloakActivate').click();await page.waitForFunction(()=>window.__devkit.state.cloakMode==='activate'&&!window.__devkit.state.playing);assert.equal(await page.locator('#cloakMask').isChecked(),false);
 const liquidImage=await page.locator('#canvas').evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>resolve(c.toDataURL()))));fs.writeFileSync('tests/predator-active.png',Buffer.from(liquidImage.split(',')[1],'base64'));console.log('PASS Predator presets and persistent activation/deactivation');
 await page.getByRole('tab',{name:'Ped',exact:true}).click();await page.locator('#pose').selectOption('walk');
 await page.waitForFunction(()=>window.__devkit.state.cloakMotion>.48);
 let shot=await page.locator('#canvas').evaluate(c=>new Promise(r=>requestAnimationFrame(()=>r(c.toDataURL()))));fs.writeFileSync('tests/predator-moving.png',Buffer.from(shot.split(',')[1],'base64'));
 await page.locator('#pose').selectOption('idle');await page.waitForFunction(()=>window.__devkit.state.cloakMotion===0);
 shot=await page.locator('#canvas').evaluate(c=>new Promise(r=>requestAnimationFrame(()=>r(c.toDataURL()))));fs.writeFileSync('tests/predator-still.png',Buffer.from(shot.split(',')[1],'base64'));
 const before=await page.evaluate(()=>window.__devkit.actor.position.toArray());await page.locator('#canvas').click();await page.keyboard.down('w');await page.waitForFunction(()=>window.__devkit.state.cloakMotion>.3);await page.keyboard.up('w');
 await page.waitForFunction(()=>window.__devkit.state.cloakMotion===0);
 const after=await page.evaluate(()=>window.__devkit.actor.position.toArray());assert.notDeepEqual(before,after,'WASD movement must drive refraction');
 assert.equal(await page.locator('#cloakState').textContent(),'ACTIV','Stopping should keep cloak active');
 console.log('PASS walk/idle/WASD motion reveal and smooth return to near-invisibility');
 await page.getByRole('tab',{name:'Effect',exact:true}).click();await page.locator('#cloakBag').selectOption('backpack');await page.locator('#cloakWeapon').selectOption('rifle');
 await page.getByRole('tab',{name:'Ped',exact:true}).click();await page.locator('#pose').selectOption('aim');await page.getByRole('tab',{name:'Effect',exact:true}).click();
 for(const variant of ['classic','glass','adaptive']){
  await page.locator('#cloakVariant').selectOption(variant);await page.waitForFunction(v=>window.__devkit.state.cloak.variant===v,variant);
  assert.equal(await page.locator('#cloakState').textContent(),'ACTIV');assert.equal(await page.evaluate(()=>window.__devkit.config().settings.variant),variant);
  assert.equal(await page.evaluate(()=>!!window.__devkit.state.cloakErrorReported),false);
  const shot=await page.locator('#canvas').evaluate(c=>new Promise(r=>requestAnimationFrame(()=>r(c.toDataURL()))));fs.writeFileSync('tests/predator-variant-'+variant+'.png',Buffer.from(shot.split(',')[1],'base64'));
 }
 await page.locator('#cloakVariant').selectOption('glass');await page.getByRole('tab',{name:'Scene',exact:true}).click();await page.locator('[data-light="day"]').click();
 const glassDay=await page.locator('#canvas').evaluate(c=>new Promise(r=>requestAnimationFrame(()=>r(c.toDataURL()))));fs.writeFileSync('tests/predator-glass-day.png',Buffer.from(glassDay.split(',')[1],'base64'));
 console.log('PASS three independent variants and retained active state / export selection');
 }
 await page.getByRole('tab',{name:'Ped',exact:true}).click();await page.locator('[data-ped="female"]').last().click();await page.waitForFunction(()=>window.__devkit?.state.sex==='female'&&!window.__devkit.state.loading);await page.getByRole('tab',{name:'Effect',exact:true}).click();
 if(await page.locator('#cloakActivate').isEnabled()){await page.locator('#cloakActivate').click();await page.waitForFunction(()=>!window.__devkit.state.playing);}await page.locator('#cloakMask').check();
 const femaleImage=await page.locator('#canvas').evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>resolve(c.toDataURL()))));assert(stats(femaleImage).green>.001,'Female mask missing');
 await page.setViewportSize({width:3840,height:2160});await page.waitForTimeout(300);const pixels=await page.locator('#canvas').evaluate(c=>c.width*c.height);assert(pixels<=2073600,'UHD canvas exceeds pixel budget');console.log('PASS Female mask and UHD canvas budget',pixels);await page.screenshot({path:'tests/webgl-full-page.png'});await page.close();
 const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});mobile.on('pageerror',e=>errors.push(e.message));mobile.on('console',m=>{if(m.type()==='error'&&/Shader|WebGL|GL_INVALID|Program/.test(m.text()))errors.push(m.text())});await mobile.route(/freemode_(male|female)\.glb$/,modelRoute);
 await mobile.goto('http://127.0.0.1:'+serve.address().port+'/devkit-cloak/?effect=optical-cloak-v1&variant=glass&light=day',{waitUntil:'domcontentloaded',timeout:60000});await mobile.locator('[data-ped="female"]').first().click();await mobile.waitForFunction(()=>window.__devkit?.state.sex==='female'&&!window.__devkit.state.loading);
 assert.equal(await mobile.locator('#cloakVariant').inputValue(),'glass');assert.equal(await mobile.evaluate(()=>window.__devkit.state.light),'day');
 assert(await mobile.locator('#cloakActivate').isVisible());assert(await mobile.locator('#cloakDeactivate').isVisible());
 await mobile.locator('#cloakActivate').click();await mobile.waitForFunction(()=>!window.__devkit.state.playing);assert.equal(await mobile.locator('#cloakState').textContent(),'ACTIV');
 await mobile.locator('#cloakDeactivate').click();await mobile.waitForFunction(()=>!window.__devkit.state.playing);assert.equal(await mobile.locator('#cloakState').textContent(),'OPRIT');
 const mobileImage=await mobile.locator('#canvas').evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>resolve(c.toDataURL()))));const mobileStats=stats(mobileImage);assert(mobileStats.black<.85&&mobileStats.white<.85,'Blank mobile canvas');await mobile.screenshot({path:'tests/webgl-mobile.png'});console.log('PASS mobile 390x844 DPR3',mobileStats);await mobile.close();
 assert.deepEqual(errors,[]);console.log('PASS WebGL2 browser, Freemode male/female, accessories, transitions, UHD and mobile without shader failures');
}finally{await browser.close();serve.close()}})().catch(e=>{console.error(e);process.exit(1)});
