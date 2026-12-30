local resource = GetCurrentResourceName()
local sessions, grants, lastRequest, lastSync = {}, {}, {}, {}
local function exists(src) return type(src) == 'number' and src > 0 and GetPlayerName(src) ~= nil end
local function allowed(src)
    if grants[src] or IsPlayerAceAllowed(src, VFX_PREDATOR_CONFIG.Ace) or IsPlayerAceAllowed(src, 'command.vfxlab') then return true end
    if not VFX_PREDATOR_CONFIG.JobAccess.Enabled then return false end
    local ok, player
    if GetResourceState('qbx_core') == 'started' then
        ok, player = pcall(function() return exports.qbx_core:GetPlayer(src) end)
    elseif GetResourceState('qb-core') == 'started' then
        ok, player = pcall(function() return exports['qb-core']:GetCoreObject().Functions.GetPlayer(src) end)
    end
    if not ok or not player or not player.PlayerData then return false end
    local job = player.PlayerData.job
    if type(job) ~= 'table' or not VFX_PREDATOR_CONFIG.JobAccess.Jobs[job.name] then return false end
    local grade = type(job.grade) == 'table' and job.grade.level or job.grade
    return (tonumber(grade) or -1) >= VFX_PREDATOR_CONFIG.JobAccess.Jobs[job.name]
        and (not VFX_PREDATOR_CONFIG.JobAccess.RequireOnDuty or job.onduty == true)
end
local function session(src)
    sessions[src] = sessions[src] or { armed = false, active = false, blockedUntil = 0, revealUntil = 0, profile = VFX_PREDATOR_CONFIG.DefaultProfile }
    return sessions[src]
end
local function own(src, message)
    local s = session(src)
    TriggerClientEvent(resource .. ':predator:status', src, {
        armed = s.armed, active = s.active, profile = s.profile,
        cooldownMs = math.max(0, s.blockedUntil - GetGameTimer()), allowed = allowed(src), message = message
    })
end
local function visual(src, state, force)
    local s = session(src)
    if s.active == state and not force then return end
    s.active = state
    TriggerClientEvent(resource .. ':predator:visual', -1, src, state, s.profile)
end
local function disarm(src, message)
    local s = session(src); s.armed = false
    if s.active then s.revealUntil = GetGameTimer() + VFX_PREDATOR_CONFIG.TransitionMs end
    visual(src, false); own(src, message)
end
local function interrupt(src, delay)
    local s = sessions[src]
    if not s or not s.armed then return end
    local now = GetGameTimer()
    s.blockedUntil = math.max(s.blockedUntil, now + delay)
    if s.active then s.revealUntil = now + VFX_PREDATOR_CONFIG.TransitionMs end
    visual(src, false); own(src)
