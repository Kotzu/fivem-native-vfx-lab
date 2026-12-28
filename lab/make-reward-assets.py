from PIL import Image
import math
from pathlib import Path
out=Path('build/fivemro_native_vfx_tester/world/assets')
def smooth(a,b,t):
 x=max(0,min(1,(t-a)/(b-a)));return x*x*(3-2*x)
def write(name,w,h,fn):
 im=Image.new('RGBA',(w,h))
 im.putdata([fn((x+.5)/w*2-1,(y+.5)/h) for y in range(h) for x in range(w)])
 im.save(out/(name+'.png'),optimize=True)
def beam(x,y,halo):
 edge=smooth(0,.12,1-y)*(1-smooth(.70,1.0,1-y))
 # texture top fades over final 30%; lower edge softly starts
 edge=smooth(0,.018,1-y)*(1-smooth(.72,1,1-y))
 q=math.exp(-x*x*(4 if halo else 11))*(1-smooth(.8,1,abs(x)))
 if halo:return (126,255,129,int(255*q*edge*.66))
 hot=math.exp(-x*x*32)
 return (255,246+int(hot*9),142+int(hot*113),int(255*q*edge))
write('reward-halo',96,256,lambda x,y:beam(x,y,True))
write('reward-core',96,256,lambda x,y:beam(x,y,False))
def ribbon(x,y):
 v=(y*2-1);q=math.exp(-x*x*10-v*v*5)*(1-smooth(.75,1,abs(x)))*(1-smooth(.75,1,abs(v)))
 return (255,248,184,int(255*q))
write('reward-ribbon',96,128,ribbon)
def ring(x,y):
 r=math.hypot(x,y*2-1);q=math.exp(-((r-.72)/.034)**2)+.32*math.exp(-((r-.72)/.12)**2)
 return (231,255,168,min(255,int(255*q*(1-smooth(.90,1,r)))))
write('reward-ring',192,192,ring)
