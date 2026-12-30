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
def masks(profile):
    sole=Image.new('L',(W,H));tread=Image.new('L',(W,H))
    d=ImageDraw.Draw(sole);t=ImageDraw.Draw(tread)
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
        for x,y,rx,ry in [(86,72,18,24),(119,72,13,19),(143,84,11,16),(164,99,10,14),(180,116,8,11)]:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
        d.ellipse((69,105,182,232),fill=255);d.polygon([(81,189),(166,201),(151,257),(145,293),(104,305),(99,256)],fill=255);d.ellipse((96,295,164,397),fill=255);d.ellipse((104,217,155,300),fill=0)
        tread=sole.copy()
    else:
        d.rounded_rectangle((76,53,181,225),radius=50,fill=255);d.polygon([(84,178),(170,178),(156,270),(161,300),(96,300),(100,259)],fill=255);box(d,(91,315,166,395),16)
        t.rounded_rectangle((81,60,176,224),radius=45,outline=255,width=9)
        for y in range(90,213,15):t.line((97,y,159,y+3),fill=160,width=3)
        box(t,(96,320,161,390),12,230)
    return np.asarray(sole.filter(ImageFilter.GaussianBlur(.7)),dtype=float)/255,np.asarray(tread.filter(ImageFilter.GaussianBlur(.55)),dtype=float)/255

def noise(rng,width,height):
    a=rng.integers(0,256,(height,width),dtype=np.uint8)
    return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BICUBIC),dtype=float)/255

for pi,profile in enumerate(['neutral','sport','combat','work','formal','barefoot']):
    sole,tread=masks(profile);tread*=sole
    for ki,kind in enumerate(['blood','mud','wet','poison','smoke','gold']):
        for variant in [0,1]:
            rng=np.random.default_rng(5911+pi*151+ki*37+variant*13)
            grain=rng.random((H,W));broad=noise(rng,10,20);medium=noise(rng,45,90)
            pressure=np.clip(.15+.45*broad+.6*medium,0,1)
            contact=(.17*sole+.83*tread)*pressure
            extras=Image.new('L',(W,H));ed=ImageDraw.Draw(extras)
            for j in range(10 if kind=='blood' else 24):
                x=int(rng.integers(48,208));y=int(rng.integers(60,410));radius=float(rng.uniform(.6,2.4 if kind=='blood' else 1.8))
                if sole[y,x]>.1:continue
                ed.ellipse((x-radius,y-radius,x+radius,y+radius),fill=int(rng.integers(50,150)))
            specks=np.asarray(extras,dtype=float)/255
            if kind=='blood':
                density=np.clip(contact*(.75+.55*medium)+.48*specks,0,1)
                alpha=np.clip(density*.93*(.62+.38*(grain>.15)),0,1)
                rgb=np.stack([94+46*broad,8+14*medium,12+12*broad],axis=-1)
            elif kind=='mud':
                density=np.clip(.14*sole+contact*.94+.5*specks,0,1)
                alpha=density*.83*(.64+.36*(grain>.22))
                rgb=np.stack([77+48*broad+16*grain,52+34*broad+10*grain,31+22*broad+8*grain],axis=-1)
            elif kind=='wet':
                density=np.clip(.35*sole+.8*contact,0,1)
                alpha=density*.47*(.84+.16*medium)
                rgb=np.stack([10+5*broad,17+7*broad,21+8*broad],axis=-1)
            elif kind=='poison':
                density=np.clip(.23*sole+.91*contact+.5*specks,0,1)
                alpha=density*.83*(.78+.22*medium)
                rgb=np.stack([20+37*broad,113+105*medium,17+33*broad],axis=-1)
            elif kind=='smoke':
                density=np.clip(.28*sole+.95*contact+.5*specks,0,1)
                alpha=density*.85*(.68+.32*(grain>.2))
                rgb=np.stack([14+22*broad,15+23*broad,17+24*broad],axis=-1)
            else:
                density=np.clip(.12*sole+.96*contact+.2*specks,0,1)
                alpha=density*.9
                metallic=.55+.45*np.sin(np.indices((H,W))[0]*.052+broad*3.1)**2
                rgb=np.stack([183+72*metallic,102+99*metallic,17+46*metallic],axis=-1)
            pixels=np.dstack([rgb,np.clip(alpha,0,1)*255]).astype(np.uint8)
            pixels[pixels[:,:,3]<2]=0
            Image.fromarray(pixels).save(out/f'{kind}-{profile}-{variant}.png',optimize=True)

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

# Keep the actual resource runnable directly from the repository as well as ZIP.
native=root.parent/'native-tester/fivemro_native_vfx_tester/ember'
for directory in [out,native/'assets']:
    for old in directory.glob('snow-*.png'):old.unlink()
for p in out.glob('*.png'):shutil.copyfile(p,native/'assets'/p.name)
shutil.copyfile(root/'styles.js',native/'styles.js')
shutil.copyfile(root/'v3/trail-core.js',native/'trail-core.js')
print('72 original surface marks, three sprites and shared native modules written.')
