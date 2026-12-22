'use strict';
// Export one representative deterministic RageKit frame per archived YPT, then render the
// effect-only thumbnail. No Rockstar/film imagery. Requires Node and Python Pillow.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),w=path.join(root,'web'),lib=path.join(w,'library'),catalog=require(path.join(lib,'catalog.json'));
const releaseRoot=fs.existsSync(path.join(root,'public','v10'))?path.join(root,'public'):path.resolve(root,'..');
const create=require(path.join(w,'ragekit-lab.js'));
(async()=>{const m=await create({wasmBinary:fs.readFileSync(path.join(w,'ragekit-lab.wasm'))});const temp=fs.mkdtempSync(path.join(os.tmpdir(),'fivem-library-'));
try{for(const e of catalog.items.filter(e=>!process.argv[2]||e.id===process.argv[2])){
 const dest=path.join(temp,e.id);fs.mkdirSync(dest,{recursive:true});
 const data=fs.readFileSync(path.join(releaseRoot,e.release,e.ypt)),p=m._malloc(data.length);m.HEAPU8.set(data,p);
 if(!m._rk_load(p,data.length))throw Error(e.id+': '+m.UTF8ToString(m._rk_error()));m._free(p);
 const names=JSON.parse(m.UTF8ToString(m._rk_names()));m.ccall('rk_select','number',['string'],[names.find(n=>n.endsWith('_departure'))??names[0]]);
 if(!m._rk_seek(e.sample,1))throw Error(e.id+': seek failed');
 let rows=JSON.parse(m.UTF8ToString(m._rk_frame()));
 if(['reward','heal'].includes(e.playback)&&e.project){const graph=JSON.parse(fs.readFileSync(path.join(lib,e.project)));const t=e.sample-(graph.sequenceDelay??.46);if(t>=0){m.ccall('rk_select','number',['string'],[names.find(n=>n.endsWith('_arrival'))]);if(!m._rk_seek(t,1))throw Error(e.id+': second pulse seek failed');rows.push(...JSON.parse(m.UTF8ToString(m._rk_frame())));}}
 if(e.id==='heal-bandage-hands-v2')rows=[-.318,.318].flatMap(x=>rows.map(r=>{let a=r.slice();a[0]+=x;a[1]-=.023;a[2]+=.861;return a}));
 fs.writeFileSync(path.join(dest,'frames.json'),JSON.stringify(rows));
 for(const tex of new Set(rows.map(r=>r[15]).filter(Boolean))){const len=m.ccall('rk_texture','number',['string'],[tex]);if(len)fs.writeFileSync(path.join(dest,tex+'.png'),m.HEAPU8.slice(m._rk_image(),m._rk_image()+len));}
 console.log(e.id+': '+rows.length+' particles');
 }
 execFileSync('python',[path.join(__dirname,'render-library-preview.py'),temp,path.join(lib,'thumbs')],{stdio:'inherit'});
}finally{fs.rmSync(temp,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exit(1)});
