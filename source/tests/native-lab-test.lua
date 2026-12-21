-- Lua runtime simulation with mocked Cfx APIs; not a GTA runtime test.
local path=arg[1]
local callbacks,events,threads,notices={}, {}, {}, {}
local time=0
local pedExists,camExists=false,false
local selectedAsset,starts,loopExists,command= nil,{}, {},nil
local modelLoaded,assetLoaded,configEnabled=true,true,1
local fakeNPC=101
local focus=false
function RegisterCommand(n,f,restricted) command={n=n,f=f,restricted=restricted} end
function RegisterNetEvent(n,f) events[n]=f end
function RegisterNUICallback(n,f) callbacks[n]=f end
function AddEventHandler(n,f) events[n]=f end
function GetConvarInt() return configEnabled end
function TriggerClientEvent(n,s,data) notices[#notices+1]={n=n,s=s,data=data} end
function CreateThread(f) threads[#threads+1]={co=coroutine.create(f),next=time} end
function Wait(n) coroutine.yield(math.max(1,n)) end
function GetGameTimer() return time end
function advance(delta)
 local finish=time+delta
 while time<=finish do
  for _,t in ipairs(threads) do if t.next<=time and coroutine.status(t.co)~='dead' then
   local ok,d=coroutine.resume(t.co); if not ok then error(d) end;t.next=time+(d or 1)
  end end
  time=time+1
 end
end
function SendNUIMessage(v) notices[#notices+1]=v end
function vector3(x,y,z) return {x=x,y=y,z=z} end
function PlayerPedId() return 1 end
function IsPedInAnyVehicle() return false end
function IsEntityDead() return false end
function GetOffsetFromEntityInWorldCoords(_,x,y,z) return vector3(x,y,z) end
function GetGroundZFor_3dCoord() return true,0 end
function joaat(v) return v end
function IsModelInCdimage() return true end
function IsModelAPed() return true end
function RequestModel() end
function HasModelLoaded() return modelLoaded end
function SetModelAsNoLongerNeeded() end
function CreatePed(_,model,x,y,z,hd,networked) assert(not networked); assert(model=='mp_m_freemode_01' or model=='mp_f_freemode_01');pedExists=true; return fakeNPC end
function DoesEntityExist(id) return id==1 or (id==fakeNPC and pedExists) end
function GetEntityHeading() return 0 end
function GetEntityCoords() return vector3(0,3.8,.03) end
function DeleteEntity(id) assert(id==fakeNPC); pedExists=false end
function SetEntityCoordsNoOffset(id,...) assert(id==fakeNPC, 'player moved!') end
function SetEntityVisible(id,...) assert(id==fakeNPC) end
for _,n in ipairs({'SetPedDefaultComponentVariation','SetEntityAsMissionEntity','SetEntityInvincible','SetBlockingOfNonTemporaryEvents','FreezeEntityPosition','SetEntityCollision','SetPedCanRagdoll'}) do _G[n]=function(id,...) assert(id==fakeNPC) end end
function CreateCam() camExists=true;return 5 end
function DoesCamExist() return camExists end
function DestroyCam() camExists=false end
function SetCamFov() end
function SetCamCoord() end
function PointCamAtCoord() end
function RenderScriptCams() end
function SetNuiFocus(v) focus=v end
function SetNuiFocusKeepInput() end
function GetGameBuildNumber() return 3258 end
function HasNamedPtfxAssetLoaded() return assetLoaded end
function RequestNamedPtfxAsset() end
function RemoveNamedPtfxAsset() end
function UseParticleFxAssetNextCall(dict) selectedAsset=dict end
function SetParticleFxNonLoopedColour() end
function SetParticleFxNonLoopedAlpha() end
function StartParticleFxNonLoopedAtCoord(name,...)
 starts[#starts+1]={dict=selectedAsset,name=name,mode='burst'};return true
end
function StartParticleFxNonLoopedOnEntity(name,id,...) assert(id==fakeNPC);return StartParticleFxNonLoopedAtCoord(name) end
function StartParticleFxLoopedAtCoord(name,...)
 starts[#starts+1]={dict=selectedAsset,name=name,mode='loop'};local handle=#starts;loopExists[handle]=true;return handle
end
function StartParticleFxLoopedOnEntity(name,id,...) assert(id==fakeNPC);return StartParticleFxLoopedAtCoord(name) end
function DoesParticleFxLoopedExist(h) return loopExists[h]==true end
function StopParticleFxLooped(h) loopExists[h]=false end
function SetParticleFxLoopedColour() end
function SetParticleFxLoopedAlpha() end
function GetCurrentResourceName() return 'fivem_vfx_native_lab' end
dofile(path..'/config.lua')
dofile(path..'/server.lua')
assert(command.n=='vfxlab' and command.restricted)
configEnabled=0;command.f(2);assert(notices[#notices].n=='chat:addMessage')
configEnabled=1;command.f(2);assert(notices[#notices].n=='fivem_vfxlab:open')
dofile(path..'/client.lua')
source=65535;events['fivem_vfxlab:open']();advance(2);assert(pedExists and camExists and focus)
local ready=false;for _,v in ipairs(notices) do if v.type=='open' and v.ped=='mp_m_freemode_01' and v.native==true then ready=true end end;assert(ready)
local cfg={blink=true,blinkAt=180,layers={
{dict='scr_rcbarry1',effect='scr_alien_teleport',side='both',mode='burst'},
{dict='scr_as_trans',effect='scr_as_trans_smoke',side='both',mode='loop',duration=300}}}
local out=VFXLabConfig.validate(cfg);assert(out.blink and #out.layers==2)
assert(not VFXLabConfig.validate({layers={{dict='../bad',effect='a'}}}))
assert(not VFXLabConfig.validate({layers={{dict='a',effect='b',enabled=false}}}))
local capped=VFXLabConfig.validate({layers={{dict='a',effect='a',alpha=100,scale=0,delay=999999}}});assert(capped.layers[1].alpha==1 and capped.layers[1].scale==.05 and capped.layers[1].delay==4000)
local ack
callbacks.play(cfg,function(r) ack=r end);assert(ack.ok);advance(700);assert(#starts==4);for _,v in pairs(loopExists) do assert(not v) end
callbacks.play(cfg,function(r) assert(r.ok) end);advance(50);callbacks.stop({},function(r) assert(r.ok) end);local old=#starts;advance(700);assert(#starts==old);for _,v in pairs(loopExists) do assert(not v) end
callbacks.close({},function(r) assert(r.ok) end);assert(not pedExists and not camExists and not focus)
callbacks.play(cfg,function(r) assert(not r.ok) end)
print('PASS: mocked Lua native lab: ACE + enable gate, opt-in local ped/camera, dual-phase playback, stop/cancel, cleanup, invalid input clamps. GTA runtime NOT tested.')
