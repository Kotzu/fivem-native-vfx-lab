local commands, handlers, time, pedVisible, pedExists = {}, {}, 0, true, false
local started, hides, shows, moved = {}, {}, {}, {}
local enabled = 0
function RegisterCommand(name,fn) commands[name]=fn end
function AddEventHandler(name,fn) handlers[name]=fn end
function GetConvarInt() return enabled end
function joaat() return 1 end
function RequestModel() end
function HasModelLoaded() return true end
function SetModelAsNoLongerNeeded() end
function GetGameTimer() return time end
function Wait(ms) time=time+math.max(1,ms) end
function PlayerPedId() return 99 end
function vector3(x,y,z) return {x=x,y=y,z=z} end
function GetOffsetFromEntityInWorldCoords(_,x,y,z) return vector3(x,y,z) end
function GetGroundZFor_3dCoord() return true,0 end
function CreatePed() pedExists=true; return 42 end
function DoesEntityExist(id) return id==42 and pedExists end
function DeleteEntity() pedExists=false end
function GetEntityHeading() return 0 end
function GetEntityCoords() return vector3(0,0,.03) end
for _,fn in ipairs({'SetPedDefaultComponentVariation','SetEntityAsMissionEntity','SetEntityInvincible','SetBlockingOfNonTemporaryEvents','SetEntityCollision','FreezeEntityPosition','RequestNamedPtfxAsset','RemoveNamedPtfxAsset','UseParticleFxAssetNextCall'}) do _G[fn]=function() end end
function HasNamedPtfxAssetLoaded() return true end
function StartParticleFxNonLoopedAtCoord(dict,x,y,z,rx,ry,rz,scale) started[#started+1]={rule=dict,time=time,x=x,y=y,z=z,scale=scale};return true end
function SetEntityVisible(_,v) pedVisible=v;if v then shows[#shows+1]=time else hides[#hides+1]=time end end
function SetEntityCoordsNoOffset(_,x,y,z) moved[#moved+1]={t=time,x=x,y=y,z=z} end
function GetCurrentResourceName() return 'preview' end
dofile(arg[1])
commands.vfxpreview();assert(#started==0 and not pedExists,'dev opt-in gating')
enabled=1;commands.vfxpreview();assert(#started==2,'two native calls');assert(started[1].rule=='fivemro_owner_void_v3_departure' and started[2].rule=='fivemro_owner_void_v3_arrival','distinct native effect names');assert(started[2].time-started[1].time==290,'exact requested arrival delay');assert(started[2].x-started[1].x==3.5,'same distance');assert(started[1].z==0 and started[2].z==0,'ground origin');assert(hides[1]-started[1].time==245 and shows[1]-started[1].time==335,'same blackout window');assert(pedVisible and not pedExists,'cleaned up');assert(#moved==1)
print('PASS: exported native resource mocked two-phase blink, 290ms arrival, 3.5m travel, opt-in and cleanup.')
