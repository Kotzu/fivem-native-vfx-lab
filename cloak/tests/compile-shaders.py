import ctypes as c,json,os
os.environ['EGL_PLATFORM']='surfaceless'
e=c.CDLL('libEGL.so.1');g=c.CDLL('libGLESv2.so.2');I=c.c_int;P=c.c_void_p
for n,rest,args in [('eglGetDisplay',P,[P]),('eglInitialize',I,[P,c.POINTER(I),c.POINTER(I)]),('eglChooseConfig',I,[P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I)]),('eglCreatePbufferSurface',P,[P,P,c.POINTER(I)]),('eglCreateContext',P,[P,P,P,c.POINTER(I)]),('eglMakeCurrent',I,[P,P,P,P]),('eglBindAPI',I,[I])]:
 f=getattr(e,n);f.restype=rest;f.argtypes=args
D=e.eglGetDisplay(None);major=I();minor=I();assert e.eglInitialize(D,c.byref(major),c.byref(minor))
A=(I*13)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038);config=P();num=I();assert e.eglChooseConfig(D,A,c.byref(config),1,c.byref(num)) and num.value
assert e.eglBindAPI(0x30A0);surface=e.eglCreatePbufferSurface(D,config,(I*5)(0x3057,16,0x3056,16,0x3038));context=e.eglCreateContext(D,config,None,(I*3)(0x3098,3,0x3038));assert e.eglMakeCurrent(D,surface,surface,context)
g.glCreateShader.restype=c.c_uint;g.glCreateShader.argtypes=[c.c_uint];g.glShaderSource.argtypes=[c.c_uint,I,c.POINTER(c.c_char_p),c.POINTER(I)]
for name,source in json.load(open('tests/shaders.json')).items():
 ids=[]
 for kind,src in zip([0x8B31,0x8B30],source):
  sh=g.glCreateShader(kind);bs=src.encode();ptr=c.c_char_p(bs);g.glShaderSource(sh,1,c.byref(ptr),None);g.glCompileShader(sh);status=I();g.glGetShaderiv(sh,0x8B81,c.byref(status));log=c.create_string_buffer(8192);g.glGetShaderInfoLog(sh,8192,None,log);assert status.value,(name,log.value.decode());ids.append(sh)
 program=g.glCreateProgram()
 for sh in ids:g.glAttachShader(program,sh)
 g.glLinkProgram(program);status=I();g.glGetProgramiv(program,0x8B82,c.byref(status));log=c.create_string_buffer(8192);g.glGetProgramInfoLog(program,8192,None,log);assert status.value,(name,log.value.decode())
 print('PASS Mesa GLES compile/link',name)
