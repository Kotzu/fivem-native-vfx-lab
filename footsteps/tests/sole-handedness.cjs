'use strict';
const assert = require('node:assert/strict');
const cores = ['../trail-core', '../v2.1/trail-core', '../v2.2/trail-core', '../v3/trail-core'];
// Anatomical landmark from make-soles.py: the right sole's big toe is at (86,72).
// It must face the other foot, regardless of heading or slope.
function fromTexture(core, quad, side, u, v) {
  const uv = core.uv(side);
  const top = [], bottom = [];
  for (let i=0;i<4;i++) (uv[i][1] === 0 ? top : bottom).push({u:uv[i][0],p:quad[i]});
  const row = list => {
    list.sort((a,b)=>a.u-b.u);
    return list[0].p.map((x,i)=>x*(1-u)+list[1].p[i]*u);
  };
  const a=row(top),b=row(bottom);
  return a.map((x,i)=>x*(1-v)+b[i]*v);
}
for (const name of cores) {
  const core=require(name), m=core.math;
  for (const profile of Object.keys(core.PROFILES || {original:null})) {
    for (const slope of [0,.16]) for (let angle=0;angle<Math.PI*2;angle+=Math.PI/4) {
      const normal=m.unit([0,-slope,1]);
      const raw=[Math.sin(angle),Math.cos(angle),0];
      const forward=m.unit(m.sub(raw,m.mul(normal,m.dot(raw,normal))));
      const right=m.unit(m.cross(forward,normal));
      for (const side of ['L','R']) {
        const trail=new core.Trail({profileEnabled:!!core.PROFILES});
        const pos=m.mul(right,side==='L'?-.14:.14);
        assert(trail.observe(side,{hit:true,pos,normal,forward,height:.03,moving:true,profile},0));
        const print=trail.frame(0)[0];
        assert.equal(print.side,side,'keep the contact bone identity');
        const big=fromTexture(core,print.quad,side,86/256,72/512);
        const middle=fromTexture(core,print.quad,side,.5,72/512);
        assert(m.dot(m.sub(big,middle),right)*(side==='L'?1:-1)>0,'big toe faces inward');
        const toe=fromTexture(core,print.quad,side,.5,0);
        const heel=fromTexture(core,print.quad,side,.5,1);
        assert(m.dot(m.sub(toe,heel),forward)>0,'toe stays forward');
      }
    }
  }
}
console.log('PASS: left/right sole anatomy, contact identity, all profiles, eight headings and slopes.');
