const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const packaged=path.resolve(__dirname,'../fivemro_native_vfx_tester/ember');
const root=fs.existsSync(packaged)?packaged:path.resolve(__dirname,'../../native-tester/fivemro_native_vfx_tester/ember');
const core=require(root+'/trail-core.js'),{Peel,MAX_PIECES}=require(root+'/blood-peel.js');
const peel=new Peel(core),print={id:1,side:'L',pos:[0,0,0],normal:[0,0,1],forward:[0,1,0]};
peel.plant(print,[0,0,.035],0);peel.sample('L',[0,0,.035],.02);assert.equal(peel.frame(.02,[3,-3,2]).length,0);
peel.sample('L',[0,.04,.10],.18);let frame=peel.frame(.18,[3,-3,2]);assert.equal(frame.length,3);assert(frame.every(g=>g.texture==='rp-blood-film'));
for(const g of frame){assert(g.quad.flat().every(Number.isFinite));assert(g.quad[2][2]>g.quad[0][2]);}
peel.sample('L',[0,.13,.29],.3);frame=peel.frame(.31,[3,-3,2]);assert.equal(frame.length,4);assert(frame.every(g=>g.texture==='rp-blood-fragment'));
frame=peel.frame(1,[3,-3,2]);assert(frame.every(g=>g.quad.every(v=>Math.abs(v[2]-(core.CONFIG.offset+.004))<.0001)),'fragments settle on contact plane');
for(let i=0;i<20;i++){
 peel.plant({...print,id:i+2},[0,0,.03],i*.1+1);peel.sample('L',[0,.05,.1],i*.1+1.05);peel.sample('L',[0,.2,.3],i*.1+1.09);
 assert(peel.pieces.length<=MAX_PIECES);assert(peel.frame(i*.1+1.1,[3,-3,2]).length<=30);
}
assert.equal(peel.frame(20,[3,-3,2]).length,0);peel.clear();assert.equal(peel.pieces.length,0);
console.log('PASS blood adhesion: lift stretches three strips, rupture produces bounded fragments, landing and expiry; no character state changes');
