from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import math,random
N=192; out=Path(__file__).parent/'build/fivemro_native_vfx_tester/world/assets'
def clamp(v):return max(0,min(1,v))
def smooth(a,b,x):t=clamp((x-a)/(b-a));return t*t*(3-2*t)
def field(seed):
 rng=random.Random(seed);ret=[0.]*(N*N)
 for size,w in [(4,.34),(9,.26),(19,.20),(43,.13),(85,.07)]:
  im=Image.new('L',(size,size));im.putdata([rng.randrange(256) for _ in range(size*size)])
  for i,v in enumerate(im.resize((N,N),Image.Resampling.BICUBIC).getdata()):ret[i]+=w*v/255
 return ret
a,b=field(773),field(133)
for name in ['void-smoke','void-mist','void-spark','void-arc']:
 if name=='void-arc':
  mask=Image.new('L',(N,N));d=ImageDraw.Draw(mask);p=[(31,157),(69,112),(62,86),(104,74),(122,32),(153,19)]
  d.line(p,fill=245,width=2,joint='curve');d.line([(69,112),(101,127),(137,110)],fill=155,width=1)
  d.line([(104,74),(92,44),(72,36)],fill=130,width=1)
  g=mask.filter(ImageFilter.GaussianBlur(6));h=mask.filter(ImageFilter.GaussianBlur(1.2));pix=[]
  for x,y,z in zip(mask.getdata(),g.getdata(),h.getdata()):pix.append((128+int(x*.40),255,115+int(x*.45),int(min(255,x*.8+y*2.7+z*.75))))
 else:
  pix=[]
  for y in range(N):
   for x in range(N):
    i=y*N+x;u=(x+.5)/N*2-1;v=(y+.5)/N*2-1;r=math.hypot(u,v)
    if name=='void-spark':
     alpha=math.exp(-r*r*13)*(1-smooth(.6,1,r));color=(150+int(100*alpha),255,120+int(120*alpha))
    else:
     X=u+(.5-b[i])*.53;Y=v+(a[i]-.5)*.24
     q=.78*math.exp(-((X+.24)**2/.25+(Y-.19)**2/.32))+.82*math.exp(-((X-.18)**2/.32+(Y+.19)**2/.38))+.60*math.exp(-((X+.06)**2/.28+(Y+.44)**2/.24))
     alpha=clamp((q-.10)*(a[i]*1.44+.18))* (1-smooth(.68,1.04,r))
     if name=='void-smoke':color=(8+int(15*a[i]),10+int(15*b[i]),12+int(12*a[i]))
     else:color=(12+int(42*a[i]),64+int(94*b[i]),28+int(54*a[i]));alpha*=.76
    pix.append((*color,int(255*clamp(alpha))))
 im=Image.new('RGBA',(N,N));im.putdata(pix);im.save(out/(name+'.png'),optimize=True)
