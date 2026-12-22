local commands,handlers,events,started={}, {}, {}, {}
local time,enabled,asset,dead,ped,removed=0,0,false,false,99,0
function RegisterNetEvent(name,fn) events[name]=fn end
function RegisterCommand(name,fn) commands[name]=fn end
function AddEventHandler(name,fn) handlers[name]=fn end
function GetConvarInt() return enabled end
function CreateThread(fn) fn() end
function PlayerPedId() return ped end
function DoesEntityExist(id) return id==ped end
function IsEntityDead() return dead end
function RequestNamedPtfxAsset() asset=true end
function HasNamedPtfxAssetLoaded() return asset end
function RemoveNamedPtfxAsset() asset=false;removed=removed+1 end
function UseParticleFxAssetNextCall() assert(asset) end
function GetGameTimer() return time end
function Wait(ms) time=time+math.max(1,ms) end
function GetCurrentResourceName() return 'reward' end
function StartParticleFxNonLoopedOnEntity(rule,target,x,y,z,rx,ry,rz,scale)
  started[#started+1]={rule=rule,t=time,target=target,z=z,scale=scale};return true
end
dofile(arg[1])
local event=events['fivemro:rewardVfx:play']
commands.rewardvfx();assert(#started==0,'test disabled')
source=1;event();assert(#started==0,'client event ignored')
source=65535;event();assert(#started==2,'server plays both stages')
assert(started[2].t-started[1].t==460,'timing')
assert(started[1].target==99 and started[2].target==99,'same ped')
assert(started[1].z==-0.9 and started[2].z==-0.9,'same foot-relative offset')
assert(not asset and removed==1)
dead=true;event();assert(#started==2,'dead ped ignored')
dead=false;enabled=1;commands.rewardvfx();assert(#started==4,'development trigger')
handlers.onResourceStop('reward');assert(not asset)
print('PASS: mocked reward event, server-only gate, same ped, 460 ms phase delay, cleanup, dev opt-in, dead ped no-op.')
