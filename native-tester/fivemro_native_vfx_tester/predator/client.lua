local resource = GetCurrentResourceName()
local entries, touched = {}, {}
local own = { armed = false, active = false, allowed = false, profile = VFX_PREDATOR_CONFIG.DefaultProfile, deadline = 0 }
local nextScan, nextReport, nextHud, lastHealth = 0, 0, 0, nil
local loadStarted, retryAt = nil, 0
local function notify(text)
    if not text then return end
    print('[Predator native test] ' .. text)
    TriggerEvent('chat:addMessage', { args = { '^3Predator', text } })
end
local function stopFx(entry)
    for _, handle in ipairs(entry.fx or {}) do if DoesParticleFxLoopedExist(handle) then StopParticleFxLooped(handle, false) end end
    entry.fx = {}; entry.fxMode = nil
end
local function restore(entity, saved)
    if DoesEntityExist(entity) and GetEntityModel(entity) == saved.model and GetEntityAlpha(entity) == saved.last then
        if saved.alpha == 255 then ResetEntityAlpha(entity) else SetEntityAlpha(entity, saved.alpha, true) end
    end
end
local function resetLocal()
    for _, entry in pairs(entries) do stopFx(entry) end
    entries = {}
    for entity, saved in pairs(touched) do restore(entity, saved) end
    touched = {}
end
local function request(state, profile) TriggerServerEvent(resource .. ':predator:request', state, profile or own.profile) end
local function stopOwn()
    request(false)
    own.armed=false;own.active=false
    local id=GetPlayerServerId(PlayerId());local entry=entries[id]
    if entry then
        stopFx(entry)
        for _,entity in ipairs(entry.entities or {}) do
            if touched[entity] then restore(entity,touched[entity]);touched[entity]=nil end
        end
        entries[id]=nil
    end
end
exports('predatorPlay',function(profile)
    if not VFX_PREDATOR_CONFIG.Profiles[profile] then return false end
    request(true,profile);return true
end)
exports('predatorStop',function() stopOwn();return true end)
RegisterCommand('predator', function(_, args)
    if args[1] == 'off' then request(false)
    elseif args[1] == 'on' then request(true)
    else request(not own.armed) end
end, false)
RegisterKeyMapping('predator', 'Predator nativ: activare / dezactivare', 'keyboard', VFX_PREDATOR_CONFIG.Key)
RegisterCommand('predatormenu', function() TriggerServerEvent(resource .. ':predator:menu') end, false)
RegisterCommand('predatorreset', function() stopOwn(); notify('Reset local executat.'); end, false)
RegisterCommand('predatorstatus', function()
    local count, fx = 0, 0
    for _ in pairs(touched) do count = count + 1 end
    for _, entry in pairs(entries) do fx = fx + #(entry.fx or {}) end
    notify(('profil=%s, armat=%s, activ=%s, alpha propriu=%d, entitati=%d, PTFX=%d, dictionary=%s'):format(
        own.profile, tostring(own.armed), tostring(own.active), GetEntityAlpha(PlayerPedId()), count, fx,
        tostring(HasNamedPtfxAssetLoaded(VFX_PREDATOR_CONFIG.Ptfx.Dictionary))))
end, false)
RegisterNetEvent(resource .. ':predator:status', function(data)
    if type(data) ~= 'table' or not VFX_PREDATOR_CONFIG.Profiles[data.profile] then return end
    own.armed = data.armed == true; own.active = data.active == true; own.allowed = data.allowed == true
    own.profile = data.profile; own.deadline = GetGameTimer() + math.max(0, tonumber(data.cooldownMs) or 0)
    notify(data.message)
end)
local function updateVisual(id, active, profile)
    id = tonumber(id)
    if not id or not VFX_PREDATOR_CONFIG.Profiles[profile] then return end
    local now, entry = GetGameTimer(), entries[id]
    if not entry and not active then return end
    if not entry then entry = { active = false, from = 0, started = now, entities = {}, fx = {} }; entries[id] = entry end
    local coverage = VFX_PREDATOR.coverage(entry, now)
    entry.from = coverage; entry.started = now; entry.active = active == true; entry.profile = profile
    nextScan = 0
