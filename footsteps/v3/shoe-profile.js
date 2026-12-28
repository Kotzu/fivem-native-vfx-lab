/* Same profile resolver can be unit tested without a game client. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmberShoeProfiles=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function identify(model,collection,drawable,texture,local=true){
  const key=(Number(model)>>>0)+'|'+(local?String(collection):'@global')+'|'+Math.trunc(drawable);
  return {base:key+'|*',exact:key+'|'+Math.trunc(texture)};
 }
 function valid(id,profiles){return typeof id==='string'&&Object.prototype.hasOwnProperty.call(profiles,id);}
 function resolve(keys,local,shared,profiles){for(const [map,key] of [[local,keys.exact],[local,keys.base],[shared,keys.exact],[shared,keys.base]]){if(map&&Object.prototype.hasOwnProperty.call(map,key)&&valid(map[key],profiles))return {id:map[key],source:map===local?'local':'shared'};}return {id:'sport',source:'fallback'};}
 function clean(obj,profiles){const result=Object.create(null);if(!obj||typeof obj!=='object')return result;for(const [key,value] of Object.entries(obj)){if(key.length<200&&/^\d+\|[^|]*\|\d+\|(?:\d+|\*)$/.test(key)&&valid(value,profiles))result[key]=value;}return result;}
 return Object.freeze({identify,resolve,clean,valid});
});
