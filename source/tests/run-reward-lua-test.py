import ctypes as c, ctypes.util, sys
lib=c.CDLL(ctypes.util.find_library("lua5.4") or "liblua5.4.so.0")
lib.luaL_newstate.restype=c.c_void_p
lib.luaL_openlibs.argtypes=[c.c_void_p]
lib.luaL_loadstring.argtypes=[c.c_void_p,c.c_char_p]
lib.luaL_loadstring.restype=c.c_int
lib.lua_pcallk.argtypes=[c.c_void_p,c.c_int,c.c_int,c.c_int,c.c_longlong,c.c_void_p]
lib.lua_pcallk.restype=c.c_int
lib.lua_tolstring.argtypes=[c.c_void_p,c.c_int,c.c_void_p]
lib.lua_tolstring.restype=c.c_char_p
lib.lua_close.argtypes=[c.c_void_p]
L=lib.luaL_newstate();lib.luaL_openlibs(L)
s=("arg={"+repr(sys.argv[1])+"}; dofile('tests/reward-native-test.lua')").encode()
status=lib.luaL_loadstring(L,s) or lib.lua_pcallk(L,0,0,0,0,None)
if status:print(lib.lua_tolstring(L,-1,None).decode());sys.exit(status)
lib.lua_close(L)
