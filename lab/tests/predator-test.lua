local root = assert(arg[1])..'/predator'
local function equal(a,b,m) assert(a==b,(m or '')..' expected '..tostring(b)..', got '..tostring(a)) end
local function sandbox(base)
    base = base or {}; setmetatable(base,{__index=_G})
    assert(loadfile(root..'/config.lua','t',base))(); assert(loadfile(root..'/shared.lua','t',base))(); return base
end
local e=sandbox()
equal(e.VFX_PREDATOR.quantize(35),51);equal(e.VFX_PREDATOR.quantize(2),0)
equal(e.VFX_PREDATOR.alpha(0,'adaptive',true),0);equal(e.VFX_PREDATOR.alpha(1,'adaptive',true),51)
equal(e.VFX_PREDATOR.alpha(5,'adaptive',true),102);equal(e.VFX_PREDATOR.alpha(0,'adaptive',false),51)
local d=e.VFX_PREDATOR.descendants(1,{[1]={2},[2]={3},[3]={1}},4);equal(#d,4)
print('PASS alpha steps, FX-failure visibility fallback and recursive/cyclic attachment graph')
local now,handlers,commands,threads,messages=0,{},{},{},{}
local players={ [7]={ped=70},[8]={ped=80},[9]={ped=90},[10]={ped=100} }
local entities={ [70]={hp=200,vehicle=0},[80]={hp=200,vehicle=0},[90]={hp=200,vehicle=0},[100]={hp=200,vehicle=0} }
local ace,cancelled={},false
local api={GetCurrentResourceName=function()return 'fivemro_native_vfx_tester'end,
GetGameTimer=function()return now end,GetPlayerName=function(id)return players[id] and 'test'end,
GetPlayerPed=function(id)return players[id] and players[id].ped or 0 end,
DoesEntityExist=function(id)return entities[id]~=nil end,GetEntityHealth=function(id)return entities[id].hp end,
GetVehiclePedIsIn=function(id)return entities[id].vehicle end,
NetworkGetNetworkIdFromEntity=function(id)return id+100 end,
GetResourceState=function()return 'missing'end,
IsPlayerAceAllowed=function(id,key)return ace[id..':'..key] or false end,
RegisterNetEvent=function(name,fn)handlers[name]=fn end,AddEventHandler=function(name,fn)handlers[name]=fn end,
RegisterCommand=function(name,fn)commands[name]=fn end,CreateThread=function(fn)threads[#threads+1]=coroutine.create(fn)end,
Wait=function(ms)coroutine.yield(ms)end,CancelEvent=function()cancelled=true end,
TriggerClientEvent=function(name,id,...)messages[#messages+1]={name=name,id=id,args={...}}end,
exports=setmetatable({},{__call=function(t,name,fn)t[name]=fn end})}
local s=sandbox(api);assert(loadfile(root..'/server.lua','t',s))()
local function event(id,name,...)s.source=id;assert(handlers['fivemro_native_vfx_tester:predator:'..name])(...)end
local function status(id)for i=#messages,1,-1 do local m=messages[i];if m.name:match(':status$') and m.id==id then return m.args[1]end end end
local function tick(time)now=time;local ok,why=coroutine.resume(threads[1]);assert(ok,why)end
event(7,'request',true,'adaptive');equal(status(7).allowed,false);equal(status(7).active,false)
commands.predatorgrant(7,{'7'});now=500;event(7,'request',true);equal(status(7).active,false)
commands.predatorgrant(0,{'7'});now=1000;event(7,'request',true,'adaptive');equal(status(7).active,true)
now=1001;event(7,'request',false);equal(status(7).active,false,'Off must bypass activation rate limit')
commands.predatorgrant(0,{'8'});now=2000;event(7,'request',true);event(8,'request',true)
cancelled=false;handlers.weaponDamageEvent(7,{hitGlobalId=180});equal(cancelled,true);equal(status(7).active,false);equal(status(7).cooldownMs,30000);equal(status(8).active,true,'Cancelled attack must not break target cloak')
tick(2100);tick(31999);equal(status(7).active,false);tick(32001);equal(status(7).active,true)
event(10,'sync');local snapshot
for _,m in ipairs(messages)do if m.name:match(':snapshot$') and m.id==10 then snapshot=m.args[1]end end
assert(snapshot and #snapshot==2,'Late join sync must include active players')
cancelled=false;handlers.weaponDamageEvent(9,{hitGlobalId=170});equal(cancelled,false);equal(status(7).active,false);equal(status(7).cooldownMs,5000)
now=32500;event(7,'break','water');equal(status(7).armed,false);tick(40000);equal(status(7).active,false)
entities[70].vehicle=1;now=41000;event(7,'request',true);equal(status(7).armed,false);entities[70].vehicle=0
entities[70].hp=0;now=42000;event(7,'request',true);equal(status(7).armed,false);entities[70].hp=200
now=43000;event(7,'request',true);equal(status(7).active,true);commands.predatorrevoke(0,{'7'});equal(status(7).allowed,false);equal(status(7).active,false)
ace['10:command.vfxlab']=true;now=44000;event(10,'request',true,'ghost');equal(status(10).allowed,true);equal(status(10).active,true)
event(10,'menu');equal(messages[#messages].name,'fivemro_vfxlab:open');equal(messages[#messages].args[1],'predator-native-v1')
local before=#messages;event(9,'menu');equal(#messages,before,'Unprivileged menu request must not open the Lab')
print('PASS server permissions, instant off, combat cancellation, damage/attack cooldowns, auto-recloak, vehicles/death, late join and revoke')
local function clientTest(failFx)
 local time=0;local events,cmds,nui,co={}, {}, {}, nil
 local ents={ [10]={model=1,alpha=255,speed=0,x=0},[11]={model=1,alpha=255,speed=2,x=3},[12]={model=2,alpha=255,speed=0,x=0},[20]={model=3,alpha=255,parent=10,x=0},[21]={model=4,alpha=102,parent=20,x=0},[22]={model=5,alpha=255,x=0},[30]={model=6,alpha=255,parent=11,x=3},[40]={model=7,alpha=255,x=0} }
 local mapping={ [7]=0,[8]=1 };local localPed,weapon=10,22
 local fx,fxid,focus={},1000,false
 local clientExports,serverCalls={},{}
 local c=sandbox({GetCurrentResourceName=function()return 'fivemro_native_vfx_tester'end,
 GetGameTimer=function()return time end,PlayerId=function()return 0 end,PlayerPedId=function()return localPed end,
 GetPlayerServerId=function(p)return p==0 and 7 or 8 end,GetPlayerFromServerId=function(id)return mapping[id] or -1 end,
 GetPlayerPed=function(p)return p==0 and localPed or p==1 and 11 or 0 end,
 DoesEntityExist=function(id)return ents[id]~=nil end,GetEntityModel=function(id)return ents[id].model end,
 GetEntityAlpha=function(id)return ents[id].alpha end,SetEntityAlpha=function(id,value)ents[id].alpha=value end,
 ResetEntityAlpha=function(id)ents[id].alpha=255 end,IsEntityAPed=function(id)return id<20 end,
 GetEntityCoords=function(id)return {x=ents[id].x,y=0,z=0}end,GetEntitySpeed=function(id)return ents[id].speed end,
 GetGamePool=function()return {20,21,30,40}end,GetEntityAttachedTo=function(id)return ents[id].parent or 0 end,
 GetCurrentPedWeaponEntityIndex=function(id)return id==localPed and weapon or 0 end,
 HasNamedPtfxAssetLoaded=function()return not failFx end,RequestNamedPtfxAsset=function()end,
 GetPedBoneIndex=function(_,id)return id end,UseParticleFxAssetNextCall=function()end,
 StartParticleFxLoopedOnEntityBone=function()fxid=fxid+1;fx[fxid]=true;return fxid end,
 DoesParticleFxLoopedExist=function(id)return fx[id]~=nil end,StopParticleFxLooped=function(id)fx[id]=nil end,
 SetParticleFxLoopedAlpha=function()end,SetNuiFocus=function(a)focus=a end,SendNUIMessage=function()end,
 exports=setmetatable({},{__call=function(_,name,fn)clientExports[name]=fn end}),
 TriggerServerEvent=function(name,...)serverCalls[#serverCalls+1]={name=name,args={...}}end,TriggerEvent=function()end,GetEntityHealth=function()return 200 end,
 IsEntityDead=function()return false end,IsPedInAnyVehicle=function()return false end,IsEntityInWater=function()return false end,
 IsDisabledControlPressed=function()return false end,IsPedShooting=function()return false end,IsPedInMeleeCombat=function()return false end,
 DisablePlayerFiring=function()end,DisableControlAction=function()end,
 RegisterCommand=function(name,fn)cmds[name]=fn end,RegisterKeyMapping=function()end,
 RegisterNUICallback=function(name,fn)nui[name]=fn end,RegisterNetEvent=function(name,fn)events[name]=fn end,
 AddEventHandler=function(name,fn)events[name]=fn end,CreateThread=function(fn)co=coroutine.create(fn)end,
 Wait=function(ms)coroutine.yield(ms)end})
 assert(loadfile(root..'/client.lua','t',c))()
 local function frame(t)time=t;local ok,err=coroutine.resume(co);assert(ok,err)end
 local function visual(id,on)events['fivemro_native_vfx_tester:predator:visual'](id,on,'adaptive')end
 frame(0);visual(7,true);visual(8,true);frame(2000)
 equal(ents[10].alpha,failFx and 51 or 0,'Player slot zero must receive effect')
 equal(ents[21].alpha,failFx and 51 or 0,'Grandchild prop must receive effect')
 equal(ents[11].alpha,51);equal(ents[40].alpha,255,'Unattached object must remain unchanged')
 if not failFx then
  visual(7,false);frame(2900);equal(ents[10].alpha,153)
  visual(7,true);frame(2900);equal(ents[10].alpha,153,'Reversing fade must not pop')
  frame(4700);equal(ents[10].alpha,0)
 end
 ents[20].parent=0;weapon=0;frame(5000);equal(ents[20].alpha,255);equal(ents[21].alpha,102,'Detached original opacity must be restored');equal(ents[22].alpha,255)
 mapping[8]=-1;frame(5500);equal(ents[11].alpha,255);equal(ents[30].alpha,255)
 localPed=12;frame(6000);equal(ents[10].alpha,255);equal(ents[12].alpha,failFx and 51 or 0,'Respawn must update tracked ped')
 mapping[8]=1;visual(8,true);frame(8000);equal(ents[11].alpha,51)
 clientExports.predatorStop();equal(ents[12].alpha,255);equal(ents[11].alpha,51,'Lab Stop must preserve other players cloak')
 equal(serverCalls[#serverCalls].args[1],false)
 assert(clientExports.predatorPlay('ghost'));equal(serverCalls[#serverCalls].args[1],true);equal(serverCalls[#serverCalls].args[2],'ghost')
 assert(not clientExports.predatorPlay('invalid'))
 cmds.predatormenu();equal(serverCalls[#serverCalls].name,'fivemro_native_vfx_tester:predator:menu');equal(focus,false,'Predator must not own a second NUI focus')
 events.onResourceStop('fivemro_native_vfx_tester');equal(focus,false);equal(ents[12].alpha,255);equal(ents[11].alpha,255);equal(next(fx),nil)
end
clientTest(false);clientTest(true)
print('PASS two-client rendering mocks: slot 0, descendants/weapon, detached alpha restore, fade reversal, stream-out, respawn, PTFX failure and resource-stop cleanup')
