'use strict';
// Export the SAME decoded YPT and browser timing as an isolated, local NPC preview.
(function(){
function nativeExport(p,rawScale=1){
 const n=p.name;if(!/^[a-z0-9_]{1,48}$/.test(n))throw Error('Invalid dictionary name');
 const finite=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
 if(p.playback==='heal'&&p.healKind==='bandagehands')return handExport(p,rawScale);
 if(['reward','heal'].includes(p.playback))return rewardExport(p,rawScale);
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

// Two instances of the same palm-local YPT rule, attached to SKEL_L/R_Hand.
function handExport(p,rawScale){
 const n=p.name,scale=Number.isFinite(rawScale)?Math.max(.05,Math.min(4,rawScale)):1;
 const delay=Math.round(1000*(Number.isFinite(p.sequenceDelay)?Math.max(.05,Math.min(.6,p.sequenceDelay)):.36));
 const tail=Math.ceil(1000*(Math.max(p.duration,...p.layers.filter(l=>l.enabled!==false).map(l=>Math.min(l.delay+l.window,p.duration)+l.life*(1+l.variance*.28)))+delay/1000+.25));
 const manifest="fx_version 'cerulean'\ngame 'gta5'\nclient_script 'client.lua'\n";
 const lua=`-- FiveM standalone: visual-only palm glow, one compact PTFX graph per hand.
local dict = '${n}'
local firstRule, secondRule = dict..'_departure', dict..'_arrival'
local phaseDelay, totalMs, scale = ${delay}, ${tail}, ${scale.toFixed(3)}
local dynamicLight = ${p.nativeLight===true}
-- Cfx ped bone IDs, not model-specific array indices:
-- SKEL_L_Hand, SKEL_L_Finger20; SKEL_R_Hand, SKEL_R_Finger20
local hands = { {0x49D9,0x67F4}, {0xDEAD,0xE5F4} }
local busy, loaded = false, false
local function release()
    if loaded then RemoveNamedPtfxAsset(dict); loaded = false end
    busy = false
end
local function bonePos(ped, id, x, y, z)
    return GetPedBoneCoords(ped, id, x or 0.0, y or 0.0, z or 0.0)
end
local function palm(ped, hand)
    local wrist = bonePos(ped, hand[1])
    if GetPedBoneIndex(ped, hand[2]) < 0 then return wrist end
    local midFinger = bonePos(ped, hand[2])
    local delta = midFinger - wrist
    if #(delta) > 0.22 then return wrist end
    return wrist + delta * 0.65
end
-- Transform the palm midpoint into the hand's local space using its live bone basis.
local function localPalmOffset(ped, hand)
    local id = hand[1]
    local o = bonePos(ped, id)
    local d = palm(ped, hand) - o
    local x = bonePos(ped,id,1.0,0.0,0.0)-o
    local y = bonePos(ped,id,0.0,1.0,0.0)-o
    local z = bonePos(ped,id,0.0,0.0,1.0)-o
    local function project(v)
        local dd = v.x*v.x+v.y*v.y+v.z*v.z
        if dd < 0.01 then return 0.0 end
        return math.max(-0.15,math.min(0.15,(d.x*v.x+d.y*v.y+d.z*v.z)/dd))
    end
    return project(x),project(y),project(z)
end
local function pulse(t,rise,fall)
    if t<0 or t>rise+fall then return 0 end
    local v = t<rise and t/rise or 1-(t-rise)/fall
    return v*v
end
local function play()
    if busy then return end
    busy=true
    CreateThread(function()
        local ok,err=pcall(function()
            local ped=PlayerPedId()
            if ped==0 or not DoesEntityExist(ped) or IsEntityDead(ped) then return end
            for _,hand in ipairs(hands) do
                if GetPedBoneIndex(ped,hand[1]) < 0 then return end
            end
            RequestNamedPtfxAsset(dict); loaded=true
            local deadline=GetGameTimer()+5000
            while not HasNamedPtfxAssetLoaded(dict) and GetGameTimer()<deadline do Wait(0) end
            if not HasNamedPtfxAssetLoaded(dict) then error('Hand YPT failed to load') end
            if ped~=PlayerPedId() or not DoesEntityExist(ped) or IsEntityDead(ped) then return end
            local function burst(rule)
                for _,hand in ipairs(hands) do
                    local x,y,z=localPalmOffset(ped,hand)
                    UseParticleFxAssetNextCall(dict)
                    -- START_PARTICLE_FX_NON_LOOPED_ON_PED_BONE uses ped bone ID
                    -- (Cfx reference example passes SKEL_Head = 31086).
                    local started=StartParticleFxNonLoopedOnPedBone(rule,ped,x,y,z,0.0,0.0,0.0,hand[1],scale,false,false,false)
                    if not started or started==0 then error('Hand PTFX start failed: '..rule) end
                end
            end
            local start=GetGameTimer()
            burst(firstRule)
            local playedSecond=false
            while GetGameTimer()-start<totalMs do
                if ped~=PlayerPedId() or not DoesEntityExist(ped) or IsEntityDead(ped) then return end
                local ms=GetGameTimer()-start
                if not playedSecond and ms>=phaseDelay then burst(secondRule);playedSecond=true end
                if dynamicLight then
                    local power=1.45*pulse(ms,160,590)+0.85*pulse(ms-phaseDelay,170,490)
                    if power>0 then
                        for _,hand in ipairs(hands) do
                            local pos=palm(ped,hand)
                            DrawLightWithRange(pos.x,pos.y,pos.z,52,255,100,0.28*scale,power)
                        end
                    end
                end
                Wait(0)
            end
        end)
        release()
        if not ok then print('[Bandage Hands VFX] '..tostring(err)) end
    end)
end
RegisterNetEvent('fivemro:healVfx:bandagehands',function()
    if source~=65535 then return end
    play()
end)
RegisterCommand('healhandsvfx',function()
    if GetConvarInt('vfx_heal_preview_enabled',0)==1 then play() end
end,false)
AddEventHandler('onResourceStop',function(resource)
    if resource==GetCurrentResourceName() then release() end
end)
`;
 const readme=`Bandage V2 · Green Hands. Visual only; no health, inventory or task changes.
Install on an isolated FiveM development server first. Qbox/QBCore independent.
Ensure the resource; setr vfx_heal_preview_enabled 1; /healhandsvfx.
TriggerClientEvent('fivemro:healVfx:bandagehands', playerSource) from trusted server logic.
This is an alternate visual; trigger either bandage or bandagehands, not both.
Each non-looped rule is attached to the palm of both hands using GTA V ped bone IDs.
Optional tiny native point lights follow real palm centres every frame. This illuminates nearby skin/gloves and surfaces; it does not replace the hand material with an emissive shader.
The browser shows fixed reference-model anchors, not animated skeleton tracking or GTA's light/shaders. Native attachment, shader response and visual movement must be tested in FiveM. Recipient-local only; no observer sync. The original body bandage and medkit remain separate resources.
Legacy RSC7/68 YPT validated via RageKit.
`;
 return {manifest,lua,readme};
}

function rewardExport(p,rawScale){
 const n=p.name;
 const finite=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
 const scale=finite(rawScale,.05,4,1),delay=Math.round(finite(p.sequenceDelay,.05,.6,.46)*1000),nativeLight=p.nativeLight===true;
 const flow=p.layers.some(l=>l.sprite==='surge');
 const heal=p.playback==='heal';if(heal&&!['bandage','medkit'].includes(p.healKind))throw Error('Invalid heal kind');
 const kit=p.healKind==='medkit',event=heal?'fivemro:healVfx:'+p.healKind:'fivemro:rewardVfx:play',command=heal?(kit?'healmedkitvfx':'healbandagevfx'):'rewardvfx',convar=heal?'vfx_heal_preview_enabled':'vfx_reward_preview_enabled';
 const category=heal?(kit?'Medkit':'Bandage'):'Reward';
 const power=heal?(kit?'1.45*pulse(ms, 150, 750) + 1.0*pulse(ms-phaseDelay, 180, 680)':'0.85*pulse(ms, 150, 490) + 0.45*pulse(ms-phaseDelay, 160, 510)'):(flow?'1.45*pulse(ms, 130, 630) + 1.15*pulse(ms-phaseDelay, 180, 640)':'2.3*pulse(ms, 70, 430) + 2.8*pulse(ms-phaseDelay, 65, 560)');
 const lightColor=heal?'104,255,158':flow?'218,244,154':'255,199,92',lightRange=heal?(kit?'3.0':'1.8'):flow?'3.2':'4.0';
 const tail=Math.ceil(1000*(Math.max(p.duration,...p.layers.filter(l=>l.enabled!==false).map(l=>Math.min(l.delay+l.window,p.duration)+l.life*(1+l.variance*.28)))+delay/1000+.25));
 const manifest="fx_version 'cerulean'\ngame 'gta5'\nclient_script 'client.lua'\n";
 const lua=`-- Visual-only experimental ${category} confirmation. No health, economy or inventory modifications.
local dict = '${n}'
local firstRule, secondRule = '${n}_departure', '${n}_arrival'
local phaseDelay, totalMs, scale = ${delay}, ${tail}, ${scale.toFixed(3)}
local dynamicLight = ${nativeLight}
local busy, loaded = false, false
local function release()
    if loaded then RemoveNamedPtfxAsset(dict); loaded = false end
    busy = false
end
local function play()
    if busy then return end
    busy = true
    CreateThread(function()
        local ok, err = pcall(function()
            local ped = PlayerPedId()
            if ped == 0 or not DoesEntityExist(ped) or IsEntityDead(ped) then return end
            RequestNamedPtfxAsset(dict); loaded = true
            local deadline = GetGameTimer() + 5000
            while not HasNamedPtfxAssetLoaded(dict) and GetGameTimer() < deadline do Wait(0) end
            if not HasNamedPtfxAssetLoaded(dict) then error('${category} YPT failed to load') end
            if ped ~= PlayerPedId() or IsEntityDead(ped) then return end
            -- Ped origin is above the feet; offset the ground-authored graph down.
            local function burst(rule)
                UseParticleFxAssetNextCall(dict)
                local started = StartParticleFxNonLoopedOnEntity(rule, ped, 0.0, 0.0, -0.90, 0.0, 0.0, 0.0, scale, false, false, false)
                if not started or started == 0 then error('${category} rule failed: '..rule) end
            end
            local start = GetGameTimer()
            burst(firstRule)
            local playedSecond = false
            while GetGameTimer() - start < totalMs do
                if ped ~= PlayerPedId() or not DoesEntityExist(ped) or IsEntityDead(ped) then return end
                local ms = GetGameTimer() - start
                if not playedSecond and ms >= phaseDelay then burst(secondRule); playedSecond = true end
                if dynamicLight then
                    local pos = GetEntityCoords(ped)
                    local function pulse(t, rise, fall)
                        if t < 0 or t > rise + fall then return 0 end
                        local power = t < rise and t / rise or 1 - (t - rise) / fall
                        return power * power
                    end
                    local power = ${power}
                    if power > 0 then DrawLightWithRange(pos.x,pos.y,pos.z+0.20,${lightColor},${lightRange}*scale,power) end
                end
                Wait(0)
            end
        end)
        release()
        if not ok then print('[${category} VFX] '..tostring(err)) end
    end)
end
RegisterNetEvent('${event}', function()
    if source ~= 65535 then return end
    play()
end)
RegisterCommand('${command}', function()
    if GetConvarInt('${convar}', 0) == 1 then play() end
end, false)
AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then release() end
end)
`;
 const readme=heal?`${category} self-heal · VISUAL ONLY / standalone, Qbox and QBCore independent.
Legacy RSC7/68 YPT validated via RageKit; native engine validation still required.
On a development server: ensure the folder, setr ${convar} 1, use /${command}.
After the trusted medical/item server logic has finished validating and applying healing successfully, trigger:
  TriggerClientEvent('${event}', playerSource)
This resource makes NO health, inventory, item, progress bar or ped animation changes. The two medical resources use separate events and may be enabled together. The effect is recipient-local only, not synchronized to observers; optional green dynamic light is native-only. Duplicate plays of the same effect while busy are ignored. Test the actual visual placement, shaders, attachment and timing in FiveM before production.
Disable the preview convar after testing.
`:`Reward Ascension · visual-only / Qbox & QBCore independent.
Experimental Legacy RSC7/68 YPT validated via RageKit; not tested in native GTA/FiveM. Use an isolated development server first.
Place this folder in resources, then ensure the folder. For development testing only: setr vfx_reward_preview_enabled 1 and run /rewardvfx.
After the actual reward is credited successfully on the SERVER, use:
  TriggerClientEvent('fivemro:rewardVfx:play', playerSource)
Target only the recipient, never -1. Enable only one reward VFX resource at a time; all reward revisions use the same event name. This resource does not award money or items and never registers a server event, calculates chance, changes inventory, controls the ped or teleports. It uses local non-looped PTFX attached to the recipient ped, not synchronized to observers. If a second visual arrives during the first it is ignored (the actual reward is unaffected).
Two pulses ${delay} ms apart; the same YPT was decoded in the browser. Actual shader appearance, attachment height and movement must be verified inside FiveM.
Disable the convar for production (after native validation). Optional dynamic light is native-only.
`;
 return {manifest,lua,readme};
}

if(typeof window!=='undefined')window.makeNativeExport=nativeExport;else module.exports=nativeExport;
})();
