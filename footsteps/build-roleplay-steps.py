"""Author original right-sole transfer masks for Blood, Mud, Wet, Poison, Smoke and Gold.

Vector outlines use the existing Ember sole proportions. They are new surface
marks, not hue-shifted glowing Ember textures. No game assets are extracted.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import shutil

root=Path(__file__).resolve().parent
out=root/'styles-assets';out.mkdir(exist_ok=True)
W,H=256,512
class ScaledDraw:
    def __init__(self,image,scale):self.draw=ImageDraw.Draw(image);self.scale=scale
    def coords(self,values):return tuple(v*self.scale for v in values)
    def polygon(self,points,**kwargs):self.draw.polygon([self.coords(p) for p in points],**kwargs)
    def ellipse(self,box,**kwargs):self.draw.ellipse(self.coords(box),**kwargs)
    def rounded_rectangle(self,box,radius,**kwargs):
        if 'width' in kwargs:kwargs['width']=round(kwargs['width']*self.scale)
        self.draw.rounded_rectangle(self.coords(box),radius*self.scale,**kwargs)
    def line(self,points,**kwargs):
        if 'width' in kwargs:kwargs['width']=round(kwargs['width']*self.scale)
        self.draw.line(self.coords(points),**kwargs)

def smooth_outline(points):
    curve=[]
    for i,p1 in enumerate(points):
        p0=points[i-1];p2=points[(i+1)%len(points)];p3=points[(i+2)%len(points)]
        for t in np.linspace(0,1,16,endpoint=False):
            curve.append(tuple(.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t*t*t) for k in [0,1]))
    return curve

def masks(profile,refined=False):
    scale=4 if refined else 1
    sole=Image.new('L',(W*scale,H*scale));tread=Image.new('L',(W*scale,H*scale))
    d=ScaledDraw(sole,scale);t=ScaledDraw(tread,scale)
    def box(draw,b,r=5,fill=255):draw.rounded_rectangle(b,r,fill=fill)
    if profile=='sport':
        d.polygon([(93,64),(124,50),(151,54),(173,67),(185,90),(187,139),(174,184),(162,222),(160,248),(170,281),(173,324),(167,373),(148,393),(107,398),(87,382),(79,353),(81,313),(94,269),(86,224),(73,186),(67,138),(72,91)],fill=255)
        for y,span in [(81,48),(113,53),(145,51),(177,43),(209,34)]:
            t.polygon([(128-span,y),(119,y+9),(119,y+28),(131-span,y+22),(126-span,y+12)],fill=255)
            t.polygon([(137,y+9),(128+span,y),(130+span,y+12),(126+span,y+22),(137,y+28)],fill=255)
            t.polygon([(121,y+11),(128,y+5),(135,y+11),(135,y+29),(128,y+34),(121,y+29)],fill=255)
        for y in [265,299,333,365]:
            for x0,x1 in [(92,118),(138,163)]:t.polygon([(x0,y),(x1,y+4),(x1-2,y+23),(x0+2,y+20)],fill=255)
    elif profile=='combat':
        box(d,(61,51,195,245),44);box(d,(75,210,181,397),25)
        for y in [67,109,153,196,274,318,359]:
            t.polygon([(69,y+5),(96,y),(112,y+14),(99,y+29),(67,y+25)],fill=255)
            t.polygon([(188,y+5),(162,y),(145,y+14),(156,y+29),(188,y+25)],fill=255)
            t.polygon([(110,y+8),(145,y+8),(143,y+25),(128,y+35),(112,y+25)],fill=240)
    elif profile=='work':
        box(d,(64,54,192,247),40);box(d,(81,218,175,397),25)
        for y in [70,98,126,154,182,210]:
            box(t,(73,y,114,y+16),4);box(t,(141,y,183,y+16),4);box(t,(121,y+5,135,y+19),3)
        for y in [278,309,340,371]:
            for x in [88,116,144]:box(t,(x,y,x+19,y+15),4)
    elif profile=='barefoot':
        if refined:
            d.polygon(smooth_outline([(75,121),(93,108),(119,111),(146,123),(170,140),(179,164),(174,189),(159,217),(149,244),(148,274),(152,307),(163,333),(163,361),(151,385),(130,395),(110,388),(98,371),(97,350),(103,325),(107,304),(104,283),(105,263),(113,240),(111,222),(99,211),(83,199),(73,179),(69,151)]),fill=255)
            for x,y,rx,ry in [(86,75,18,24),(119,77,13,20),(143,90,11,17),(163,106,10,15),(179,124,8,12)]:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
        else:
            for x,y,rx,ry in [(86,72,18,24),(119,72,13,19),(143,84,11,16),(164,99,10,14),(180,116,8,11)]:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
            d.ellipse((69,105,182,232),fill=255);d.polygon([(81,189),(166,201),(151,257),(145,293),(104,305),(99,256)],fill=255);d.ellipse((96,295,164,397),fill=255);d.ellipse((104,217,155,300),fill=0)
        tread=sole.copy()
    else:
        d.rounded_rectangle((76,53,181,225),radius=50,fill=255);d.polygon([(84,178),(170,178),(156,270),(161,300),(96,300),(100,259)],fill=255);box(d,(91,315,166,395),16)
        t.rounded_rectangle((81,60,176,224),radius=45,outline=255,width=9)
        for y in range(90,213,15):t.line((97,y,159,y+3),fill=160,width=3)
        box(t,(96,320,161,390),12,230)
    if refined:
        sole=sole.resize((512,1024),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.65))
        tread=tread.resize((512,1024),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.55))
    else:
        sole=sole.filter(ImageFilter.GaussianBlur(.7));tread=tread.filter(ImageFilter.GaussianBlur(.55))
    return np.asarray(sole,dtype=float)/255,np.asarray(tread,dtype=float)/255

def noise(rng,width,height):
    a=rng.integers(0,256,(height,width),dtype=np.uint8)
    return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BICUBIC),dtype=float)/255

def refined_transfer(profile,kind,variant,seed):
    sole,tread=masks(profile,refined=True);tread*=sole
    h,w=sole.shape;rng=np.random.default_rng(seed)
    def field(width,height):
        a=rng.integers(30,226,(height,width),dtype=np.uint8)
        return np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(2)),dtype=float)/255
    broad=field(6,12);detail=field(18,36)
    y,x=np.mgrid[0:h,0:w]/2
    heel=np.exp(-(((x-130)/34)**2+((y-348)/46)**2))
    ball=np.exp(-(((x-123)/58)**2+((y-164)/55)**2))
    lateral=np.exp(-(((x-142)/22)**2+((y-266)/72)**2))
    pressure=np.clip(.53+.26*broad+.13*heel+.11*ball+.05*lateral,0,1)
    if profile=='barefoot':
        contact=sole*pressure*(.85+.15*detail)
        # Soft pressure creases are shallow, continuous changes in deposition.
        crease=np.exp(-((y-(208+.0025*(x-120)**2))/2.7)**2)*ball
        contact*=1-.09*crease
    else:
        # Visible sole envelope and toe cap; tread is an interior detail.
        toe=np.exp(-((y-78)/32)**2)
        contact=sole*np.clip(.47+.43*tread+.11*toe+.05*heel,0,1)*pressure
    extras=Image.new('L',(w*2,h*2));ed=ImageDraw.Draw(extras)
    for j in range(3 if kind=='blood' else 5):
        sx,sy=[(59,201),(197,277),(83,377),(181,177),(75,282)][j]
        sx+=rng.uniform(-4,4);sy+=rng.uniform(-6,6);radius=rng.uniform(.9,1.8)
        ed.ellipse(((sx-radius)*4,(sy-radius)*4,(sx+radius)*4,(sy+radius)*4),fill=int(rng.integers(50,110)))
    specks=np.asarray(extras.resize((w,h),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.55)),dtype=float)/255
    density=np.clip(contact+.30*specks,0,1)
    if kind=='blood':
        alpha=density*.94
        rgb=np.stack([111+24*broad,13+9*detail,17+10*broad],axis=-1)
    elif kind=='mud':
        alpha=density*.88
        rgb=np.stack([93+31*broad+5*detail,62+23*broad+4*detail,37+17*broad+3*detail],axis=-1)
    elif kind=='wet':
        alpha=density*.46
        rgb=np.stack([10+5*broad,17+7*broad,21+8*broad],axis=-1)
    elif kind=='poison':
        alpha=density*.87
        rgb=np.stack([22+30*broad,132+85*detail,20+36*broad],axis=-1)
    elif kind=='smoke':
        alpha=density*.88
        rgb=np.stack([12+17*broad,14+18*broad,16+20*broad],axis=-1)
    else:
        metallic=.55+.45*np.sin(y*.025+broad*2.0)**2
        alpha=density*.93
        rgb=np.stack([185+70*metallic,107+93*metallic,20+43*metallic],axis=-1)
    # Keep color under transparent texels to avoid dark bilinear fringes.
    pixels=np.dstack([rgb,np.clip(alpha,0,1)*255]).astype(np.uint8)
    Image.fromarray(pixels).save(out/f'{kind}-{profile}-{variant}.png',optimize=True)

for pi,profile in enumerate(['neutral','sport','combat','work','formal','barefoot']):
    for ki,kind in enumerate(['blood','mud','wet','poison','smoke','gold']):
        for variant in [0,1]:refined_transfer(profile,kind,variant,5911+pi*151+ki*37+variant*13)

# Original soft smoke, viscous bubble and gilded flake sprites.
N=128;yy,xx=np.mgrid[-1:1:complex(N),-1:1:complex(N)];rr=np.hypot(xx,yy)
rng=np.random.default_rng(907)
cloud=np.asarray(Image.fromarray(rng.integers(0,256,(12,12),dtype=np.uint8)).resize((N,N),Image.Resampling.BICUBIC),float)/255
for name in ['rp-smoke','rp-slime-bubble','rp-gold-flake']:
    if name=='rp-smoke':
        alpha=np.clip(1-rr,0,1)**1.55*(.45+.55*cloud);rgb=np.stack([103+22*cloud,108+22*cloud,114+22*cloud],axis=-1)
    elif name=='rp-slime-bubble':
        alpha=np.clip(np.exp(-((rr-.58)/.065)**2)*.56+np.exp(-rr*rr*4)*.10+np.exp(-((xx+.2)**2+(yy+.22)**2)/.008)*.5,0,1)
        rgb=np.stack([30+50*cloud,174+75*cloud,35+52*cloud],axis=-1)
    else:
        diamond=np.clip(1-(np.abs(xx)*1.5+np.abs(yy)*.85),0,1)
        alpha=np.clip(diamond*2,0,1)**1.3
        rgb=np.stack([245+10*cloud,176+67*cloud,46+100*cloud],axis=-1)
    rgba=np.dstack([rgb,alpha*255]).astype(np.uint8);rgba[rgba[:,:,3]<2]=0
    Image.fromarray(rgba).save(out/(name+'.png'),optimize=True)

# Soft-edged blood/tissue film and irregular residue fragments for the lift phase.
sy,sx=np.mgrid[0:1:complex(256),-1:1:complex(128)]
film=np.clip(1-np.abs(sx),0,1)**1.4*(.78+.22*np.sin(sy*22+sx*2)**2)
vein=np.exp(-((sx-.23*np.sin(sy*8))/.10)**2)
rgba=np.dstack([124+43*vein,17+39*vein,24+28*vein,film*220]).astype(np.uint8)
Image.fromarray(rgba).save(out/'rp-blood-film.png',optimize=True)
fragment=np.clip(1-((sx+.12*np.sin(sy*9))**2+(sy*2-1)**2),0,1)**.7
skin=np.exp(-((sx+.15)**2+(sy-.42)**2)/.08)
rgba=np.dstack([125+65*skin,24+83*skin,29+54*skin,fragment*230]).astype(np.uint8)
Image.fromarray(rgba).save(out/'rp-blood-fragment.png',optimize=True)

# Keep the actual resource runnable directly from the repository as well as ZIP.
native=root.parent/'native-tester/fivemro_native_vfx_tester/ember'
for directory in [out,native/'assets']:
    for old in directory.glob('snow-*.png'):old.unlink()
for p in out.glob('*.png'):shutil.copyfile(p,native/'assets'/p.name)
shutil.copyfile(root/'styles.js',native/'styles.js')
shutil.copyfile(root/'blood-peel.js',native/'blood-peel.js')
shutil.copyfile(root/'v3/trail-core.js',native/'trail-core.js')
print('72 refined surface marks, five sprites and shared native modules written.')
