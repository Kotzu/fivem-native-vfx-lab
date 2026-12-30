local resource = arg[1]
local reader, calls = nil, 0
local hash, label, kind = 0xF1234567, 'Black Combat Boots', 6
local returnedHash, noHash, failNative = hash, false, false
local rep = string.rep
local function fixture()
    local data = ''
    for _, value in ipairs({0,returnedHash,0,42,0,0,kind,0,0}) do
        data = data .. string.pack('<I4I4', value, 0)
    end
    return data .. 'SHOE_TEST' .. rep('\0', 200-#data-9)
end
string.rep = function(s,n) if s=='\0' and n==200 then return fixture() end; return rep(s,n) end
exports = function(name,fn) assert(name=='emberShoeMetadata'); reader=fn end
DoesEntityExist = function(ped) return ped==1 end
GetPedDrawableVariation = function(_,slot) assert(slot==6); return 42 end
GetPedTextureVariation = function() return 4 end
GetHashNameForComponent = function(_,slot,drawable,texture)
    assert(slot==6 and drawable==42)
    if noHash or texture==4 then return 0 end
    return hash-0x100000000
end
Citizen = {InvokeNative=function(native,h,buffer)
    calls=calls+1; assert(native==0x74C0E2A57EC66760 and #buffer==200)
    if failNative then error('unavailable') end
end}
GetLabelText = function(gxt) assert(gxt=='SHOE_TEST'); return label end
dofile(resource..'/ember/metadata.lua')
assert(reader(1).valid and reader(1).label==label, 'signed hash, bounded GXT and texture-zero fallback')
kind=3;assert(not reader(1).valid);kind=6
returnedHash=123;assert(not reader(1).valid);returnedHash=hash
label='NULL';assert(not reader(1).valid);label='Black Combat Boots'
failNative=true;assert(not reader(1).valid);failNative=false
noHash=true;local before=calls;assert(not reader(1).valid and calls==before);noHash=false
assert(not reader(0).valid)
string.rep=rep
print('PASS native metadata reader: layout, signed hashes, label, texture fallback, invalid structure, native error and absent ped')
