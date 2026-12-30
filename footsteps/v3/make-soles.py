from PIL import Image,ImageDraw,ImageFilter,ImageChops
from pathlib import Path
import math,random,sys,shutil
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from sole_shapes import SHOE_OUTLINES,smooth_outline
out=Path(__file__).parent/'assets'
W,H=256,512
def clamp(v,a=0,b=1):return min(b,max(a,v))
def smooth(a,b,x):
 q=clamp((x-a)/(b-a));return q*q*(3-2*q)
def noise(seed,scales,weights):
 r=random.Random(seed);ret=[0.]*(W*H)
 for s,w in zip(scales,weights):
  im=Image.new('L',(s,2*s));im.putdata([r.randrange(256) for _ in range(s*s*2)])
  for i,v in enumerate(im.resize((W,H),Image.Resampling.BICUBIC).getdata()):ret[i]+=w*v/255
 return ret
lum=noise(902,[5,12,30,74,128],[.33,.25,.20,.14,.08]);crust=noise(124,[9,21,56],[.5,.3,.2])
def box(d,b,r=5,f=255):d.rounded_rectangle(b,r,fill=f)
def emit(name,sole,tread):
 mask=ImageChops.multiply(tread,sole)
 outer=mask.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.7))
 inner=mask.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1))
 halo=mask.filter(ImageFilter.GaussianBlur(18.5));near=mask.filter(ImageFilter.GaussianBlur(5));char=sole.filter(ImageFilter.GaussianBlur(8))
 h=[];s=[]
 m,o,inn,ha,n,so,ch=map(lambda im:list(im.getdata()),[mask,outer,inner,halo,near,sole,char])
 for i in range(W*H):
  lug=m[i]/255;rim=clamp((o[i]-inn[i])/255)
  ember=smooth(.33,.67,lum[i])*(.34+.66*smooth(.28,.65,crust[i]));hot=lug*(.26+.60*ember)+rim*(.31+.55*ember)
  a=clamp(.19*ha[i]/255+.32*n[i]/255+.62*hot)
  j=clamp(.15+.80*hot+.15*ember)
  h.append((255,round(46+159*j),round(5+77*j*j),round(255*a)) if a>.003 else (0,0,0,0))
  ca=clamp((.62*so[i]/255+.24*ch[i]/255)*(.78+.36*crust[i]))
  s.append((round(23+32*lug*ember),round(14+13*lug*ember),round(12+4*lum[i]),round(255*ca)))
 for suffix,data in [('heat',h),('scorch',s)]:
  im=Image.new('RGBA',(W,H));im.putdata(data);im.save(out/f'ember-{name}-{suffix}.png',optimize=True)
for name in ['neutral','sport','combat','work','formal','barefoot']:
 sole=Image.new('L',(W,H));d=ImageDraw.Draw(sole)
 tread=Image.new('L',(W,H));t=ImageDraw.Draw(tread)
 if name=='sport':
  for y,span in [(81,48),(113,53),(145,51),(177,43),(209,34)]:
   t.polygon([(128-span,y),(119,y+9),(119,y+28),(131-span,y+22),(126-span,y+12)],fill=255)
   t.polygon([(137,y+9),(128+span,y),(130+span,y+12),(126+span,y+22),(137,y+28)],fill=255)
   t.polygon([(121,y+11),(128,y+5),(135,y+11),(135,y+29),(128,y+34),(121,y+29)],fill=255)
  for y in [265,299,333,365]:
   for x0,x1 in [(92,118),(138,163)]:t.polygon([(x0,y),(x1,y+4),(x1-2,y+23),(x0+2,y+20)],fill=255)
 elif name=='combat':
  # Widely separated heavy, offset angular lugs, open channels.
  for y in [67,109,153,196,274,318,359]:
   t.polygon([(69,y+5),(96,y),(112,y+14),(99,y+29),(67,y+25)],fill=255)
   t.polygon([(188,y+5),(162,y),(145,y+14),(156,y+29),(188,y+25)],fill=255)
   t.polygon([(110,y+8),(145,y+8),(143,y+25),(128,y+35),(112,y+25)],fill=240)
 elif name=='work':
  # Workwear ribbed blocks + square heel.
  for y in [70,98,126,154,182,210]:
   box(t,(73,y,114,y+16),4);box(t,(141,y,183,y+16),4);box(t,(121,y+5,135,y+19),3)
  for y in [278,309,340,371]:
   for x in [88,116,144]:box(t,(x,y,x+19,y+15),4)
 elif name in ['formal','neutral']:
  # Smooth forefoot rim with fine micro-sipes; separate heel contact.
  t.rounded_rectangle((81,60,176,224),radius=45,outline=255,width=9)
  for y in range(90,213,15):t.line((97,y,159,y+3),fill=160,width=3)
  box(t,(96,320,161,390),12,230)
  for y in [336,354,372]:t.line((101,y,156,y),fill=70,width=3)
 else:
  # Anatomical toe pads and sole contacts; no fabricated shoe tread.
  for x,y,rx,ry in [(86,72,18,24),(119,72,13,19),(143,84,11,16),(164,99,10,14),(180,116,8,11)]:
   d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
  d.ellipse((69,105,182,232),fill=255);d.polygon([(81,189),(166,201),(151,257),(145,293),(104,305),(99,256)],fill=255);d.ellipse((96,295,164,397),fill=255)
  d.ellipse((104,217,155,300),fill=0)
  tread=sole.filter(ImageFilter.GaussianBlur(2))
 if name!='barefoot':d.polygon(smooth_outline(SHOE_OUTLINES[name]),fill=255)
 sole=sole.filter(ImageFilter.GaussianBlur(2))
 emit(name,sole,tread)
 native=Path(__file__).resolve().parents[2]/'native-tester/fivemro_native_vfx_tester/ember/assets'
 for suffix in ['heat','scorch']:shutil.copyfile(out/f'ember-{name}-{suffix}.png',native/f'ember-{name}-{suffix}.png')
print('Twelve anatomical Ember V3 profile textures generated; historical V1/V2 art preserved.')
