import * as THREE from 'three';
export function createEquipment(actor,anchor){
 const rig=new THREE.Group();rig.name='Cloak test equipment';actor.add(rig);
 const worn=new THREE.Group(),held=new THREE.Group();rig.add(worn,held);
 const material=new THREE.MeshStandardMaterial({color:0x454a32,roughness:.92}),black=new THREE.MeshStandardMaterial({color:0x242a2c,roughness:.7,metalness:.4}),wood=new THREE.MeshStandardMaterial({color:0x70442b,roughness:.58}),steel=new THREE.MeshStandardMaterial({color:0xb5c2c9,roughness:.24,metalness:.85});
 let carry='backpack',weapon='none',tactical=false;const bases=new Map();
 function box(g,w,h,d,x,y,z,mat=material,rotation=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d,2,2,2),mat);m.position.set(x,y,z);m.rotation.z=rotation;m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
 function cylinder(g,r1,r2,h,x,y,z,mat=black){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,14),mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;}
 function clear(g){while(g.children.length){const o=g.children.pop();o.parent=null;o.traverse(c=>c.geometry?.dispose());}}
 function rebuild(){
  clear(worn);clear(held);
  if(tactical){box(worn,.40,.48,.12,0,-.17,.13);for(const x of [-.13,0,.13])box(worn,.10,.15,.07,x,-.24,.22);box(worn,.42,.49,.09,0,-.16,-.13);}
  if(carry==='backpack'){
   box(worn,.37,.53,.23,0,-.19,-.25);box(worn,.31,.16,.08,0,-.26,-.40);box(worn,.38,.07,.25,0,.10,-.25);for(const x of [-.20,.20]){box(worn,.08,.23,.15,x,-.23,-.27);box(worn,.043,.55,.035,x*.77,-.13,.14);}box(worn,.11,.06,.035,0,.18,-.22,black);
  }else if(carry==='duffle'){
   box(worn,.61,.27,.25,0,-.29,-.29);for(const x of [-.18,.18]){box(worn,.035,.28,.27,x,-.29,-.29,black);box(worn,.035,.16,.025,x,-.10,-.29,black);}box(worn,.39,.025,.02,0,-.15,-.43,black);
  }
  if(weapon==='rifle'){
   box(held,.11,.12,.43,0,0,.03,black);box(held,.08,.10,.28,0,.015,.35,black);box(held,.095,.105,.25,0,-.02,-.26,black);box(held,.06,.19,.09,0,-.12,.06,black,-.17);box(held,.055,.12,.065,0,-.10,-.07,black,.23);const barrel=cylinder(held,.018,.018,.28,0,.035,.62);barrel.rotation.x=Math.PI/2;box(held,.04,.055,.20,0,.09,.04,black);
  }else if(weapon==='sword'){
   box(held,.052,.66,.012,0,.45,0,steel);box(held,.20,.025,.045,0,.105,0,steel);cylinder(held,.023,.023,.17,0,0,0,black);cylinder(held,.032,.024,.035,0,-.10,0,steel);
  }else if(weapon==='bat'){
   cylinder(held,.043,.029,.44,0,.45,0,wood);cylinder(held,.029,.015,.27,0,.095,0,wood);cylinder(held,.025,.018,.025,0,-.055,0,wood);
  }
 }
 function update(){
  actor.updateMatrixWorld(true);const inv=actor.matrixWorld.clone().invert();
  for(const [g,id] of [[worn,'24818'],[held,'57005']]){
   const a=anchor(id),p=a.p.clone().applyMatrix4(inv);g.position.copy(p);
   const relative=actor.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(a.q);
   if(a.key&&!bases.has(a.key))bases.set(a.key,relative.clone().invert());
   g.quaternion.copy(a.key?relative.multiply(bases.get(a.key)):new THREE.Quaternion());
   if(g===held){const rotation=weapon==='rifle'?new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2):new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.PI);g.quaternion.multiply(rotation);}
  }
 }
 rebuild();return {rig,update,set(c,w,t){carry=c;weapon=w;tactical=t;rebuild();},dispose(){clear(worn);clear(held);rig.removeFromParent();for(const m of [material,black,wood,steel])m.dispose();}};
}
