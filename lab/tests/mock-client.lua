-- Run from package root with Lua 5.4. Simulates natives, not graphics.
local callbacks,net,commands,handlers,events,started,trailState={},{},{},{},{},{},{}
local clock,focus,experimental,worldActive=0,false,0,false
local lastSurface, lastVariant, lastCloakProfile, predatorActive
local vmt={}
local function v(x,y,z) return setmetatable({x=x,y=y,z=z},vmt) end
vmt.__sub=function(a,b)return v(a.x-b.x,a.y-b.y,a.z-b.z)end
vmt.__mul=function(a,b)return v(a.x*b,a.y*b,a.z*b)end
vmt.__len=function(a)return math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z)end
RegisterNUICallback=function(n,f)callbacks[n]=f end
RegisterNetEvent=function(n,f)net[n]=f end
RegisterCommand=function(n,f,restricted)commands[n]=f; if n=='vfxlab' then assert(restricted) end end
AddEventHandler=function(n,f)handlers[n]=f end
SendNUIMessage=function(m)events[#events+1]=m end
TriggerClientEvent=function(n,s)assert(n=='fivemro_vfxlab:open' and s==1)end
SetNuiFocus=function(f)focus=f end
GetResourceState=function()return 'started'end
exports=setmetatable({},{__index=function(_,r)return {emberPlay=function(_,variant,profile,surface)trailState[r]=true;lastSurface=surface;lastVariant=variant;return true end,emberStop=function()trailState[r]=false end,worldPlay=function(_,o)assert(o.ped==1 and #o.offset==3);worldActive=true;return true end,worldStop=function()worldActive=false end,predatorPlay=function(_,profile)lastCloakProfile=profile;predatorActive=true;return true end,predatorStop=function()predatorActive=false end}end})
GetConvarInt=function()return experimental end
GetGameTimer=function()return clock end
Wait=function(ms)clock=clock+math.max(50,ms)end
CreateThread=function(f)f()end
PlayerPedId=function()return 1 end
DoesEntityExist=function() return true end
IsEntityDead=function() return false end
RequestNamedPtfxAsset=function()end
HasNamedPtfxAssetLoaded=function()return true end
RemoveNamedPtfxAsset=function()end
GetModelDimensions=function()return v(-.25,-.25,-.9),v(.25,.25,.9)end
GetEntityModel=function()return 1 end
GetPedBoneIndex=function(_,id)return id>0 and 5 or -1 end
GetPedBoneCoords=function(_,id,x,y,z)return v(x,y,z)end
GetOffsetFromEntityInWorldCoords=function(_,x,y,z)return v(x,y,z)end
UseParticleFxAssetNextCall=function(d)assert(type(d)=='string')end
StartParticleFxNonLoopedAtCoord=function(r,...)started[#started+1]=r;return true end
StartParticleFxNonLoopedOnEntity=StartParticleFxNonLoopedAtCoord
StartParticleFxNonLoopedOnPedBone=function(r,ped,x,y,z,rx,ry,rz,id,scale)assert(id~=5 and id>0 and scale>=0.1);started[#started+1]=r;return true end
DrawLightWithRange=function()end
GetCurrentResourceName=function()return 'fivemro_native_vfx_tester'end
dofile('fivemro_native_vfx_tester/server.lua')
commands.vfxlab(1)
dofile('fivemro_native_vfx_tester/catalog.lua')
dofile('fivemro_native_vfx_tester/client.lua')
local function invoke(n,data)
 local out;callbacks[n](data,function(x)out=x end);assert(out);return out
end
assert(not invoke('play',{id='void-v6'}).ok)
source=3;net['fivemro_vfxlab:open']();assert(not focus)
source=65535;net['fivemro_vfxlab:open']();assert(focus)
assert(not invoke('play',{id='invalid'}).ok)
local total=0
for id,e in pairs(VFX_CATALOG)do
 local prev=#started
 local result=invoke('play',{id=id,bone=e.bone,scale=1,light=true})
 if e.engine=='world' then assert(result.ok and worldActive,id)
 elseif e.engine=='predator' then assert(result.ok and predatorActive and lastCloakProfile=='adaptive',id)
 else assert(result.ok and trailState[e.resource]==true,id);assert(lastSurface==(e.style or 'ember'));assert(lastVariant==(e.style and 'v3' or e.version))end
 total=total+1
end
assert(total==30)
assert(invoke('play',{id='predator-native-v1',cloakProfile='ghost'}).ok and lastCloakProfile=='ghost')
commands.vfxstop();assert(not predatorActive)
source=65535;net['fivemro_vfxlab:open']('predator-native-v1');assert(invoke('ready').selectedEffect=='predator-native-v1')
assert(#started==0)
assert(invoke('play',{id='void-v6',bone='body',hide=true}).ok)
assert(not focus and worldActive);commands.vfxstop();assert(not worldActive)
for _,on in pairs(trailState)do assert(on==false)end
handlers.onResourceStop('fivemro_native_vfx_tester')
print('PASS: 30 native catalog entries, Predator profiles/Stop/menu selection, world and trail routing, stop and focus cleanup')
