-- Native runtime preview: GTA ped, world, PTFX and GTA scripted camera.
-- All entities and particles are client-local, no player teleport, no persistent changes.
local active, opening, generation, replay = false, false, 0, 0
local ped, cam = 0, 0
local departure, arrival, zbase, anchorPlayer
local yaw, pitch, radius = 0.0, 0.15, 3.7
local assetSet, loopHandles = {}, {}
local selectedPed = 'mp_m_freemode_01'
local validPed = {mp_m_freemode_01=true, mp_f_freemode_01=true}
local function send(kind, values)
    values = values or {}; values.type = kind; SendNUIMessage(values)
end
local function log(level, message, data)
    send('log', {level=level, message=message, data=data})
end
local function stopLoops()
    for handle in pairs(loopHandles) do
        if DoesParticleFxLoopedExist(handle) then StopParticleFxLooped(handle, false) end
    end
    loopHandles = {}
end
local function stopSequence()
    replay = replay + 1
    stopLoops()
    if ped ~= 0 and DoesEntityExist(ped) then
        SetEntityVisible(ped, true, false)
        if departure then SetEntityCoordsNoOffset(ped, departure.x, departure.y, departure.z, false, false, false) end
    end
end
local function cleanup()
    generation = generation + 1
    active, opening = false, false
    stopSequence()
    if cam ~= 0 and DoesCamExist(cam) then RenderScriptCams(false, false, 0, true, false); DestroyCam(cam, false) end
    cam = 0
    if ped ~= 0 and DoesEntityExist(ped) then DeleteEntity(ped) end
    ped = 0
    for dict in pairs(assetSet) do RemoveNamedPtfxAsset(dict) end
    assetSet = {}
    SetNuiFocus(false, false)
    SetNuiFocusKeepInput(false)
    send('close')
end
local function ground(p)
    local found, z = GetGroundZFor_3dCoord(p.x,p.y,p.z+2.0,false)
    if found then return vector3(p.x,p.y,z+0.03) end
    return vector3(p.x,p.y,p.z)
end
local function positionCamera()
    if not active or cam == 0 or not departure then return end
    local target = departure
    if arrival then target = vector3((departure.x+arrival.x)/2,(departure.y+arrival.y)/2,(departure.z+arrival.z)/2) end
    local lift = 1.0
    SetCamCoord(cam, target.x + math.sin(yaw)*math.cos(pitch)*radius,
        target.y - math.cos(yaw)*math.cos(pitch)*radius, target.z + lift + math.sin(pitch)*radius)
    PointCamAtCoord(cam,target.x,target.y,target.z+lift)
end
local function createPed(model, token)
    local hash = joaat(model)
    if not IsModelInCdimage(hash) or not IsModelAPed(hash) then return nil, 'Model not in game' end
    RequestModel(hash)
    local deadline = GetGameTimer()+5000
    while not HasModelLoaded(hash) and GetGameTimer()<deadline and token==generation do Wait(0) end
    if token~=generation or not HasModelLoaded(hash) then SetModelAsNoLongerNeeded(hash); return nil, 'Model load canceled or timed out' end
    local entity = CreatePed(4,hash,departure.x,departure.y,departure.z,GetEntityHeading(anchorPlayer)+180.0,false,false)
    SetModelAsNoLongerNeeded(hash)
    if entity==0 or not DoesEntityExist(entity) then return nil, 'Could not spawn Freemode ped' end
    SetPedDefaultComponentVariation(entity)
    SetEntityAsMissionEntity(entity,true,true)
    SetEntityInvincible(entity,true)
    SetBlockingOfNonTemporaryEvents(entity,true)
    FreezeEntityPosition(entity,true)
    SetEntityCollision(entity,false,false)
    SetPedCanRagdoll(entity,false)
    return entity
