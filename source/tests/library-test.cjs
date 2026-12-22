'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),w=path.join(root,'web');
const releaseRoot=fs.existsSync(path.join(root,'public','v10'))?path.join(root,'public'):path.resolve(root,'..');
const mock=()=>({value:'',checked:false,hidden:false,textContent:'',classList:{toggle(){},add(){},remove(){}},style:{},setAttribute(){},append(){},replaceChildren(){}});
const elements=new Map();const get=id=>{if(!elements.has(id))elements.set(id,mock());return elements.get(id)};
const ctx=vm.createContext({window:{OWNER_VOID_PRESET:require(path.join(w,'void-preset.js')),VFXSmoothTextures:require(path.join(w,'custom-textures.js')),addEventListener(){}},document:{getElementById:get,createElement:mock},structuredClone,console,module:null,s:{},clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),syncNativeTimeline(){},setCamera(){},clearTimeout(){},setTimeout(){}});
vm.runInContext(fs.readFileSync(path.join(w,'creator.js'),'utf8'),ctx);
const api=ctx.window.VFXCreator;
const catalogue=JSON.parse(fs.readFileSync(path.join(w,'library/catalog.json')));
assert.equal(catalogue.items.length,15);
for(const e of catalogue.items){
 const dir=path.join(releaseRoot,e.release),data=fs.readFileSync(path.join(dir,e.ypt));assert.equal(data.length,e.bytes);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),e.sha256);assert.equal(data.slice(0,4).toString(),'RSC7');
 assert(fs.existsSync(path.join(dir,'index.html')));assert(fs.existsSync(path.join(w,'library',e.thumb)));
 if(e.project){const graph=JSON.parse(fs.readFileSync(path.join(w,'library',e.project)));const p=api.validate(graph);assert.equal(p.name,graph.name);assert.equal(p.format,'fivem-vfx-project-v3');assert(p.layers.some(x=>x.phase===1)&&p.layers.some(x=>x.phase===2));api.load(graph);assert.equal(api.snapshot().name,p.name);assert(fs.existsSync(path.join(dir,e.zip)));}
}
const reward=api.validate(require(path.join(w,'reward-preset.js')));api.load(reward);assert.equal(api.snapshot().playback,'reward');assert.equal(api.snapshot().blink.enabled,false);assert.equal(api.snapshot().sequenceDelay,.46);assert.equal(reward.layers.length,13);
const reward2=api.validate(require(path.join(w,'reward-celebration-preset.js')));api.load(reward2);assert.equal(api.snapshot().playback,'reward');assert.equal(api.snapshot().sequenceDelay,.54);assert.equal(reward2.layers.length,16);assert.equal(api.snapshot().nativeLight,true);
const reward3=api.validate(require(path.join(w,'reward-radiance-preset.js')));api.load(reward3);assert.equal(api.snapshot().playback,'reward');assert.equal(api.snapshot().sequenceDelay,.56);assert.equal(reward3.layers.length,13);assert(api.snapshot().layers.every(l=>l.sprite));const invalid=structuredClone(reward3);invalid.layers[0].sprite='bad';assert.throws(()=>api.validate(invalid),/Sprite neted invalid/);
const reward4=api.validate(require(path.join(w,'reward-flow-preset.js')));api.load(reward4);assert.equal(api.snapshot().playback,'reward');assert.equal(api.snapshot().sequenceDelay,.30);assert.equal(reward4.layers.length,10);assert(api.snapshot().layers.every(l=>l.sprite));
const reward5=api.validate(require(path.join(w,'reward-beacon-preset.js')));api.load(reward5);assert.equal(api.snapshot().layers.length,12);assert.equal(api.snapshot().layers.at(-1).peak,19.5);assert.equal(api.snapshot().layers.at(-1).z,9.75);assert.equal(api.snapshot().layers.at(-1).aspect,.031);
for(const kind of ['bandage','medkit']){const h=api.validate(require(path.join(w,'heal-'+kind+'-preset.js')));api.load(h);assert.equal(api.snapshot().playback,'heal');assert.equal(api.snapshot().healKind,kind);assert(api.snapshot().layers.some(l=>l.sprite==='medplus'));assert(!api.snapshot().blink.enabled);}
const hands=api.validate(require(path.join(w,'heal-bandage-hands-preset.js')));api.load(hands);assert.equal(api.snapshot().healKind,'bandagehands');assert.equal(api.snapshot().layers.length,6);
const nativeReward=require(path.join(w,'native-export.js'))(reward);
assert(nativeReward.lua.includes("StartParticleFxNonLoopedOnEntity"));
assert(nativeReward.lua.includes("source ~= 65535"));assert(!nativeReward.lua.includes("SetEntityCoords"));assert(!nativeReward.lua.includes("TriggerServerEvent"));
const lib=require(path.join(w,'library-store.js'));
const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
const store=lib.create(storage,api.validate),p=require(path.join(w,'void-preset.js'));
const a=store.save(p,'test 1');p.layers[0].count+=1;const b=store.save(p,'test 2');assert.notEqual(a.id,b.id);assert.equal(store.list().length,2);assert.notEqual(store.list()[0].project.layers[0].count,store.list()[1].project.layers[0].count);
const reload=lib.create(storage,api.validate);assert.equal(reload.list().length,2);const backup=reload.backup();assert.equal(reload.merge(backup),0,'same backup is idempotent');const modified=structuredClone(backup);modified.entries[0].project.layers[0].count+=1;assert.equal(reload.merge(modified),1,'same ID with different project gets a new ID');assert.equal(reload.list().length,3);assert.equal(new Set(reload.list().map(e=>e.id)).size,3);
const fail={getItem:()=>map.get(lib.KEY),setItem:()=>{throw Error('quota')}};const failing=lib.create(fail,api.validate);assert.throws(()=>failing.save(p,'x'),/quota/);assert.equal(failing.list().length,3);
const original=map.get(lib.KEY);assert.throws(()=>reload.merge({format:lib.FORMAT,entries:[{project:{name:'bad'}}]}));assert.equal(map.get(lib.KEY),original,'invalid import is atomic');
const corrupted=lib.create({getItem:()=>'{broken',setItem(){throw Error('should not write')}},api.validate);assert(corrupted.error());assert.throws(()=>corrupted.save(p,'x'),/invalide/);
console.log('PASS: 15 release YPT hashes, original viewers, all 13 graph copies validated/loaded, local snapshot persistence, idempotent backup, collision-safe merge, invalid/failed writes preserved.');
