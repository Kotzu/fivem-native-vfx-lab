local generation, active, opened = 0, nil, false
local trails = {'fivemro_ember_steps_preview', 'fivemro_ember_steps_v2_preview'}
local function status(message, kind)
    print(('[VFX Lab] %s'):format(message))
    SendNUIMessage({type='status', message=message, kind=kind or 'info'})
end
local function trail(resource, on)
    if GetResourceState(resource) ~= 'started' then return false end
    return pcall(function() exports[resource]:setEnabled(on) end)
end
local function stop(silent)
    generation = generation + 1
    active = nil
    pcall(function() exports[GetCurrentResourceName()]:worldStop() end)
    for _,resource in ipairs(trails) do trail(resource, false) end
    if not silent then status('Playback stopped.') end
end
local function hide()
    if opened then SetNuiFocus(false, false) end
    opened = false
    SendNUIMessage({type='close'})
end
RegisterNetEvent('fivemro_vfxlab:open', function()
    if source ~= 65535 then return end
    opened = true
    SetNuiFocus(true, true)
    SendNUIMessage({type='open'})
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
        if e.version~='v1' then
            local ok,accepted=pcall(function() return exports[e.resource]:setLabVariant(e.version,o.profile) end)
            if not ok or not accepted then status('Install Ember resource included in Lab 3.0 for version selection.','error'); active=nil; return end
        end
        if not trail(e.resource,true) then status('Missing or failed trail resource: '..e.resource,'error'); active=nil; return end
        status(e.label..' active. Hide the panel and walk. /vfxstop to stop.','ok'); return
    end
end
RegisterNUICallback('ready',function(_,cb) cb({ok=true,opened=opened}) end)
RegisterNUICallback('play',function(data,cb)
    if not opened or type(data)~='table' then cb({ok=false,error='Panel not open'}); return end
    local e=VFX_CATALOG[data.id]
    if not e then cb({ok=false,error='Unknown preset'}); return end
    local bone=VFX_BONES[data.bone] and data.bone or e.bone
    local o={bone=bone,scale=clamp(data.scale,0.1,4,1),x=clamp(data.x,-3,3,0),y=clamp(data.y,-3,3,0),z=clamp(data.z,-3,3,0),spread=clamp(data.spread,0,10,0),
        phase=(data.phase=='departure' or data.phase=='arrival') and data.phase or 'sequence',loop=data.loop==true,interval=clamp(data.interval,300,8000,1000),light=data.light~=false}
    o.profile=type(data.profile)=='string' and data.profile or 'auto'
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
