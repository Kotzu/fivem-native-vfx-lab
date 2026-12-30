const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),{chromium}=require(path.join(root,'cloak/node_modules/playwright'));
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({acceptDownloads:true});const pending=page.waitForEvent('download');
  await page.goto('http://127.0.0.1:'+server.address().port+'/lab/download-v3.7.html');
  const download=await pending;assert.equal(download.suggestedFilename(),'fivemro-native-vfx-lab-v3.7.zip');
  const data=fs.readFileSync(await download.path()),meta=JSON.parse(fs.readFileSync(path.join(root,'lab/download-v3.7.json')));
  assert.equal(data.length,meta.size);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),meta.sha256);
  console.log('PASS browser download delivers the exact validated FiveM ZIP');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
