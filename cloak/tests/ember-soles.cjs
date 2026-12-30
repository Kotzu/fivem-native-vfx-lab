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
    await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.55}));
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/freemode_(male|female)\.glb$/,r=>r.fulfill({body:fs.readFileSync(path.join(__dirname,r.request().url().includes('female')?'female.glb':'male.glb')),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
    for(const entry of ['devkit','devkit-cloak']){
      await page.goto(`http://127.0.0.1:${server.address().port}/${entry}/?effect=ember-steps-v3`);
      await page.locator('[data-ped="male"]').first().click();
      await page.waitForFunction(()=>window.__devkit?.state.ped&&!window.__devkit.state.loading);
      await page.evaluate(()=>{
        window.__contacts=[];
        const proto=FiveMFootTrail.Trail.prototype,original=proto.observe;
        proto.observe=function(side,sample,now){
          const result=original.call(this,side,sample,now);
          if(result){
            const m=FiveMFootTrail.math,bone=name=>[...__devkit.state.bones.values()].find(b=>b.name===name).o;
            const point=b=>{const p=b.getWorldPosition(b.position.clone());return [p.x,-p.z,p.y];};
            const a=point(bone('SKEL_'+side+'_Foot')),toe=point(bone('SKEL_'+side+'_Toe0'));
            const forward=m.unit([toe[0]-a[0],toe[1]-a[1],0]),expected=[toe[0]-forward[0]*.09,toe[1]-forward[1]*.09,0];
            const print=this.frame(now)[0];
            window.__contacts.push({...print,offset:m.length(m.sub(print.pos,expected)),headingDot:m.dot(print.forward,forward)});
          }
          return result;
        };
      });
      for(const sex of ['male','female']){
        if(sex==='female'){
          await page.getByRole('tab',{name:'Ped',exact:true}).click();
          await page.locator('[data-ped="female"]').last().click();
          await page.waitForFunction(()=>window.__devkit.state.sex==='female'&&!window.__devkit.state.loading);
          await page.getByRole('tab',{name:'Effect',exact:true}).click();
        }
        for(const profile of ['sport','combat','work','formal','barefoot']){
          await page.locator('#trailShoe').selectOption(profile);
          await page.locator('#clearTrail').click();await page.evaluate(()=>window.__contacts=[]);
          await page.locator('#walkDemo').click();
          await page.waitForFunction(()=>new Set(window.__contacts.map(p=>p.side)).size===2);
          await page.locator('#stopDemo').click();
          const results=await page.evaluate(()=>{
            const results=[],m=FiveMFootTrail.math;
            __devkit.scene.traverse(mesh=>{
              if(!mesh.isMesh||!mesh.visible||!mesh.material?.map?.image?.src?.includes('-heat'))return;
              const a=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;
              const points=Array.from({length:4},(_,i)=>[a.getX(i),-a.getZ(i),a.getY(i)]);
              const print=__contacts.find(p=>p.quad.every((v,i)=>m.length(m.sub(v,points[i]))<.01));
              if(!print)return;
              const row=(v,u)=>{
                const ids=[0,1,2,3].filter(i=>uv.getY(i)===v).sort((a,b)=>uv.getX(a)-uv.getX(b));
                return m.add(m.mul(points[ids[0]],1-u),m.mul(points[ids[1]],u));
              };
              const right=m.unit(m.cross(print.forward,print.normal));
              const medial=m.dot(m.sub(row(0,86/256),row(0,.5)),right)*(print.side==='L'?1:-1);
              results.push({side:print.side,profile:print.profile,medial,forward:m.dot(m.sub(row(0,.5),row(1,.5)),print.forward),flipY:mesh.material.map.flipY});
            });
            return results;
          });
          assert(results.length>=2,`${entry}/${sex}/${profile}: both rendered feet`);
          assert.deepEqual(new Set(results.map(r=>r.side)),new Set(['L','R']));
          const alignment=await page.evaluate(()=>__contacts.map(p=>({offset:p.offset,headingDot:p.headingDot})));
          assert(alignment.every(p=>p.offset<.001&&p.headingDot>.99999),`${entry}/${sex}/${profile}: contact follows actual toe and ankle bones`);
          for(const result of results){assert(result.medial>0);assert(result.forward>0);assert.equal(result.profile,profile);assert.equal(result.flipY,false);}
        }
      }
      console.log(`PASS ${entry}: actual rendered heat quads, both feet, M/F, five sole profiles`);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
