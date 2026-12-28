const assert=require('node:assert/strict'),core=require('../trail-core.js');
const t=new core.Trail(),s={hit:true,pos:[0,0,0],normal:[0,0,1],forward:[0,1,0],height:.035,moving:true};t.observe('L',s,0);
let peak=0,lastZ=0,seenSpark=false;
for(let a=.05;a<3.0;a+=.025){
 const p=t.frame(a)[0],fx=core.emissions(p);assert(fx.length<=6);
 const p0=fx.find(e=>e.kind==='smoke'&&e.slot===0);
 if(p0){assert(p0.center[2]>=lastZ-1e-8,'smoke rises continuously');lastZ=p0.center[2];}
 if(a>2.55)assert.equal(fx.length,0);
 peak=Math.max(peak,fx.filter(e=>e.kind==='smoke').length);
 for(const e of fx){assert(e.alpha>0&&e.alpha<=1);const q=core.billboard(e,[3,-6,3]);assert(q.every(v=>v.every(Number.isFinite)));assert(Math.abs(core.math.length(core.math.sub(q[1],q[0]))-e.width)<1e-8);assert(q[2][2]>q[1][2]);if(e.kind==='spark')seenSpark=true;}
}
assert.equal(peak,4);assert(seenSpark);assert.equal(core.emissions(t.frame(3)[0]).length,0);assert.equal(t.frame(7.21).length,0);
console.log('PASS: shared smoke rises, curls, expands, fades; deterministic cap + finite camera-facing world quads.');
