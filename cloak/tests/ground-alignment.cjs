const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const T=require('three'),core=require('../../footsteps/v3/trail-core.js'),styles=require('../../footsteps/styles.js');
globalThis.FiveMBloodPeel=require('../../footsteps/blood-peel.js');
const game=p=>[p.x,-p.z,p.y];
(async()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../../footsteps/styles-preview.js'),'utf8');
 const {createTrailPreview}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 let contacts=0,maxOffset=0,maxAngle=0,renderedChecks=0,anatomyChecks=0;
 for(const sex of ['male','female']){
  const b=fs.readFileSync(path.join(__dirname,sex+'.glb')),g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  const objects=g.nodes.map(n=>{const o=new T.Object3D();o.name=n.name;if(n.matrix)o.applyMatrix4(new T.Matrix4().fromArray(n.matrix));return o;});
  g.nodes.forEach((n,i)=>(n.children||[]).forEach(j=>objects[i].add(objects[j])));
  const actor=new T.Group();for(const id of g.scenes[g.scene||0].nodes)actor.add(objects[id]);
  const rest=objects.map(o=>({q:o.quaternion.clone(),p:o.position.clone()})),find=n=>objects.find(o=>o.name.endsWith(';'+n));
  const foot=side=>find('SKEL_'+side+'_Foot').getWorldPosition(new T.Vector3()),toe=side=>find('SKEL_'+side+'_Toe0').getWorldPosition(new T.Vector3());
  function rotate(o,angle){const axis=new T.Vector3(1,0,0).applyQuaternion(actor.quaternion).applyQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()).invert());o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,angle));o.updateMatrixWorld(true);}
  for(const heading of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const running of [false,true]){
   const captured=[];
   class Observed extends core.Trail{
    observe(side,sample,now){const hit=super.observe(side,sample,now);if(hit){
     const a=game(foot(side)),tip=game(toe(side)),expectedForward=core.math.unit([tip[0]-a[0],tip[1]-a[1],0]);
     const expected=[tip[0]-expectedForward[0]*.09,tip[1]-expectedForward[1]*.09,0];
     const print=this.prints[0],offset=core.math.length(core.math.sub(print.pos,expected)),angle=Math.acos(Math.max(-1,Math.min(1,core.math.dot(print.forward,expectedForward))))*180/Math.PI;
     // Inspect every style/profile using the actual opposite foot as the medial reference.
     const other=game(foot(side==='L'?'R':'L')),towardOther=core.math.sub(other,a);
     for(const kind of ['ember','blood','mud','wet','poison','smoke','gold'])for(const profile of Object.keys(core.PROFILES)){
      const p={...this.frame(now)[0],profile},layer=styles.frame(kind,p,core,'v3').ground[0];
      const row=(v,u)=>{const ids=[0,1,2,3].filter(i=>layer.uv[i][1]===v).sort((a,b)=>layer.uv[a][0]-layer.uv[b][0]);return core.math.add(core.math.mul(layer.quad[ids[0]],1-u),core.math.mul(layer.quad[ids[1]],u));};
      assert(core.math.dot(core.math.sub(row(0,86/256),row(0,.5)),towardOther)>0,`${sex}/${kind}/${profile}/${side}: medial edge faces the real opposite foot`);
      assert(core.math.dot(core.math.sub(row(0,.5),row(1,.5)),expectedForward)>0,`${kind}/${side}: toe points along the real foot`);anatomyChecks++;
     }
     maxOffset=Math.max(maxOffset,offset);maxAngle=Math.max(maxAngle,angle);captured.push({...print,offset,angle});contacts++;
    }return hit;}
   }
   class Loader{async loadAsync(){return new T.Texture();}}
   const group=new T.Group(),preview=createTrailPreview({...T,TextureLoader:Loader},{...core,Trail:Observed},group,styles);
   preview.setVariant('blood');preview.setProfile('barefoot');await preview.load('blood');preview.toggle(true);
   for(let i=0;i<200;i++){
    const time=i/60,phase=time*(running?10:6),speed=running?4.7:1.75;
    objects.forEach((o,j)=>{o.quaternion.copy(rest[j].q);o.position.copy(rest[j].p)});actor.rotation.y=heading;actor.position.set(Math.sin(heading)*speed*time,0,Math.cos(heading)*speed*time);actor.updateMatrixWorld(true);
    for(const side of ['L','R']){const k=(side==='L'?1:-1)*Math.sin(phase);rotate(find('SKEL_'+side+'_Thigh'),k*(running?.65:.42));rotate(find('SKEL_'+side+'_Calf'),Math.max(0,-k)*(running?.72:.46));rotate(find('SKEL_'+side+'_Foot'),Math.max(0,k)*.17);}
    preview.sample({moving:true,phase,foot,toe,forward:new T.Vector3(0,0,1).applyQuaternion(actor.quaternion),now:time});
    preview.frame(time,{position:new T.Vector3(3,3,-4)});
    for(const mesh of group.children){
     if(!mesh.visible||mesh.userData.airborne||mesh.renderOrder>=150)continue;
     const a=mesh.geometry.attributes.position,points=Array.from({length:4},(_,j)=>[a.getX(j),-a.getZ(j),a.getY(j)]);
     assert(captured.some(p=>core.quad(p).every((v,j)=>core.math.length(core.math.sub(v,points[j]))<.00001)),'rendered ground quad matches captured foot contact');renderedChecks++;
    }
   }
   assert(captured.length>4);assert(new Set(captured.map(p=>p.side)).size===2);
  }
 }
 console.log(JSON.stringify({contacts,anatomyChecks,renderedChecks,maxOffsetCm:maxOffset*100,maxYawErrorDegrees:maxAngle}));
 assert(maxOffset<.001,'ground print center must match the native toe/ankle contact calculation');
 assert(maxAngle<.1,'ground print must follow the actual foot direction, not body heading');
})();