end
RegisterNetEvent(resource .. ':predator:visual', updateVisual)
RegisterNetEvent(resource .. ':predator:snapshot', function(list)
    if type(list) ~= 'table' then return end
    local found = {}
    for _, value in ipairs(list) do
        if type(value) == 'table' and tonumber(value.id) and VFX_PREDATOR_CONFIG.Profiles[value.profile] then
            found[tonumber(value.id)] = true; updateVisual(value.id, true, value.profile)
        end
    end
    for id, entry in pairs(entries) do if not found[id] then updateVisual(id, false, entry.profile) end end
end)
local function assetReady(now)
    if not VFX_PREDATOR_CONFIG.Ptfx.Enabled then return false end
    if HasNamedPtfxAssetLoaded(VFX_PREDATOR_CONFIG.Ptfx.Dictionary) then loadStarted = nil; return true end
    if now < retryAt then return false end
    if not loadStarted then RequestNamedPtfxAsset(VFX_PREDATOR_CONFIG.Ptfx.Dictionary); loadStarted = now end
    if now - loadStarted >= VFX_PREDATOR_CONFIG.Ptfx.LoadTimeoutMs then
        loadStarted = nil; retryAt = now + VFX_PREDATOR_CONFIG.Ptfx.RetryMs
        notify('PTFX nu s-a încărcat. Se păstrează o siluetă vizibilă; reîncerc automat.')
    end
    return false
