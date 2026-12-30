/* Metadata classification, not a reconstruction of a shoe's outsole geometry. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmberAutoShoe=api;})(globalThis,function(){
 'use strict';
 const normalize=value=>String(value||'').replace(/~[^~]*~/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[_-]/g,' ').replace(/\s+/g,' ').trim();
 const rules=[
  ['barefoot',/\b(barefoot|bare feet|no shoes|pieds nus|barfuss|descalz[oa]s?|descal[cç]o|descult|descul[tț])\b|босиком/],
  ['work',/\b(work|worker|steel toe|safety|construction|builder|utility|rubber|wellington|rain boots|gummistiefel|lucru|securite|seguridad)\b/],
  ['formal',/\b(oxfords?|loafers?|brogues?|derby|dress|formal|smart|wingtips?|business|cowboy|western|heels?|pumps?|stilettos?|elegant|talons?|tacones?|tacco)\b/],
  ['combat',/\b(combat|tactical|military|army|jungle|desert|service boots|police|biker|motorcycle|hiking|trekking|boots?|stiefel|bottes?|botas?|bocanci?|tactique|militaire)\b/],
  ['sport',/\b(sneakers?|trainers?|running|runners?|tennis|basketball|canvas|plimsolls?|slip ons?|skate|athletic|sports?|adidasi|baskets?|turnschuhe|deportiv[oa]s?)\b/]
 ];
 function classify(metadata){
  if(!metadata||metadata.valid!==true)return {id:'neutral',source:'unknown',label:'Încălțăminte fără metadate'};
  const label=String(metadata.label||''),text=normalize(label);
  for(const [id,pattern] of rules)if(pattern.test(text))return {id,source:'metadata',label};
  return {id:'neutral',source:'unclassified',label:label||'Încălțăminte fără denumire'};
 }
 function identity(model,collection,drawable,texture){return (Number(model)>>>0)+'|'+String(collection)+'|'+Math.trunc(drawable)+'|'+Math.trunc(texture);}
 return Object.freeze({classify,identity,normalize});
});
