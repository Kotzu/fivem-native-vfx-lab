'use strict';
// Export the SAME decoded YPT and browser timing as an isolated, local NPC preview.
(function(){
function nativeExport(p,rawScale=1){
 const n=p.name;if(!/^[a-z0-9_]{1,48}$/.test(n))throw Error('Invalid dictionary name');
 const finite=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
 const dual=p.format==='fivem-vfx-project-v3',nativeLight=p.nativeLight===true,blink=p.blink?.enabled===true,distance=finite(p.blink?.distance,1.2,6,3.5),at=Math.round(finite(p.blink?.delay,.05,.6,.24)*1000),scale=finite(rawScale,.05,4,1);
 const manifest="fx_version 'cerulean'\ngame 'gta5'\nclient_script 'client.lua'\n";
 const lua=`-- Experimental development-only visual preview. Local NPC only; no player teleport.
local dict = '${n}'
local blink = ${blink}
local departureRule, arrivalRule = '${dual?n+'_departure':n}', '${dual?n+'_arrival':n}'
local nativeLight = ${nativeLight}
local distance, blinkAt, scale = ${distance.toFixed(3)}, ${at}, ${scale.toFixed(3)}
local ped, busy, loaded = 0, false, false
local function cleanup()
    if ped ~= 0 and DoesEntityExist(ped) then DeleteEntity(ped) end
    ped = 0
    if loaded then RemoveNamedPtfxAsset(dict); loaded = false end
end
local function ground(p)
    local found, z = GetGroundZFor_3dCoord(p.x, p.y, p.z + 2.0, false)
    if not found then error('Ground not loaded; test outside in a clear area') end
    return vector3(p.x, p.y, z)
end
local function burst(p, rule)
    UseParticleFxAssetNextCall(dict)
    local ok = StartParticleFxNonLoopedAtCoord(rule, p.x, p.y, p.z, 0.0, 0.0, 0.0, scale, false, false, false)
    print('[VFX preview] '..rule..' native PTFX start = '..tostring(ok))
    if not ok or ok == 0 then error('Native particle did not start') end
end
RegisterCommand('vfxpreview', function()
    if GetConvarInt('vfx_preview_enabled', 0) ~= 1 or busy then return end
    busy = true
    local ok, err = pcall(function()
        cleanup()
        local hash = joaat('mp_m_freemode_01')
        RequestModel(hash)
        local deadline = GetGameTimer() + 5000
        while not HasModelLoaded(hash) and GetGameTimer() < deadline do Wait(0) end
        if not HasModelLoaded(hash) then SetModelAsNoLongerNeeded(hash); error('Freemode model failed to load') end
        local me = PlayerPedId()
        local a = ground(GetOffsetFromEntityInWorldCoords(me, blink and -distance/2 or 0.0, 4.0, 0.0))
        local b = blink and ground(GetOffsetFromEntityInWorldCoords(me, distance/2, 4.0, 0.0)) or a
        ped = CreatePed(4, hash, a.x, a.y, a.z+0.03, GetEntityHeading(me) + 180.0, false, false)
        SetModelAsNoLongerNeeded(hash)
        if ped == 0 or not DoesEntityExist(ped) then error('Ped failed to spawn') end
        SetPedDefaultComponentVariation(ped)
        SetEntityAsMissionEntity(ped, true, true)
        SetEntityInvincible(ped, true)
        SetBlockingOfNonTemporaryEvents(ped, true)
        SetEntityCollision(ped, false, false)
        FreezeEntityPosition(ped, true)
        RequestNamedPtfxAsset(dict); loaded = true
        deadline = GetGameTimer() + 5000
        while not HasNamedPtfxAssetLoaded(dict) and GetGameTimer() < deadline do Wait(0) end
        if not HasNamedPtfxAssetLoaded(dict) then error('VFX asset failed to load: '..dict) end
        Wait(350)
        local start = GetGameTimer()
        local function lights(ms)
            if not nativeLight then return end
            local function pulse(point,t,rise,fall)
                if t<0 or t>rise+fall then return end
                local intensity=t<rise and t/rise or math.max(0,1-(t-rise)/fall)
                intensity=intensity*intensity
                DrawLightWithRange(point.x,point.y,point.z+1.05,55,225,110,3.8*scale,2.1*intensity)
            end
            pulse(a,ms,120,190)
            if blink then pulse(b,ms-blinkAt,38,280) end
        end
        local function untilMs(ms)
            while GetGameTimer() - start < ms do lights(GetGameTimer()-start);Wait(0) end
            if not DoesEntityExist(ped) then error('Preview ped no longer exists') end
        end
        burst(a, departureRule)
        if blink then
            local offset = GetEntityCoords(ped).z - a.z
            untilMs(math.max(0,blinkAt-45)); SetEntityVisible(ped, false, false)
            untilMs(blinkAt); SetEntityCoordsNoOffset(ped, b.x, b.y, b.z+offset, false, false, false); burst(b, arrivalRule)
            untilMs(blinkAt+45); SetEntityVisible(ped, true, false)
        end
        untilMs(blinkAt+720)
        Wait(1800)
    end)
    cleanup(); busy = false
    if not ok then print('[VFX preview] '..tostring(err)) end
end, false)
AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then cleanup() end
end)
`;
 const readme='Experimental Legacy RSC7/68 YPT. RageKit readback verified; engine shader/native runtime not verified. Do not deploy in production. In an isolated development server: place folder in resources, setr vfx_preview_enabled 1, ensure '+n+'_preview, use /vfxpreview from flat ground to create a temporary local Freemode ped. The compiled departure rule is played at ground height at departure'+(blink?' and the distinct arrival rule plays with '+at+' ms transition and '+distance+' m distance.':' only.')+' No Qbox/QBCore dependencies. No player teleport or owner permissions. Native timing is quantized by game ticks. Dynamic world light is optional and native-only; it is not shown in the browser preview.\n';
 return {manifest,lua,readme};
}
if(typeof window!=='undefined')window.makeNativeExport=nativeExport;else module.exports=nativeExport;
})();
