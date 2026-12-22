'use strict';
const assert=require('node:assert/strict'),core=require('../trail-core.js'),M=core.math;
const T=new core.Trail(),sample=(x,y,h,move=true,g=.12)=>({hit:true,pos:[x,y,g*y],normal:M.unit([0,-g,1]),forward:[0,1,g],height:h,moving:move});
let now=0;
for(let i=0;i<32;i++){
 const side=i%2?'R':'L',x=i%2?.135:-.135,y=i*.45;
 assert.equal(T.observe(side,sample(x,y,.23),now),false);
 assert.equal(T.observe(side,sample(x,y,.03),now+.18),true);
 assert.equal(T.observe(side,sample(x,y,.03),now+.20),false);
 assert(T.frame(now+.20).length<=10);
 now+=.48;
}
const f=T.frame(now);
assert.equal(f.length,10);assert.equal(T.serial,32);assert(f[0].pos[1]>f.at(-1).pos[1]);assert(f[0].heat>f.at(-1).heat);
for(const p of f)for(const v of p.quad){assert(Math.abs(M.dot(M.sub(v,p.pos),p.normal)-core.CONFIG.offset)<1e-8);}
assert.deepEqual(core.uv('L')[0],[0,1]);assert.deepEqual(core.uv('R')[0],[1,1]);
assert.equal(T.frame(now+7.3).length,0);
T.clear();assert.equal(T.observe('L',{...sample(0,0,.03),normal:[1,0,0]},0),false);
assert.equal(T.observe('R',sample(0,0,.03,false),.3),false);
console.log('PASS: 32 alternating contacts, duplicates rejected, hard cap 10, fade order correct, slope quads projected, expiry clean.');