end
local function open()
    if active or opening then return end
    if GetConvarInt('fivem_vfxlab_enabled',0)~=1 then return end
    opening=true; generation=generation+1; local token=generation
    anchorPlayer=PlayerPedId()
    if IsPedInAnyVehicle(anchorPlayer,false) or IsEntityDead(anchorPlayer) then opening=false; return end
    departure=ground(GetOffsetFromEntityInWorldCoords(anchorPlayer,0.0,3.8,0.0))
    arrival=nil; zbase=departure.z
    local entity,err=createPed(selectedPed,token)
    if token~=generation then if entity and DoesEntityExist(entity) then DeleteEntity(entity) end; return end
    if not entity then opening=false; print('[VFX Lab] '..err); return end
    ped=entity
    departure=GetEntityCoords(ped)
    cam=CreateCam('DEFAULT_SCRIPTED_CAMERA',true)
    SetCamFov(cam,50.0)
    local hd=GetEntityHeading(anchorPlayer)
    yaw,pitch,radius=math.rad(hd),0.15,3.7
    active,opening=true,false
    positionCamera()
    RenderScriptCams(true,false,0,true,false)
    SetNuiFocus(true,true); SetNuiFocusKeepInput(false)
    send('open',{ped=selectedPed,build=GetGameBuildNumber(),framework='Standalone · Qbox / QBCore',native=true})
    log('ok','Native ped and GTA scripted camera ready.')
end
RegisterNetEvent('fivem_vfxlab:open',function() if source==65535 then CreateThread(open) end end)
local function asset(dict, token)
    if not active or token~=replay then return false end
    if HasNamedPtfxAssetLoaded(dict) then return true end
    RequestNamedPtfxAsset(dict); assetSet[dict]=true
    local deadline=GetGameTimer()+5000
    while not HasNamedPtfxAssetLoaded(dict) and active and token==replay and GetGameTimer()<deadline do Wait(0) end
    return active and token==replay and HasNamedPtfxAssetLoaded(dict)
end
local function startLayer(layer, phase, point, token)
    if not active or token~=replay then return end
    UseParticleFxAssetNextCall(layer.dict)
    local x,y,z=point.x+layer.x,point.y+layer.y,point.z+layer.z
    local attach=layer.attachment=='ped' and DoesEntityExist(ped)
    if layer.mode=='loop' then
        local handle
        if attach then
            handle=StartParticleFxLoopedOnEntity(layer.effect,ped,layer.x,layer.y,layer.z,layer.rx,layer.ry,layer.rz,layer.scale,false,false,false)
        else
            handle=StartParticleFxLoopedAtCoord(layer.effect,x,y,z,layer.rx,layer.ry,layer.rz,layer.scale,false,false,false,false)
        end
        if handle and handle~=0 and DoesParticleFxLoopedExist(handle) then
            loopHandles[handle]=true
            SetParticleFxLoopedColour(handle,layer.r,layer.g,layer.b,false)
            SetParticleFxLoopedAlpha(handle,layer.alpha)
            log('ok','Layer '..layer.id..' · '..phase..' · loop handle '..handle)
            CreateThread(function()
                Wait(layer.duration)
                if token==replay and loopHandles[handle] then
                    if DoesParticleFxLoopedExist(handle) then StopParticleFxLooped(handle,false) end
                    loopHandles[handle]=nil
                end
            end)
        else log('error','Layer '..layer.id..' · '..phase..' · native did not create loop handle') end
    else
        SetParticleFxNonLoopedColour(layer.r,layer.g,layer.b)
        SetParticleFxNonLoopedAlpha(layer.alpha)
        local ok
        if attach then
            ok=StartParticleFxNonLoopedOnEntity(layer.effect,ped,layer.x,layer.y,layer.z,layer.rx,layer.ry,layer.rz,layer.scale,false,false,false)
        else
            ok=StartParticleFxNonLoopedAtCoord(layer.effect,x,y,z,layer.rx,layer.ry,layer.rz,layer.scale,false,false,false)
        end
        log((ok==true or ok==1) and 'ok' or 'error','Layer '..layer.id..' · '..phase..' · start = '..tostring(ok))
    end
