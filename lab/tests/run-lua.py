"""Run actual Lua 5.4 syntax and mocked FiveM integration checks."""
import ctypes as c, ctypes.util, json, os
from pathlib import Path
tests=Path(__file__).resolve().parent
resource=tests.parent/'fivemro_native_vfx_tester'
if not resource.exists():resource=tests.parents[1]/'native-tester/fivemro_native_vfx_tester'
lib=c.CDLL(ctypes.util.find_library('lua5.4') or 'liblua5.4.so.0')
lib.luaL_newstate.restype=c.c_void_p
lib.luaL_openlibs.argtypes=[c.c_void_p]
lib.luaL_loadfilex.argtypes=[c.c_void_p,c.c_char_p,c.c_char_p];lib.luaL_loadfilex.restype=c.c_int
lib.luaL_loadstring.argtypes=[c.c_void_p,c.c_char_p];lib.luaL_loadstring.restype=c.c_int
lib.lua_pcallk.argtypes=[c.c_void_p,c.c_int,c.c_int,c.c_int,c.c_longlong,c.c_void_p];lib.lua_pcallk.restype=c.c_int
lib.lua_tolstring.argtypes=[c.c_void_p,c.c_int,c.c_void_p];lib.lua_tolstring.restype=c.c_char_p
lib.lua_close.argtypes=[c.c_void_p]
for file in resource.rglob('*.lua'):
    state=lib.luaL_newstate()
    if lib.luaL_loadfilex(state,str(file).encode(),None):raise RuntimeError(lib.lua_tolstring(state,-1,None).decode())
    lib.lua_close(state)
print('PASS Lua 5.4 syntax')
os.chdir(resource.parent)
for name in ['ember-metadata-test.lua','mock-client.lua','predator-test.lua']:
    state=lib.luaL_newstate();lib.luaL_openlibs(state)
    script=('arg={'+json.dumps(str(resource))+'};dofile('+json.dumps(str(tests/name))+')').encode()
    status=lib.luaL_loadstring(state,script) or lib.lua_pcallk(state,0,0,0,0,None)
    if status:raise RuntimeError(lib.lua_tolstring(state,-1,None).decode())
    lib.lua_close(state)
