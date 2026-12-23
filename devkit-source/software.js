import * as THREE from 'three';
// Software preview: rasterizes real skinned triangles, samples their existing textures,
// projects the same YPT sprites. It is intentionally not a RAGE-equivalent GPU renderer.
export function makeSoftwareRenderer(oldCanvas,getGroups){
 const canvas=oldCanvas.cloneNode(false);oldCanvas.replaceWith(canvas);
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas 2D context unavailable');
 let W=1,H=1,last=0,backdrop=null,backKey='';
 const shadowMap={enabled:true},colorCache=new WeakMap(),meshCache=new WeakMap(),tintCache=new WeakMap();
 const matView=new THREE.Matrix4(),v=new THREE.Vector3(),w=new THREE.Vector3(),p=new THREE.Vector3(),normal=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3(),light=new THREE.Vector3(-.4,.8,.45).normalize();
 function colorRGB(c){return c?[(Math.max(0,c.r)**(1/2.2))*255,(Math.max(0,c.g)**(1/2.2))*255,(Math.max(0,c.b)**(1/2.2))*255]:[190,190,190]}
 function imageData(tex){if(!tex?.image)return null;if(colorCache.has(tex))return colorCache.get(tex);let im=tex.image,res=null;try{const c=document.createElement('canvas');c.width=Math.min(512,im.width);c.height=Math.min(512,im.height);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);res={data:x.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};}catch{}colorCache.set(tex,res);return res;}
 function sample(mat,u,vv){let rgb=colorRGB(mat?.color);const t=mat?.map,d=imageData(t);if(d){let u1=((u*t.repeat.x+t.offset.x)%1+1)%1,v1=((vv*t.repeat.y+t.offset.y)%1+1)%1;let ix=Math.min(d.w-1,Math.floor(u1*d.w)),iy=Math.min(d.h-1,Math.floor((t.flipY?1-v1:v1)*d.h)),i=(iy*d.w+ix)*4;rgb=rgb.map((x,j)=>x*d.data[i+j]/255);if(d.data[i+3]<45&&(mat.alphaTest>0||mat.transparent))return null;}return rgb;}
 const rgb=(c,k=1)=>'rgb('+c.map(x=>Math.max(0,Math.min(255,Math.round(x*k)))).join(',')+')';
 function planeProjection(cam){const f=H/(2*Math.tan(THREE.MathUtils.degToRad(cam.fov/2)));return {f,view:cam.matrixWorldInverse};}
 function vertexCamera(obj,index,view){obj.getVertexPosition(index,v);v.applyMatrix4(obj.matrixWorld);w.copy(v).applyMatrix4(view);return [w.x,w.y,-w.z,v.x,v.y,v.z];}
 function project(a,f){return [W/2+a[0]*f/a[2],H/2-a[1]*f/a[2]]}
 function clip(poly){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ina=a[2]>.055,inb=b[2]>.055;if(ina)out.push(a);if(ina!==inb){const t=(.055-a[2])/(b[2]-a[2]);out.push(a.map((x,j)=>x+(b[j]-x)*t))}}return out;}
 function triJobs(group,{f,view},jobs,lighting=1){group.traverseVisible(obj=>{if(!obj.isMesh||!obj.geometry||!obj.material)return;const geom=obj.geometry,a=geom.attributes.position,uv=geom.attributes.uv,index=geom.index;if(!a)return;let verts=new Array(a.count);for(let i=0;i<a.count;i++)verts[i]=vertexCamera(obj,i,view);let count=index?index.count:a.count;const material=Array.isArray(obj.material)?obj.material:[obj.material];
 const ranges=geom.groups.length?geom.groups:[{start:0,count,materialIndex:0}];for(const g of ranges){const m=material[g.materialIndex]||material[0];for(let j=g.start;j<Math.min(count,g.start+g.count);j+=3){let i0=index?index.getX(j):j,i1=index?index.getX(j+1):j+1,i2=index?index.getX(j+2):j+2;const A=verts[i0],B=verts[i1],C=verts[i2];if(!A||!B||!C||Math.max(A[2],B[2],C[2])<.055)continue;const clipped=clip([A,B,C]);if(clipped.length<3)continue;const points=clipped.map(p=>project(p,f));if(points.every(x=>x[0]<0)||points.every(x=>x[0]>W)||points.every(x=>x[1]<0)||points.every(x=>x[1]>H))continue;
 const area=(points[1][0]-points[0][0])*(points[2][1]-points[0][1])-(points[1][1]-points[0][1])*(points[2][0]-points[0][0]);if(Math.abs(area)<.07)continue;if(area>0&&m.side!==THREE.DoubleSide)continue;
 e1.set(B[3]-A[3],B[4]-A[4],B[5]-A[5]);e2.set(C[3]-A[3],C[4]-A[4],C[5]-A[5]);normal.crossVectors(e1,e2).normalize();let lightFactor=m.isMeshBasicMaterial?1:lighting*(.60+.49*Math.max(0,normal.dot(light)));
 const col=sample(m,uv?(uv.getX(i0)+uv.getX(i1)+uv.getX(i2))/3:0,uv?(uv.getY(i0)+uv.getY(i1)+uv.getY(i2))/3:0);if(!col)continue;
 jobs.push({points,z:(A[2]+B[2]+C[2])/3,col:rgb(col,lightFactor),opacity:m.opacity??1});}}})}
 function polygon(job){ctx.beginPath();ctx.moveTo(...job.points[0]);for(let i=1;i<job.points.length;i++)ctx.lineTo(...job.points[i]);ctx.closePath();ctx.globalAlpha=job.opacity;ctx.fillStyle=job.col;ctx.fill();ctx.globalAlpha=1;}
 function lineGroup(group,{f,view}){group.traverseVisible(o=>{if(!o.isLineSegments||!o.geometry?.attributes.position)return;let a=o.geometry.attributes.position,mat=o.material,c=o.geometry.attributes.color;ctx.strokeStyle=c?rgb([c.getX(0)**(1/2.2)*255,c.getY(0)**(1/2.2)*255,c.getZ(0)**(1/2.2)*255]):rgb(colorRGB(mat.color));ctx.globalAlpha=(mat.opacity??1)*.86;ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<a.count;i+=2){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(view);w.fromBufferAttribute(a,i+1).applyMatrix4(o.matrixWorld).applyMatrix4(view);let A=[v.x,v.y,-v.z],B=[w.x,w.y,-w.z];if(A[2]<.055&&B[2]<.055)continue;if(A[2]<.055||B[2]<.055){let aa=A[2]<.055?A:B,bb=aa===A?B:A,t=(.055-aa[2])/(bb[2]-aa[2]);for(let j=0;j<3;j++)aa[j]+=(bb[j]-aa[j])*t;}const pa=project(A,f),pb=project(B,f);ctx.moveTo(...pa);ctx.lineTo(...pb);}ctx.stroke();ctx.globalAlpha=1;})}
 function toCam(position,view){v.copy(position).applyMatrix4(view);return [v.x,v.y,-v.z]}
 function tint(tex,c){let map=tintCache.get(tex);if(!map){map=new Map();tintCache.set(tex,map)}let vals=colorRGB(c).map(n=>Math.round(n/16)*16),key=vals.join(',');if(map.has(key))return map.get(key);let im=tex.image;if(!im)return null;let cw=Math.max(1,Math.round(im.width*Math.abs(tex.repeat.x))),ch=Math.max(1,Math.round(im.height*Math.abs(tex.repeat.y)));let offX=Math.min(tex.offset.x,tex.offset.x+tex.repeat.x)*im.width,offY=Math.min(tex.offset.y,tex.offset.y+tex.repeat.y)*im.height;let cv=document.createElement('canvas');cv.width=Math.min(256,cw);cv.height=Math.min(256,ch);let xx=cv.getContext('2d');xx.save();xx.translate(tex.repeat.x<0?cv.width:0,tex.repeat.y<0?cv.height:0);xx.scale(tex.repeat.x<0?-1:1,tex.repeat.y<0?-1:1);xx.drawImage(im,offX,offY,cw,ch,0,0,cv.width,cv.height);xx.restore();xx.globalCompositeOperation='multiply';xx.fillStyle=rgb(vals);xx.fillRect(0,0,cv.width,cv.height);xx.globalCompositeOperation='destination-in';xx.save();xx.translate(tex.repeat.x<0?cv.width:0,tex.repeat.y<0?cv.height:0);xx.scale(tex.repeat.x<0?-1:1,tex.repeat.y<0?-1:1);xx.drawImage(im,offX,offY,cw,ch,0,0,cv.width,cv.height);xx.restore();if(map.size>48)map.delete(map.keys().next().value);map.set(key,cv);return cv;}
 // Ground-aligned textured quads use the same UVs as the WebGL renderer.
 function groundDecals(group,{f,view}){
  if(!group?.visible)return;
  for(const o of group.children.filter(x=>x.visible).sort((a,b)=>a.renderOrder-b.renderOrder)){
   const m=o.material,im=m.map&&tint(m.map,m.color);if(!im||!m.opacity)continue;
   const uv=o.geometry.attributes.uv,vertices=Array.from({length:4},(_,i)=>vertexCamera(o,i,view));if(vertices.some(v=>v[2]<=.055))continue;
   const points=vertices.map(v=>project(v,f)),src=Array.from({length:4},(_,i)=>[uv.getX(i)*im.width,(m.map.flipY?1-uv.getY(i):uv.getY(i))*im.height]);
   for(const ids of [[0,1,2],[0,2,3]]){
    const [a,b,c]=ids.map(i=>src[i]),[A,B,C]=ids.map(i=>points[i]),u=b[0]-a[0],v=b[1]-a[1],x=c[0]-a[0],y=c[1]-a[1],det=u*y-v*x;if(Math.abs(det)<1e-8)continue;
    const ax=((B[0]-A[0])*y-(C[0]-A[0])*v)/det,ay=((B[1]-A[1])*y-(C[1]-A[1])*v)/det,bx=((C[0]-A[0])*u-(B[0]-A[0])*x)/det,by=((C[1]-A[1])*u-(B[1]-A[1])*x)/det;
    ctx.save();ctx.globalAlpha=m.opacity;ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...B);ctx.lineTo(...C);ctx.closePath();ctx.clip();ctx.setTransform(ax,ay,bx,by,A[0]-ax*a[0]-bx*a[1],A[1]-ay*a[0]-by*a[1]);ctx.drawImage(im,0,0);ctx.restore();
   }
  }
 }
 function sprJob(o,{f,view}){if(!o.visible||!o.material.map)return null;const cp=toCam(o.position,view);if(cp[2]<.055)return null;const pp=project(cp,f),ww=Math.min(W*4,Math.abs(o.scale.x)*f/cp[2]),hh=Math.min(H*4,Math.abs(o.scale.y)*f/cp[2]);if(pp[0]+ww/2<0||pp[0]-ww/2>W||pp[1]+hh/2<0||pp[1]-hh/2>H)return null;return {sprite:o,z:cp[2],pp,ww,hh};}
 function drawSprite(j){let o=j.sprite,m=o.material,im=tint(m.map,m.color);if(!im)return;ctx.save();ctx.translate(...j.pp);ctx.rotate(-m.rotation);ctx.globalAlpha=m.opacity;ctx.drawImage(im,-j.ww/2,-j.hh/2,j.ww,j.hh);ctx.restore();}
 function render(scene,camera){const now=performance.now();if(now-last<65)return false;last=now;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const {arena,actor,fxGroup,skelGroup,trailGroup,lightMode}=getGroups(),proj=planeProjection(camera),{f,view}=proj;const bg=colorRGB(scene.background);ctx.fillStyle=rgb(bg);ctx.fillRect(0,0,W,H);const lightK=lightMode==='night'?.52:lightMode==='day'?1.2:1.04;
 const cacheKey=[W,H,lightMode,...camera.matrixWorld.elements.map(x=>x.toFixed(4)),...arena.children.filter(x=>x.isLineSegments).map(x=>x.visible)].join('|');
 if(backdrop&&cacheKey===backKey)ctx.drawImage(backdrop,0,0);else{const aj=[];triJobs(arena,proj,aj,lightK);aj.sort((a,b)=>b.z-a.z);for(const j of aj)polygon(j);lineGroup(arena,proj);backdrop=document.createElement('canvas');backdrop.width=W;backdrop.height=H;backdrop.getContext('2d').drawImage(canvas,0,0);backKey=cacheKey;}
 groundDecals(trailGroup,proj);
 if(shadowMap.enabled&&actor.children[0]?.children.length){const cp=toCam(actor.position,view);if(cp[2]>.1){const pp=project(cp,f),rr=.5*f/cp[2];ctx.save();ctx.translate(...pp);ctx.scale(1,.32);const g=ctx.createRadialGradient(0,0,0,0,0,rr);g.addColorStop(0,'rgba(0,0,0,.50)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-rr,-rr,rr*2,rr*2);ctx.restore();}}
 const jobs=[];triJobs(actor,proj,jobs,lightK);for(const o of fxGroup.children){const j=sprJob(o,proj);if(j)jobs.push(j)}jobs.sort((a,b)=>b.z-a.z);for(const j of jobs){if(j.sprite)drawSprite(j);else polygon(j)}
 lineGroup(skelGroup,proj);for(const o of skelGroup.children){if(!o.isMesh||!o.visible)continue;const cp=toCam(o.position,view);if(cp[2]<=.055)continue;let pp=project(cp,f);ctx.fillStyle=rgb(colorRGB(o.material.color));ctx.globalAlpha=o.material.opacity??1;ctx.beginPath();ctx.arc(pp[0],pp[1],Math.max(1.8,.028*f/cp[2]*o.scale.x),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}return true;
 }
 return {isSoftware:true,domElement:canvas,shadowMap,toneMappingExposure:1,setSize(w,h){backdrop=null;backKey='';let scale=Math.min(1,900/w,570/h);W=Math.max(2,Math.round(w*scale));H=Math.max(2,Math.round(h*scale));canvas.width=W;canvas.height=H},render};
}