end
local function preview(cfg)
    if not active then return end
    stopSequence()
    local token=replay
    -- Preload each dictionary once, before starting the timer, to avoid distorting blink timing.
    send('state',{label='Loading assets'})
    local ready={}
    for _,l in ipairs(cfg.layers) do
        if ready[l.dict]==nil then
            ready[l.dict]=asset(l.dict,token)
            if not active or token~=replay then return end
            if not ready[l.dict] then log('error','Dictionary failed to load: '..l.dict) end
        end
    end
    local any=false; for _,ok in pairs(ready) do if ok then any=true end end
    if not any then send('state',{label='No loadable dictionary'}); return end
    if cfg.blink then
        local h=math.rad(GetEntityHeading(anchorPlayer))
        arrival=ground(vector3(departure.x+math.cos(h)*cfg.distance,departure.y+math.sin(h)*cfg.distance,departure.z))
        radius=math.max(radius,cfg.distance*0.8+2.0)
    else arrival=nil end
    positionCamera()
    local jobs={}
    for _,l in ipairs(cfg.layers) do if ready[l.dict] then
        if not cfg.blink or l.side~='arrival' then jobs[#jobs+1]={t=l.delay,layer=l,phase='departure',point=departure} end
        if cfg.blink and l.side~='departure' then jobs[#jobs+1]={t=cfg.blinkAt+l.delay,layer=l,phase='arrival',point=arrival} end
    end end
    if cfg.blink then jobs[#jobs+1]={t=math.max(0,cfg.blinkAt-45),kind='hide'}; jobs[#jobs+1]={t=cfg.blinkAt,kind='move'}; jobs[#jobs+1]={t=cfg.blinkAt+45,kind='show'} end
    table.sort(jobs,function(a,b) if a.t==b.t then return (a.kind and 0 or 1)<(b.kind and 0 or 1) end return a.t<b.t end)
    local start=GetGameTimer()
    send('state',{label='Native playback'}); send('playback',{start=start,layers=#jobs})
    for _,job in ipairs(jobs) do
        while active and token==replay and GetGameTimer()-start<job.t do Wait(0) end
        if not active or token~=replay then return end
        if job.kind=='hide' then SetEntityVisible(ped,false,false)
        elseif job.kind=='move' then SetEntityCoordsNoOffset(ped,arrival.x,arrival.y,arrival.z,false,false,false)
        elseif job.kind=='show' then SetEntityVisible(ped,true,false)
        else startLayer(job.layer,job.phase,job.point,token) end
    end
    if active and token==replay then send('state',{label='Native playback dispatched'}) end
end
RegisterNUICallback('play',function(data,cb)
    if not active then cb({ok=false,error='Lab closed'}); return end
    local cfg,err=VFXLabConfig.validate(data)
    if not cfg then cb({ok=false,error=err}); return end
    cb({ok=true}); CreateThread(function() preview(cfg) end)
end)
RegisterNUICallback('stop',function(_,cb) if active then stopSequence();arrival=nil;positionCamera();send('state',{label='Stopped'}) end;cb({ok=true}) end)
RegisterNUICallback('close',function(_,cb) cleanup();cb({ok=true}) end)
RegisterNUICallback('camera',function(data,cb)
    if active and type(data)=='table' then
        if data.reset then yaw,pitch,radius=math.rad(GetEntityHeading(anchorPlayer)),.15,arrival and 6.5 or 3.7
        else
            yaw=yaw+math.max(-150,math.min(150,tonumber(data.dx) or 0))*.008
            pitch=math.max(-.25,math.min(.9,pitch+(tonumber(data.dy) or 0)*.006))
            radius=math.max(2.1,math.min(13,radius*math.exp(math.max(-200,math.min(200,tonumber(data.wheel) or 0))*.0015)))
        end
        positionCamera()
    end
    cb({ok=true})
end)
RegisterNUICallback('model',function(data,cb)
    if not active or type(data)~='table' or not validPed[data.model] then cb({ok=false,error='Invalid model'});return end
    stopSequence()
    local token=generation
    cb({ok=true})
    CreateThread(function()
        local entity,err=createPed(data.model,token)
        if token~=generation or not active then if entity and DoesEntityExist(entity) then DeleteEntity(entity) end;return end
        if not entity then log('error',err);return end
        if ped~=0 and DoesEntityExist(ped) then DeleteEntity(ped) end
        ped=entity;selectedPed=data.model;arrival=nil;positionCamera();send('ped',{ped=selectedPed})
    end)
end)
CreateThread(function()
    while true do
        if active then
            if ped==0 or not DoesEntityExist(ped) or PlayerPedId()~=anchorPlayer or IsEntityDead(anchorPlayer) then cleanup() end
            Wait(100)
        else Wait(350) end
    end
end)
AddEventHandler('onResourceStop',function(resource) if resource==GetCurrentResourceName() and (active or opening) then cleanup() end end)
