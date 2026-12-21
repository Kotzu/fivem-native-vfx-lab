-- Strict limits for a local, opt-in development preview. No framework dependency.
VFXLabConfig = {}
local function number(v, default, min, max)
    v = tonumber(v)
    if not v or v ~= v or v == math.huge or v == -math.huge then v = default end
    return math.max(min, math.min(max, v))
end
local function name(v)
    if type(v) ~= 'string' or #v < 1 or #v > 96 or not v:match('^[%w_]+$') then return nil end
    return v
end
function VFXLabConfig.validate(input)
    if type(input) ~= 'table' or type(input.layers) ~= 'table' or #input.layers < 1 or #input.layers > 8 then
        return nil, '1–8 layers required'
    end
    local out = {
        blink = input.blink == true,
        distance = number(input.distance, 3.5, 1, 6),
        blinkAt = math.floor(number(input.blinkAt, 180, 50, 1500)),
        layers = {}
    }
    for i, layer in ipairs(input.layers) do
        if type(layer) ~= 'table' then return nil, 'Invalid layer ' .. i end
        local dict, effect = name(layer.dict), name(layer.effect)
        if not dict or not effect then return nil, 'Invalid dictionary/effect on layer ' .. i end
        if layer.enabled ~= false then
            local side = layer.side
            if side ~= 'departure' and side ~= 'arrival' and side ~= 'both' then side = 'both' end
            out.layers[#out.layers + 1] = {
                id = i, dict = dict, effect = effect, mode = layer.mode == 'loop' and 'loop' or 'burst',
                side = side, attachment = layer.attachment == 'ped' and 'ped' or 'world',
                delay = math.floor(number(layer.delay, 0, 0, 4000)),
                duration = math.floor(number(layer.duration, 650, 50, 4000)),
                scale = number(layer.scale, 1, 0.05, 5),
                alpha = number(layer.alpha, 1, 0, 1),
                r = number(layer.r, 1, 0, 1), g = number(layer.g, 1, 0, 1), b = number(layer.b, 1, 0, 1),
                x = number(layer.x, 0, -3, 3), y = number(layer.y, 0, -3, 3), z = number(layer.z, 0, -2, 3),
                rx = number(layer.rx, 0, -180, 180), ry = number(layer.ry, 0, -180, 180), rz = number(layer.rz, 0, -180, 180)
            }
        end
    end
    if #out.layers == 0 then return nil, 'Enable at least one layer' end
    return out
end
