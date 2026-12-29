import {attachedGraph,validateFrame} from './geometry-contract.js';
function appearance(entity){
 const parts=[];
 if(IsEntityAPed(entity)){
  for(let id=0;id<12;id++)parts.push([id,GetPedDrawableVariation(entity,id),GetPedTextureVariation(entity,id),GetPedPaletteVariation(entity,id)]);
  for(let id=0;id<8;id++)parts.push(['prop',id,GetPedPropIndex(entity,id),GetPedPropTextureIndex(entity,id)]);
  // Head blends, overlays and morphs also affect exact geometry profiles.
  for(let id=0;id<20;id++)parts.push(['face',id,GetPedFaceFeature(entity,id)]);
 }
 return JSON.stringify(parts);
}
function snapshot(){
 const ped=PlayerPedId();return attachedGraph(ped,['CObject','CPed','CVehicle'].flatMap(name=>GetGamePool(name)),GetCurrentPedWeaponEntityIndex(ped,0),{
  exists:DoesEntityExist,parent:GetEntityAttachedTo,model:GetEntityModel,appearance
 });
}
exports('describeLocalGeometry',snapshot);
exports('validateExactGeometry',frame=>validateFrame(snapshot(),frame,GetGameTimer()));
// This inspector does not activate invisibility. An exact geometry provider and
// native NUI compositing adapter are required before visual activation is implemented.
RegisterCommand('cloakgeometry',()=>console.log('[Optical Cloak] '+JSON.stringify(snapshot())),false);
