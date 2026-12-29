const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright'),{PNG}=require('pngjs');
const root=path.resolve('..'),native=root+'/vfx-lab-v3/build/fivemro_native_vfx_tester/';
const serve=http.createServer((req,res)=>{
 const u=decodeURIComponent(req.url.split('?')[0]);let file;
 if(u.startsWith('/devkit-cloak/'))file=root+'/optical-cloak/browser/'+(u.slice(14)||'index.html');
 else if(u==='/lab/catalog.json')file=native+'html/catalog.json';
 else if(u.startsWith('/lab/world/'))file=native+'world/'+u.slice(11);
 else if(u.startsWith('/footsteps/v3/'))file=root+'/vfx-lab-v3/build/fivemro_ember_steps_v2_preview/'+u.slice(14);
 else if(u.startsWith('/v12/'))file=root+'/vfx-lab-v3/bake/'+u.slice(5);
 if(!file||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
 res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
function stats(image){const png=PNG.sync.read(Buffer.from(image.split(',')[1],'base64'));let black=0,white=0,green=0;for(let i=0;i<png.data.length;i+=4){const [r,g,b]=png.data.slice(i,i+3);if(r<4&&g<4&&b<4)black++;if(r>251&&g>251&&b>251)white++;if(g>r*1.2&&g>b*1.1)green++;}return {black:black/(png.width*png.height),white:white/(png.width*png.height),green:green/(png.width*png.height)};}
(async()=>{serve.listen(0,'127.0.0.1');await new Promise(r=>serve.once('listening',r));const {default:lambda}=await import('../../.qa-browser/node_modules/@sparticuz/chromium/build/index.js');const binary=await lambda.executablePath();const browser=await chromium.launch({executablePath:binary,args:lambda.args,headless:true});try{
 const page=await browser.newPage({viewport:{width:1300,height:950}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/Shader|WebGL|GL_INVALID|Program/.test(m.text()))errors.push(m.text())});
 await page.route('https://raw.githubusercontent.com/**/freemode_male.glb',r=>r.fulfill({body:fs.readFileSync('.qa-assets/male.glb'),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
 await page.goto('http://127.0.0.1:'+serve.address().port+'/devkit-cloak/?effect=optical-cloak-v1');await page.waitForFunction(()=>window.__devkit?.state.item?.engine==='cloak');await page.locator('[data-ped="male"]').first().click();await page.waitForFunction(()=>window.__devkit?.state.ped&&!window.__devkit.state.loading);
 assert((await page.locator('#engine').textContent()).includes('WebGL'));
 for(const [bag,weapon,pose] of [['backpack','rifle','aim'],['duffle','sword','walk'],['backpack','bat','idle']]){
  await page.locator('#cloakBag').selectOption(bag);await page.locator('#cloakWeapon').selectOption(weapon);await page.getByRole('tab',{name:'Ped',exact:true}).click();await page.locator('#pose').selectOption(pose);await page.getByRole('tab',{name:'Effect',exact:true}).click();
  for(const mask of [false,true]){await page.locator('#cloakMask').setChecked(mask);await page.waitForTimeout(150);const image=await page.locator('#canvas').evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>resolve(c.toDataURL()))));const s=stats(image);console.log(bag,weapon,pose,mask,s);assert(s.black<.85&&s.white<.85,'Blank canvas');if(mask)assert(s.green>.001,'Mask overlay not visible');fs.writeFileSync('tests/webgl-'+bag+'-'+weapon+'-'+mask+'.png',Buffer.from(image.split(',')[1],'base64'));}
 }
 await page.locator('#cloakMask').uncheck();await page.locator('#cloakActivate').click();await page.waitForTimeout(500);await page.locator('#cloakDeactivate').click();await page.waitForTimeout(1500);assert.equal(await page.locator('#cloakMask').isChecked(),false);
 assert.deepEqual(errors,[]);await page.screenshot({path:'tests/webgl-full-page.png'});console.log('PASS full WebGL2 browser, skinned Freemode male, all accessories, aim/walk/idle, refraction + overlay + transitions without shader failures');
}finally{await browser.close();serve.close()}})().catch(e=>{console.error(e);process.exit(1)});
