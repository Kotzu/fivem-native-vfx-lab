local generation, active, opened, selectedEffect = 0, nil, false, nil
local function status(message, kind)
    print(('[VFX Lab] %s'):format(message))
    SendNUIMessage({type='status', message=message, kind=kind or 'info'})
end
local function stop(silent)
    generation = generation + 1
    active = nil
    pcall(function() exports[GetCurrentResourceName()]:worldStop() end)
    pcall(function() exports[GetCurrentResourceName()]:emberStop() end)
    pcall(function() exports[GetCurrentResourceName()]:predatorStop() end)
    if not silent then status('Playback stopped.') end
end
local function hide()
    if opened then SetNuiFocus(false, false) end
    opened = false
    SendNUIMessage({type='close'})
end
RegisterNetEvent('fivemro_vfxlab:open', function(preset)
    if source ~= 65535 then return end
    opened = true
    selectedEffect=VFX_CATALOG[preset] and preset or nil
    SetNuiFocus(true, true)
    SendNUIMessage({type='open',selectedEffect=selectedEffect})
end)
RegisterCommand('vfxstop', function() stop(false) end, false)
local function clamp(v, min, max, fallback)
    local n = tonumber(v)
    if not n or n ~= n then return fallback end
    return math.max(min, math.min(max, n))
end
local function alive(ped)
    return ped ~= 0 and DoesEntityExist(ped) and not IsEntityDead(ped) and PlayerPedId() == ped
end
local function run(e,o,token)
    if token~=generation then return end
    if e.engine=='predator' then
        local ped=PlayerPedId()
        if not alive(ped) then status('Player ped unavailable.','error'); active=nil; return end
        local ok,accepted=pcall(function() return exports[GetCurrentResourceName()]:predatorPlay(o.cloakProfile) end)
        if not ok or not accepted then status('Predator renderer unavailable.','error');active=nil;return end
        status('Predator: activare solicitată. Starea apare în panoul Predator.','ok');return
    end
    if e.engine=='world' then
        local ped=PlayerPedId()
        if not alive(ped) then status('Player ped unavailable.','error'); active=nil; return end
        local bones=VFX_BONES[o.bone]
        local x,y,z=o.x,o.y,o.z
        if #bones==0 then
            local min,max=GetModelDimensions(GetEntityModel(ped))
            x=x+(min.x+max.x)*0.5; y=y+(min.y+max.y)*0.5; z=z+min.z
        end
        local ok,accepted=pcall(function() return exports[GetCurrentResourceName()]:worldPlay({
            effect=e.id,ped=ped,bones=bones,offset={x,y,z},scale=o.scale,phase=o.phase,spread=o.spread,loop=o.loop,interval=o.interval,light=o.light
        }) end)
        if not ok or not accepted then status('World renderer not ready: '..tostring(accepted),'error'); active=nil; return end
        status(e.label..': native world-space renderer active (no YPT).','ok'); return
    end
    if e.category=='trail' then
        local ok,accepted=pcall(function() return exports[GetCurrentResourceName()]:emberPlay(e.style and 'v3' or e.version,o.profile,e.style or 'ember') end)
        if not ok or not accepted then status('Embedded Ember renderer unavailable.','error'); active=nil; return end
        status(e.label..' active. Auto detects equipped footwear. /vfxstop to stop.','ok'); return
    end
end
RegisterNUICallback('ready',function(_,cb) cb({ok=true,opened=opened,selectedEffect=selectedEffect}) end)
RegisterNUICallback('play',function(data,cb)
    if not opened or type(data)~='table' then cb({ok=false,error='Panel not open'}); return end
    local e=VFX_CATALOG[data.id]
    if not e then cb({ok=false,error='Unknown preset'}); return end
    local bone=VFX_BONES[data.bone] and data.bone or e.bone
    local o={bone=bone,scale=clamp(data.scale,0.1,4,1),x=clamp(data.x,-3,3,0),y=clamp(data.y,-3,3,0),z=clamp(data.z,-3,3,0),spread=clamp(data.spread,0,10,0),
        phase=(data.phase=='departure' or data.phase=='arrival') and data.phase or 'sequence',loop=data.loop==true,interval=clamp(data.interval,300,8000,1000),light=data.light~=false}
    o.profile=type(data.profile)=='string' and data.profile or 'auto'
    o.cloakProfile=data.cloakProfile=='ghost' and 'ghost' or 'adaptive'
    stop(true); active=e.id
    local token=generation
    cb({ok=true})
    if data.hide==true then hide() end
    CreateThread(function()
        local ok,err=pcall(run,e,o,token)
        if not ok and token==generation then active=nil; status('Runtime error: '..tostring(err),'error') end
    end)
end)
RegisterNUICallback('stop',function(_,cb) stop(false); cb({ok=true}) end)
RegisterNUICallback('hide',function(_,cb) hide(); cb({ok=true}) end)
AddEventHandler('onResourceStop',function(resource)
    if resource~=GetCurrentResourceName() then return end
    stop(true); if opened then SetNuiFocus(false,false) end
end)
