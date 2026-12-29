const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const base=path.join(__dirname,'../fivemro_native_vfx_tester/html/'),cat=require(base+'catalog.json');
function element(){return {textContent:'',value:'0',children:[],style:{},dataset:{},classList:{toggle(){}},append(v){this.children.push(v)},replaceChildren(){this.children=[]},setAttribute(){},select(){},get options(){return this.children}}}
const el=Object.fromEntries([...fs.readFileSync(base+'index.html','utf8').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],element()]));
el.query.value='';el.scale.value='1';
const calls=[],ctx=vm.createContext({window:{addEventListener(){}},document:{getElementById:id=>el[id],documentElement:element(),addEventListener(){},createElement:element},GetParentResourceName:()=>'vfxlab',fetch:async(url,o)=>{if(o)calls.push([url,JSON.parse(o.body)]);return {json:async()=>o?{ok:true,opened:true}:cat}}});
vm.runInContext(fs.readFileSync(base+'app.js','utf8'),ctx);
setImmediate(async()=>{
 console.log(el.status.textContent);assert.equal(el.effects.children.length,22);
 for(const e of cat.effects){
  el.effects.children.find(b=>b.textContent===e.label).onclick();
  for(const name of ['play','playHide']){
   assert.equal(el[name].disabled,false);await el[name].onclick();
   assert.equal(calls.at(-1)[1].id,e.id);assert.equal(calls.at(-1)[1].bone,e.bone);
   assert.equal(calls.at(-1)[1].hide,name==='playHide');
  }
  await el.stop.onclick();assert(calls.at(-1)[0].endsWith('/stop'));
 }
 console.log('PASS NUI mocked: Play, Play & hide, Stop for 22 presets');
});
