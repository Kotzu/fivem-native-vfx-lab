const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const packaged=path.resolve(__dirname,'../fivemro_native_vfx_tester/ember');
const root=fs.existsSync(packaged)?packaged:path.resolve(__dirname,'../../native-tester/fivemro_native_vfx_tester/ember');
const core=require(root+'/trail-core.js'),styles=require(root+'/styles.js'),m=core.math;
assert.deepEqual(Object.keys(styles.TYPES),['ember','blood','mud','wet','poison','smoke','gold','kinetic']);
for(const kind of Object.keys(styles.TYPES))for(const profile of Object.keys(core.PROFILES))for(const side of ['L','R']){
 const trail=new core.Trail({profileEnabled:true,...styles.options(kind)});
 assert(trail.observe(side,{hit:true,pos:[0,0,0],normal:[0,-.12,.99277],forward:[0,1,.12],height:.03,moving:true,profile},0));
 for(const age of [0,.15,.5,1.3,2.4,6,9]){
  const p=trail.frame(age)[0];if(!p)continue;
  const layers=styles.frame(kind,p,core);
  assert(layers.ground.length<=2&&layers.airborne.length<=6);
  for(const g of layers.ground){
   assert(fs.existsSync(path.join(root,'assets',g.texture+'.png')),g.texture);
   assert(g.alpha>0&&g.alpha<=1);assert.deepEqual(g.uv,core.uv(side));assert(g.quad.flat().every(Number.isFinite));
   if(kind==='ember')assert.equal(layers.ground[0].alpha,p.scorch);
  }
  for(const e of layers.airborne){
   assert(fs.existsSync(path.join(root,'assets',e.texture+'.png')));assert(e.center.every(Number.isFinite));assert(e.alpha>0&&e.alpha<=1);
   assert(core.billboard(e,[3,3,3]).flat().every(Number.isFinite));
  }
  if(['blood','mud','wet'].includes(kind))assert.equal(layers.airborne.length,0);
  if(kind!=='ember')assert(!layers.airborne.some(e=>e.texture.startsWith('ember-')));
 }
 assert.equal(trail.frame(styles.TYPES[kind].life+.01).length,0);
}
console.log('PASS eight footstep types, six soles, both feet, fade, texture references, bounded particles and finite geometry');