end
local function effects(entry, now)
    if not assetReady(now) then return false end
    local valid = {}
    for _, handle in ipairs(entry.fx) do if DoesParticleFxLoopedExist(handle) then valid[#valid + 1] = handle end end
    entry.fx = valid
    if #entry.fx == 0 and now >= (entry.retryFx or 0) then
        for _, bone in ipairs(VFX_PREDATOR_CONFIG.Ptfx.Bones) do
            local index = GetPedBoneIndex(entry.ped, bone.id)
            if index ~= -1 then
                UseParticleFxAssetNextCall(VFX_PREDATOR_CONFIG.Ptfx.Dictionary)
                local handle = StartParticleFxLoopedOnEntityBone(VFX_PREDATOR_CONFIG.Ptfx.Effect, entry.ped,
                    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, index, bone.scale, false, false, false)
                if handle and handle ~= 0 then entry.fx[#entry.fx + 1] = handle end
            end
        end
        entry.retryFx = now + VFX_PREDATOR_CONFIG.Ptfx.RetryMs
        if #entry.fx == 0 then notify('PTFX nu a pornit. Folosesc silueta nativă, fără invizibilitate completă.') end
    end
    return #entry.fx > 0
end
local function scanActors()
    local children = {}
    for _, entity in ipairs(GetGamePool('CObject')) do
        if DoesEntityExist(entity) then
            local parent = GetEntityAttachedTo(entity)
            if parent ~= 0 then children[parent] = children[parent] or {}; table.insert(children[parent], entity) end
        end
    end
    local origin = GetEntityCoords(PlayerPedId())
    for _, entry in pairs(entries) do entry.streamed = false end
    for id, entry in pairs(entries) do
        local player = GetPlayerFromServerId(id) -- 0 is a valid player index; -1 is not.
        local ped = player ~= -1 and GetPlayerPed(player) or 0
        local inRange = ped ~= 0 and DoesEntityExist(ped)
        if inRange then
            local p = GetEntityCoords(ped); local dx, dy, dz = p.x - origin.x, p.y - origin.y, p.z - origin.z
            inRange = dx * dx + dy * dy + dz * dz <= VFX_PREDATOR_CONFIG.Range * VFX_PREDATOR_CONFIG.Range
        end
        if not inRange then stopFx(entry); entry.ped = nil; entry.entities = {}
        else
            if entry.ped ~= ped then stopFx(entry); entry.retryFx = 0 end
            entry.ped = ped; entry.streamed = true
            local weapon = GetCurrentPedWeaponEntityIndex(ped, 0)
            entry.entities = VFX_PREDATOR.descendants(ped, children, DoesEntityExist(weapon) and weapon or 0)
        end
    end
end
CreateThread(function()
    Wait(1000); TriggerServerEvent(resource .. ':predator:sync')
    while true do
        local now, desired = GetGameTimer(), {}
        if next(entries) and now >= nextScan then scanActors(); nextScan = now + VFX_PREDATOR_CONFIG.ScanMs end
        for id, entry in pairs(entries) do
            local coverage = VFX_PREDATOR.coverage(entry, now)
            if not entry.active and coverage <= 0.0001 then stopFx(entry); entries[id] = nil
            elseif entry.ped and DoesEntityExist(entry.ped) then
                local ready = effects(entry, now)
                local alpha, mode = VFX_PREDATOR.alpha(GetEntitySpeed(entry.ped), entry.profile, ready)
                alpha = VFX_PREDATOR.quantize(255 * (1 - coverage) + alpha * coverage)
                for _, entity in ipairs(entry.entities) do if DoesEntityExist(entity) then desired[entity] = alpha end end
                local effectAlpha = (mode == 'idle' and VFX_PREDATOR_CONFIG.Ptfx.IdleAlpha or mode == 'walk' and VFX_PREDATOR_CONFIG.Ptfx.WalkAlpha or VFX_PREDATOR_CONFIG.Ptfx.RunAlpha) * coverage
                for _, handle in ipairs(entry.fx) do SetParticleFxLoopedAlpha(handle, effectAlpha) end
            end
        end
        for entity, saved in pairs(touched) do
            if desired[entity] == nil or not DoesEntityExist(entity) or GetEntityModel(entity) ~= saved.model then
                restore(entity, saved); touched[entity] = nil
            end
        end
        for entity, alpha in pairs(desired) do
            if not touched[entity] then touched[entity] = { model = GetEntityModel(entity), alpha = GetEntityAlpha(entity) } end
            local saved = touched[entity]
            alpha = math.min(alpha, saved.alpha)
            if saved.last ~= alpha or GetEntityAlpha(entity) ~= alpha then
                SetEntityAlpha(entity, alpha, IsEntityAPed(entity)); saved.last = alpha
            end
        end
        local localId = GetPlayerServerId(PlayerId()); local localEntry = entries[localId]
        local revealing = localEntry and not localEntry.active and VFX_PREDATOR.coverage(localEntry, now) > 0.001
        if own.active or revealing then
            DisablePlayerFiring(PlayerId(), true)
            DisableControlAction(0, 24, true)
            for _, control in ipairs({ 140, 141, 142, 257, 263, 264 }) do DisableControlAction(0, control, true) end
        end
        if now >= nextReport then
            nextReport = now + 250
            local ped, reason = PlayerPedId(), nil
            local health = GetEntityHealth(ped)
            if own.armed then
                if IsEntityDead(ped) or health <= 0 then reason = 'death'
                elseif VFX_PREDATOR_CONFIG.DisableInVehicles and IsPedInAnyVehicle(ped, false) then reason = 'vehicle'
                elseif VFX_PREDATOR_CONFIG.DisableInWater and IsEntityInWater(ped) then reason = 'water'
                elseif IsDisabledControlPressed(0, 24) or IsDisabledControlPressed(0, 140) or IsPedShooting(ped) or IsPedInMeleeCombat(ped) then reason = 'attack'
                elseif lastHealth and health < lastHealth then reason = 'damage' end
                if reason then
                    TriggerServerEvent(resource .. ':predator:break', reason)
                    if reason == 'death' or reason == 'vehicle' or reason == 'water' then own.armed = false end
                end
            end
            lastHealth = health
        end
        if now >= nextHud then
            nextHud = now + 200
            SendNUIMessage({ type = 'predatorState', armed = own.armed, active = own.active, allowed = own.allowed,
                profile = own.profile, cooldown = math.ceil(math.max(0, own.deadline - now) / 1000) })
        end
        Wait(next(entries) and 0 or 100)
    end
end)
AddEventHandler('onResourceStop', function(name)
    if name ~= resource then return end
    resetLocal()
end)
