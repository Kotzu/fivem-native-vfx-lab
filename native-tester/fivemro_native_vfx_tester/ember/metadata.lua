-- GET_SHOP_PED_COMPONENT: nine 8-byte fields followed by a 64-byte GXT key.
-- Uses the supported native buffer interface; no model/texture extraction.
exports('emberShoeMetadata', function(ped)
    if type(ped) ~= 'number' or not DoesEntityExist(ped) then return {valid=false} end
    local drawable, texture = GetPedDrawableVariation(ped, 6), GetPedTextureVariation(ped, 6)
    for _, candidate in ipairs(texture == 0 and {0} or {texture, 0}) do
        local ok, result = pcall(function()
            local hash = GetHashNameForComponent(ped, 6, drawable, candidate)
            if not hash or hash == 0 then return nil end
            local buffer = string.rep('\0', 200)
            Citizen.InvokeNative(0x74C0E2A57EC66760, hash, buffer)
            local returnedHash = string.unpack('<I4', buffer, 9)
            local returnedDrawable = string.unpack('<i4', buffer, 25)
            local returnedTexture = string.unpack('<i4', buffer, 33)
            local component = string.unpack('<i4', buffer, 49)
            if returnedHash ~= (hash & 0xFFFFFFFF) or component ~= 6 then return nil end
            local gxt = buffer:sub(73,136):match('^[^%z]*') or ''
            if gxt == '' then return nil end
            local label = GetLabelText(gxt)
            if type(label) ~= 'string' or label == '' or label == 'NULL' then return nil end
            return {valid=true,label=label,gxt=gxt,hash=returnedHash,drawable=returnedDrawable,texture=returnedTexture}
        end)
        if ok and result then return result end
    end
    return {valid=false}
end)
