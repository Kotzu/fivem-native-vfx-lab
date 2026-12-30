VFX_PREDATOR = {}
function VFX_PREDATOR.quantize(value)
    return math.max(0, math.min(255, math.floor(value / 51 + 0.5) * 51))
end
function VFX_PREDATOR.alpha(speed, profile, fxReady)
    local p = VFX_PREDATOR_CONFIG.Profiles[profile] or VFX_PREDATOR_CONFIG.Profiles[VFX_PREDATOR_CONFIG.DefaultProfile]
    local mode = speed >= VFX_PREDATOR_CONFIG.RunSpeed and 'run' or speed >= VFX_PREDATOR_CONFIG.WalkSpeed and 'walk' or 'idle'
    local value = p[mode]
    if not fxReady then value = math.max(51, value) end
    return VFX_PREDATOR.quantize(value), mode
end
function VFX_PREDATOR.coverage(entry, now)
    local t = math.max(0, math.min(1, (now - entry.started) / VFX_PREDATOR_CONFIG.TransitionMs))
    t = t * t * (3 - 2 * t)
    return entry.from + ((entry.active and 1 or 0) - entry.from) * t
end
function VFX_PREDATOR.descendants(root, children, weapon)
    local seen, queue, result = { [root] = true }, { root }, {}
    if weapon and weapon ~= 0 and not seen[weapon] then seen[weapon] = true; queue[#queue + 1] = weapon end
    local index = 1
    while queue[index] do
        local entity = queue[index]; index = index + 1; result[#result + 1] = entity
        for _, child in ipairs(children[entity] or {}) do
            if not seen[child] then seen[child] = true; queue[#queue + 1] = child end
        end
    end
    return result
end
