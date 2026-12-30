const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const T=require('three'),core=require('../../footsteps/v3/trail-core.js'),m=core.math;
function texPoint(q,uv,u,v){
 const row=y=>{const a=[0,1,2,3].filter(i=>uv[i][1]===y).sort((a,b)=>uv[a][0]-uv[b][0]);return m.add(m.mul(q[a[0]],1-u),m.mul(q[a[1]],u));};
 return m.add(m.mul(row(0),1-v),m.mul(row(1),v));
}
const game=p=>[p.x,-p.z,0];
for(const sex of ['male','female']){
 const bytes=fs.readFileSync(path.join(__dirname,sex+'.glb')),g=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
 const objects=g.nodes.map(n=>{const o=new T.Object3D();o.name=n.name;if(n.matrix)o.applyMatrix4(new T.Matrix4().fromArray(n.matrix));return o;});
 g.nodes.forEach((n,i)=>(n.children||[]).forEach(j=>objects[i].add(objects[j])));
 const actor=new T.Group();for(const id of g.scenes[g.scene||0].nodes)actor.add(objects[id]);
 const rest=objects.map(o=>({q:o.quaternion.clone(),p:o.position.clone()})),find=n=>objects.find(o=>o.name.endsWith(';'+n));
 for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const phase of [0,.5,1.5,2.5,3.5,4.5,5.5]){
  objects.forEach((o,i)=>{o.quaternion.copy(rest[i].q);o.position.copy(rest[i].p)});actor.rotation.y=angle;actor.updateMatrixWorld(true);
  function rotate(o,a){const axis=new T.Vector3(1,0,0).applyQuaternion(actor.quaternion).applyQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()).invert());o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,a));o.updateMatrixWorld(true);}
  for(const side of ['L','R']){
   const k=(side==='L'?1:-1)*Math.sin(phase);rotate(find('SKEL_'+side+'_Thigh'),k*.42);rotate(find('SKEL_'+side+'_Calf'),Math.max(0,-k)*.46);rotate(find('SKEL_'+side+'_Foot'),Math.max(0,k)*.17);
  }
  const feet=Object.fromEntries(['L','R'].map(s=>[s,find('SKEL_'+s+'_Foot').getWorldPosition(new T.Vector3())]));
  const middle=m.mul(m.add(game(feet.L),game(feet.R)),.5);
  for(const side of ['L','R']){
   const pos=game(feet[side]),forward=game(new T.Vector3(0,0,1).applyQuaternion(actor.quaternion));
   const q=core.quad({pos,normal:[0,0,1],forward,profile:'barefoot'}),uv=core.uv(side);
   const big=texPoint(q,uv,86/256,75/512),center=texPoint(q,uv,.5,75/512);
   assert(m.dot(m.sub(big,center),m.sub(middle,pos))>0,`${sex}/${side}: big toe must face the real opposite foot`);
  }
 }
 console.log('PASS actual '+sex+' skeleton: bone sides and sole anatomy agree through gait and four headings');
}
