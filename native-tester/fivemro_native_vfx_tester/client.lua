local generation, active, opened = 0, nil, false
local requested = {}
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
    if not silent then status('Stopped new emissions; existing particles expire naturally.') end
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
local function palmOffset(ped, id)
    local finger = id == 0x49D9 and 0x67F4 or 0xE5F4
    if GetPedBoneIndex(ped, finger) < 0 then return 0.0,0.0,0.0 end
    local o = GetPedBoneCoords(ped,id,0.0,0.0,0.0)
    local d = GetPedBoneCoords(ped,finger,0.0,0.0,0.0)-o
    if #d > 0.22 then return 0.0,0.0,0.0 end
    d = d * 0.65
    local function proj(v)
        local dd = v.x*v.x+v.y*v.y+v.z*v.z
        if dd < 0.01 then return 0.0 end
        return clamp((d.x*v.x+d.y*v.y+d.z*v.z)/dd,-0.15,0.15,0.0)
    end
    return proj(GetPedBoneCoords(ped,id,1.0,0.0,0.0)-o),
        proj(GetPedBoneCoords(ped,id,0.0,1.0,0.0)-o),
        proj(GetPedBoneCoords(ped,id,0.0,0.0,1.0)-o)
end
local function burst(e, rule, ped, o, phase)
    local bones = VFX_BONES[o.bone]
    local success, count = 0, 0
    local points = {}
    local function record(result, point)
        count = count + 1
        if result and result ~= 0 then success = success + 1 end
        points[#points+1] = point
    end
    if #bones > 0 then
        for _,id in ipairs(bones) do
            if GetPedBoneIndex(ped,id) >= 0 then
                local x,y,z = o.x,o.y,o.z
                if e.id=='heal-bandage-hands-v2' and (id==0x49D9 or id==0xDEAD) then
                    local a,b,c = palmOffset(ped,id); x=x+a; y=y+b; z=z+c
                end
                status("BEFORE native bone PTFX: "..rule.." bone "..id)
                UseParticleFxAssetNextCall(e.dict)
                -- Ped bone native takes the SKEL bone ID, not the array index.
                local result = StartParticleFxNonLoopedOnPedBone(rule,ped,x,y,z,0.0,0.0,0.0,id,o.scale,false,false,false)
                record(result, GetPedBoneCoords(ped,id,x,y,z))
            end
        end
    else
        local min,max = GetModelDimensions(GetEntityModel(ped))
        local x,y,z = (min.x+max.x)*0.5+o.x,(min.y+max.y)*0.5+o.y,min.z+o.z
        status("BEFORE native PTFX: "..rule)
        if e.category=='blink' then
            local dest = GetOffsetFromEntityInWorldCoords(ped,x,y+(phase==2 and o.spread or 0),z)
            UseParticleFxAssetNextCall(e.dict)
            record(StartParticleFxNonLoopedAtCoord(rule,dest.x,dest.y,dest.z,0.0,0.0,0.0,o.scale,false,false,false),dest)
        else
            UseParticleFxAssetNextCall(e.dict)
            record(StartParticleFxNonLoopedOnEntity(rule,ped,x,y,z,0.0,0.0,0.0,o.scale,false,false,false),GetOffsetFromEntityInWorldCoords(ped,x,y,z))
        end
    end
    status(('%s | %s | native accepted %d/%d'):format(e.label,rule,success,count), success>0 and 'ok' or 'error')
    return success>0,points
end
local function light(e, o, ped, point, t)
    if not o.light then return end
    local fade=math.max(0,1-t/700); if fade<=0 then return end
    local r,g,b,range=55,225,110,3.8
    if e.category=='reward' then r,g,b,range=235,244,154,3.8
    elseif e.category=='heal' then r,g,b,range=104,255,158,2.0 end
    local height=1.0
    if o.bone ~= 'body' then range=0.35; height=0.0 end
    DrawLightWithRange(point.x,point.y,point.z+height,r,g,b,range*o.scale,1.4*fade*fade)
end
local function run(e,o,token)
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
            if not ok or not accepted then status('Install Ember resource included in Lab 2.0 for version selection.','error'); active=nil; return end
        end
        if not trail(e.resource,true) then status('Missing or failed trail resource: '..e.resource,'error'); active=nil; return end
        status(e.label..' active. Hide the panel and walk. /vfxstop to stop.','ok'); return
    end
    local ped=PlayerPedId()
    if not alive(ped) then status('Player ped unavailable.','error'); active=nil; return end
    status("BEFORE RequestNamedPtfxAsset: "..e.dict)
    RequestNamedPtfxAsset(e.dict); requested[e.dict]=true
    local deadline=GetGameTimer()+5000
    while not HasNamedPtfxAssetLoaded(e.dict) and GetGameTimer()<deadline and token==generation do Wait(0) end
    if token~=generation then return end
    if not HasNamedPtfxAssetLoaded(e.dict) then status('YPT load timeout: '..e.dict,'error'); active=nil; return end
    status('Dictionary loaded: '..e.dict,'ok')
    if o.loadOnly then status('Load-only test finished; no particle start called.','ok'); active=nil; return end
    for cycle=1,(o.loop and 12 or 1) do
        if token~=generation or not alive(ped) then break end
        local start=GetGameTimer()
        local first=(o.phase=='arrival' and #e.rules>1) and 2 or 1
        local ok,points=burst(e,e.rules[first],ped,o,first)
        if not ok then break end
        local second=(#e.rules>1 and o.phase=='sequence')
        local pulseStart=start
        while token==generation and alive(ped) and GetGameTimer()-start<e.duration do
            local elapsed=GetGameTimer()-start
            if second and elapsed>=e.delay then
                local accepted,p=burst(e,e.rules[2],ped,o,2)
                if not accepted then break end
                points=p; pulseStart=GetGameTimer(); second=false
            end
            if o.light then
                if e.category~='blink' or o.bone~='body' then
                    local bones=VFX_BONES[o.bone]
                    if #bones>0 then
                        for _,id in ipairs(bones) do
                            if GetPedBoneIndex(ped,id)>=0 then light(e,o,ped,GetPedBoneCoords(ped,id,o.x,o.y,o.z),GetGameTimer()-pulseStart) end
                        end
                    else
                        local mn,mx=GetModelDimensions(GetEntityModel(ped))
                        light(e,o,ped,GetOffsetFromEntityInWorldCoords(ped,(mn.x+mx.x)*0.5+o.x,(mn.y+mx.y)*0.5+o.y,mn.z+o.z),GetGameTimer()-pulseStart)
                    end
                else
                    for _,point in ipairs(points) do light(e,o,ped,point,GetGameTimer()-pulseStart) end
                end
            end
            Wait(0)
        end
        if o.loop and token==generation and alive(ped) then
            local nextAt=GetGameTimer()+o.interval
            while token==generation and GetGameTimer()<nextAt do Wait(50) end
        end
    end
    if token==generation then active=nil; status('Emission sequence finished.') end
end
RegisterNUICallback('ready',function(_,cb) cb({ok=true,opened=opened,experimental=GetConvarInt('vfx_lab_allow_experimental_ypt',0)==1}) end)
RegisterNUICallback('play',function(data,cb)
    if not opened or type(data)~='table' then cb({ok=false,error='Panel not open'}); return end
    local e=VFX_CATALOG[data.id]
    if not e then cb({ok=false,error='Unknown preset'}); return end
    if e.engine=='ypt' then
        if e.nativeState=='archive' then cb({ok=false,error='Archived dictionary: conflicts with V1.1.'}); return end
        if GetConvarInt('vfx_lab_allow_experimental_ypt',0)~=1 then cb({ok=false,error='YPT disabled: browser preview available. Use the documented isolated diagnostics only.'}); return end
        if e.nativeState=='quarantined' and data.loadOnly~=true then cb({ok=false,error='V6 quarantined after client crash. Load-only diagnostic only.'}); return end
        if data.loadOnly~=true and data.confirmExperimental~=true then cb({ok=false,error='Experimental native playback requires explicit confirmation.'}); return end
    end
    local bone=VFX_BONES[data.bone] and data.bone or e.bone
    local o={bone=bone,scale=clamp(data.scale,0.1,4,1),x=clamp(data.x,-3,3,0),y=clamp(data.y,-3,3,0),z=clamp(data.z,-3,3,0),spread=clamp(data.spread,0,10,0),
        phase=(data.phase=='departure' or data.phase=='arrival') and data.phase or 'sequence',loop=data.loop==true,interval=clamp(data.interval,300,8000,1000),light=data.light~=false}
    o.profile=type(data.profile)=='string' and data.profile or 'auto'; o.loadOnly=data.loadOnly==true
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
    for dict in pairs(requested) do RemoveNamedPtfxAsset(dict) end
end)