end
RegisterNetEvent(resource .. ':predator:request', function(want, profile)
    local src = tonumber(source)
    if not exists(src) or type(want) ~= 'boolean' then return end
    -- Off requests must never be dropped by the activation rate limiter.
    if not want then disarm(src); return end
    local now = GetGameTimer()
    if lastRequest[src] and now - lastRequest[src] < 300 then return end
    lastRequest[src] = now
    if not allowed(src) then disarm(src, 'Fără acces. În consola serverului: predatorgrant ' .. src); return end
    if profile ~= nil and (type(profile) ~= 'string' or not VFX_PREDATOR_CONFIG.Profiles[profile]) then return end
    local s = session(src); local changed = profile and profile ~= s.profile
    s.profile = profile or s.profile; s.armed = true
    local ped = GetPlayerPed(src)
    if ped == 0 or not DoesEntityExist(ped) or GetEntityHealth(ped) <= 0 then disarm(src, 'Personaj indisponibil.'); return end
    if VFX_PREDATOR_CONFIG.DisableInVehicles and GetVehiclePedIsIn(ped, false) ~= 0 then disarm(src, 'Coboară din vehicul.'); return end
    if now >= s.blockedUntil then visual(src, true, changed) end
    own(src)
end)
RegisterNetEvent(resource .. ':predator:break', function(reason)
    local src = tonumber(source)
    if not exists(src) then return end
    if reason == 'attack' then
        local now = GetGameTimer(); local key = 'break:' .. src
        if lastRequest[key] and now - lastRequest[key] < 200 then return end
        lastRequest[key] = now; interrupt(src, VFX_PREDATOR_CONFIG.AttackCooldownMs)
    elseif reason == 'damage' then interrupt(src, VFX_PREDATOR_CONFIG.DamageCooldownMs)
    elseif reason == 'death' or reason == 'vehicle' or reason == 'water' then disarm(src) end
end)
RegisterNetEvent(resource .. ':predator:sync', function()
    local src = tonumber(source); local now = GetGameTimer()
    if not exists(src) or (lastSync[src] and now - lastSync[src] < 1000) then return end
    lastSync[src] = now
    local list = {}
    for id, s in pairs(sessions) do if s.active and exists(id) then list[#list + 1] = { id = id, profile = s.profile } end end
    TriggerClientEvent(resource .. ':predator:snapshot', src, list); own(src)
end)
RegisterNetEvent(resource .. ':predator:menu', function()
    local src=tonumber(source)
    if exists(src) and IsPlayerAceAllowed(src, 'command.vfxlab') then
        TriggerClientEvent('fivemro_vfxlab:open', src, 'predator-native-v1')
    end
end)
AddEventHandler('weaponDamageEvent', function(sender, data)
    local src, now = tonumber(sender), GetGameTimer()
    local s = sessions[src]
    local blocked = s and (s.active or now < s.revealUntil)
    if blocked then CancelEvent() end
    if s and s.armed then interrupt(src, VFX_PREDATOR_CONFIG.AttackCooldownMs) end
    if blocked then return end
    if type(data) ~= 'table' then return end
    local ids = {}; if type(data.hitGlobalId) == 'number' then ids[data.hitGlobalId] = true end
    for _, id in ipairs(type(data.hitGlobalIds) == 'table' and data.hitGlobalIds or {}) do if type(id) == 'number' then ids[id] = true end end
    for target, targetState in pairs(sessions) do
        if targetState.armed and target ~= src then
            local ped = GetPlayerPed(target)
            if ped ~= 0 and DoesEntityExist(ped) and ids[NetworkGetNetworkIdFromEntity(ped)] then interrupt(target, VFX_PREDATOR_CONFIG.DamageCooldownMs) end
        end
    end
end)
AddEventHandler('explosionEvent', function(sender)
    local src, now = tonumber(sender), GetGameTimer(); local s = sessions[src]
    if s and (s.active or now < s.revealUntil) then CancelEvent() end
    if s and s.armed then interrupt(src, VFX_PREDATOR_CONFIG.AttackCooldownMs) end
end)
CreateThread(function()
    while true do
        Wait(500)
        for src, s in pairs(sessions) do
            if exists(src) and s.armed then
                local ped = GetPlayerPed(src)
                if not allowed(src) or ped == 0 or not DoesEntityExist(ped) or GetEntityHealth(ped) <= 0 then disarm(src)
                elseif VFX_PREDATOR_CONFIG.DisableInVehicles and GetVehiclePedIsIn(ped, false) ~= 0 then disarm(src)
                else
                    if not s.active and GetGameTimer() >= s.blockedUntil then visual(src, true) end
                    own(src)
                end
            end
        end
    end
end)
local function canAdmin(src) return src == 0 or IsPlayerAceAllowed(src, VFX_PREDATOR_CONFIG.Ace .. '.admin') end
RegisterCommand('predatorgrant', function(src, args)
    if not canAdmin(src) then return end
    local target = tonumber(args[1]); if not exists(target) then print('Utilizare: predatorgrant ID'); return end
    grants[target] = true; own(target, 'Acces Predator acordat. F7 sau /predatormenu.')
end, false)
RegisterCommand('predatorrevoke', function(src, args)
    if not canAdmin(src) then return end
    local target = tonumber(args[1]); if not exists(target) then return end
    grants[target] = nil; disarm(target, 'Grantul temporar a fost retras; drepturile ACE/job se verifică separat.')
end, false)
AddEventHandler('playerDropped', function()
    local src = tonumber(source)
    if sessions[src] then TriggerClientEvent(resource .. ':predator:visual', -1, src, false, sessions[src].profile) end
    sessions[src] = nil; grants[src] = nil; lastRequest[src] = nil; lastRequest['break:' .. src] = nil; lastSync[src] = nil
end)
exports('GrantPredatorTest', function(src) if not exists(src) then return false end; grants[src] = true; own(src); return true end)
exports('RevokePredatorTest', function(src) if not exists(src) then return false end; grants[src] = nil; disarm(src); return true end)
