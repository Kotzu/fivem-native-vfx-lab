'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const packaged=path.resolve(__dirname,'../fivemro_native_vfx_tester/ember');
const native=fs.existsSync(packaged)?packaged:path.resolve(__dirname,'../../native-tester/fivemro_native_vfx_tester/ember');
const core=require(native+'/trail-core.js'),m=core.math;
let cases=0;
for(const slope of [0,.16,.4])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/4)for(const toeOut of [-.25,0,.25])for(const side of ['L','R']){
 const heading=angle+toeOut,normal=m.unit([0,-slope,1]);
 const ankle=[side==='L'?-.14:.14,2,.07],toe=m.add(ankle,[Math.sin(heading)*.15,Math.cos(heading)*.15,-.02]);
 const hit=[toe[0],toe[1],0],fallback=[Math.sin(angle),Math.cos(angle),0];
 const got=core.contactFrame(ankle,toe,hit,normal,fallback);
 // Independent expression of the previous native raycast adapter.
 const f=m.unit([toe[0]-ankle[0],toe[1]-ankle[1],0]);
 const tangent=m.unit(m.sub(f,m.mul(normal,m.dot(f,normal))));
 const expected=m.sub(hit,m.mul(tangent,.09));
 assert(m.length(m.sub(got.pos,expected))<1e-12);
 assert(m.length(m.sub(got.forward,f))<1e-12);
 assert.equal(got.height,toe[2]-hit[2]);
 assert(Math.abs(m.dot(m.sub(got.pos,hit),normal))<1e-12,'offset stays on the contact plane');cases++;
}
const fallback=core.contactFrame([0,0,.1],[0,0,.1],[0,0,0],[0,0,1],[0,1,0]);
assert.deepEqual(fallback.pos,[0,-.09,0]);assert.deepEqual(fallback.forward,[0,1,0]);
console.log(`PASS ${cases} native contact cases: old native equation preserved, heading follows foot, slope tangent and degenerate-bone fallback`);
