// Shared geometry coverage contract. No visibility changes are performed here.
export function attachedGraph(root,objects,weapon,api){
 const nodes=new Set([root]);if(weapon&&api.exists(weapon))nodes.add(weapon);
 const candidates=objects.filter(e=>e!==root&&api.exists(e));
 let changed=true;while(changed){changed=false;for(const e of candidates){if(nodes.has(e))continue;const parent=api.parent(e);if(nodes.has(parent)){nodes.add(e);changed=true;}}}
 return [...nodes].map(entity=>({entity,parent:entity===root?0:api.parent(entity),model:api.model(entity),appearance:api.appearance(entity)}));
}
export function validateFrame(graph,frame,now){
 if(!frame||frame.format!=='optical-cloak-1'||frame.exact!==true)return {ok:false,reason:'Exact geometry provider required'};
 if(!Number.isFinite(frame.time)||now-frame.time>100||frame.time>now+5)return {ok:false,reason:'Geometry frame is stale'};
 if(!Array.isArray(frame.entities))return {ok:false,reason:'Geometry coverage missing'};
 for(const n of graph){const found=frame.entities.find(e=>e.entity===n.entity);
  if(!found||found.model!==n.model||found.appearance!==n.appearance||found.parent!==n.parent)return {ok:false,reason:'Geometry does not match equipped entity '+n.entity};
 }
 if(frame.entities.length!==graph.length)return {ok:false,reason:'Unexpected entity in geometry frame'};
 return {ok:true};
}
