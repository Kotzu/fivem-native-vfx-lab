from PIL import Image, ImageDraw, ImageChops, ImageFilter
from pathlib import Path
import math, random
OUT=Path(__file__).parent/'assets';OUT.mkdir(exist_ok=True)
R=random.Random(73611)
def clamp(v,a=0,b=1):return min(b,max(a,v))
def smooth(a,b,x):
 q=clamp((x-a)/(b-a));return q*q*(3-2*q)
def noise(w,h,scales,weights,seed):
 rng=random.Random(seed); out=[0.0]*(w*h)
 for s,weight in zip(scales,weights):
  im=Image.new('L',(s,max(2,round(s*h/w))));im.putdata([rng.randrange(256) for _ in range(im.width*im.height)])
  for i,v in enumerate(im.resize((w,h),Image.Resampling.BICUBIC).getdata()):out[i]+=weight*v/255
 return out
W,H=256,512
sole=Image.new('L',(W,H)); d=ImageDraw.Draw(sole)
d.rounded_rectangle((70,58,187,240),radius=50,fill=255);d.polygon([(90,165),(167,165),(162,301),(176,344),(171,381),(148,399),(103,394),(83,374),(81,328),(98,267)],fill=255)
sole=sole.filter(ImageFilter.GaussianBlur(2.4))
mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
for row,(y,span) in enumerate([(78,43),(111,50),(145,51),(180,43),(215,33),(278,35),(313,41),(349,37)]):
 for sign in (-1,1):
  x=128+sign*span
  d.polygon([(128+sign*9,y+7),(x,y+R.randint(-3,4)),(x+sign*R.randint(-2,3),y+17),(128+sign*11,y+25),(128+sign*8,y+18)],fill=255)
  if row in (1,3,5,7):d.line([(x-sign*4,y+2),(128+sign*18,y+13),(128+sign*15,y+25)],fill=48,width=2)
 d.rounded_rectangle((122,y+7,134,y+27),radius=3,fill=221)
mask=ImageChops.multiply(mask,sole)
outer=mask.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.7))
inner=mask.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.0))
halo=mask.filter(ImageFilter.GaussianBlur(18.5));near=mask.filter(ImageFilter.GaussianBlur(5));char=sole.filter(ImageFilter.GaussianBlur(8))
m=list(mask.getdata());o=list(outer.getdata());inn=list(inner.getdata());h=list(halo.getdata());n=list(near.getdata());s=list(sole.getdata());ch=list(char.getdata())
noise0=noise(W,H,[5,12,30,74,128],[.33,.25,.20,.14,.08],902);noise1=noise(W,H,[9,21,56],[.5,.3,.2],124)
heat=[];scorch=[]
for i in range(W*H):
 lum=noise0[i];crust=noise1[i];lug=m[i]/255;rim=clamp((o[i]-inn[i])/255)
 ember=smooth(.33,.67,lum)*(.34+.66*smooth(.28,.65,crust));hot=lug*(.26+.60*ember)+rim*(.31+.55*ember)
 alpha=clamp(.19*h[i]/255+.32*n[i]/255+.62*hot)
 if alpha<.003:heat.append((0,0,0,0))
 else:
  j=clamp(.15+.80*hot+.15*ember);heat.append((255,round(46+159*j),round(5+77*j*j),round(255*alpha)))
 charAlpha=clamp((.62*s[i]/255+.24*ch[i]/255)*(.78+.36*crust))
 scorch.append((round(23+32*lug*ember),round(14+13*lug*ember),round(12+4*lum),round(255*charAlpha)))
for name,data in [('ember-heat-v2',heat),('ember-scorch-v2',scorch)]:
 im=Image.new('RGBA',(W,H));im.putdata(data);im.save(OUT/(name+'.png'),optimize=True)
N=256;a=noise(N,N,[4,8,17,36,72],[.34,.26,.2,.13,.07],442);b=noise(N,N,[6,13,28,64],[.36,.29,.23,.12],882);smoke=[]
for y in range(N):
 for x in range(N):
  i=y*N+x;u=(x+.5)/N;v=(y+.5)/N;xx=(u-.5)*2;yy=(v-.5)*2;X=xx+(.5-b[i])*.43;Y=yy
  field=.86*math.exp(-((X+.19)**2/.25+(Y-.30)**2/.23))+.77*math.exp(-((X-.14)**2/.34+(Y+.07)**2/.32))+.74*math.exp(-((X+.12)**2/.34+(Y+.44)**2/.20))
  envelope=(1-smooth(.70,1.0,abs(xx)))*(1-smooth(.72,1.0,abs(yy)))
  density=clamp((field-.13)*(.26+1.32*a[i])*(.55+.45*smooth(.24,.62,b[i])))*envelope
  flame=smooth(.09,.87,density)*(.52+.48*v)
  smoke.append((round(123+132*flame),round(43+95*flame),round(18+29*flame),round(255*clamp(density*.74))))
im=Image.new('RGBA',(N,N));im.putdata(smoke);im.save(OUT/'ember-smoke-v2.png',optimize=True)
N=64;pixels=[]
for y in range(N):
 for x in range(N):
  r=math.hypot((x+.5-N/2)/(N/2),(y+.5-N/2)/(N/2));a=math.exp(-r*r*5.7)*(1-smooth(.62,1,r));h=math.exp(-r*r*20)
  pixels.append((255,round(97+124*h),round(14+102*h),round(a*255)))
im=Image.new('RGBA',(N,N));im.putdata(pixels);im.save(OUT/'ember-spark-v2.png',optimize=True)
