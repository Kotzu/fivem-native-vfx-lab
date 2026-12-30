"""Author original alpha textures for the shared Kinetic Resonance graph."""
from pathlib import Path
from PIL import Image,ImageFilter,ImageDraw
import numpy as np
import importlib.util,shutil
root=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('transfers',root/'build-roleplay-steps.py')
transfers=importlib.util.module_from_spec(spec);spec.loader.exec_module(transfers)
out=root/'styles-assets'
gold=np.array([255,195,65]);cyan=np.array([65,225,255])
for profile in ['neutral','sport','combat','work','formal','barefoot']:
    sole,tread=transfers.masks(profile,refined=True)
    if profile!='barefoot':
        pattern=Image.new('L',(1024,2048));d=transfers.ScaledDraw(pattern,4)
        rows=[(110,52),(149,57),(188,54),(227,39)]
        if profile in ['formal','neutral']:rows=[(111,38),(137,44),(163,43),(189,39),(215,30)]
        for cy,half in rows:
            thick=8 if profile=='formal' else 12
            # Apex has smaller Y: every chevron points towards the toe, never the heel.
            d.polygon([(128-half,cy+6),(128,cy-12),(128+half,cy+6),(128+half-3,cy+6+thick),(128,cy-12+thick),(131-half,cy+6+thick)],fill=255)
        for cy in [316,350,384]:
            d.polygon([(99,cy+5),(134,cy-5),(167,cy+5),(164,cy+17),(134,cy+7),(102,cy+17)],fill=230)
        tread=np.asarray(pattern.resize((512,1024),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.55)),float)/255
    tread*=sole
    y,x=np.mgrid[0:1024,0:512]
    soft=np.asarray(Image.fromarray((sole*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.2)),float)/255
    for variation in [0,1]:
        mix=np.clip(.5+.43*np.sin(y*.007+x*.008+variation*1.1),0,1)
        rgb=gold[None,None,:]*(1-mix[:,:,None])+cyan[None,None,:]*mix[:,:,None]
        pressure=.83+.17*np.sin(y*.023+x*.019+variation)**2
        density=.26*soft+.72*tread
        if profile!='barefoot':
            # A real illuminated toe cap, not an empty dark tip above the lugs.
            cap=sole*np.clip((208-y)/56,0,1)*.92
            density=np.maximum(density,cap)
        alpha=np.clip(density*pressure,0,1)*255
        Image.fromarray(np.dstack([rgb,alpha]).astype('uint8')).save(out/f'kinetic-{profile}-{variation}.png',optimize=True)
for name,n in [('kr-mist',256),('kr-filament',128),('kr-spark',64),('kr-contact',256)]:
    y,x=np.mgrid[-1:1:complex(n),-1:1:complex(n)]
    r=x*x+y*y
    if name=='kr-mist':
        flow=.70+.30*np.sin(x*5+np.sin(y*4)*1.8)**2
        strand=np.exp(-((x-.28*np.sin(y*4.6))/.21)**2-y*y*1.6)
        second=np.exp(-((x+.40+.18*np.sin(y*5+1))/.19)**2-y*y*2.4)
        alpha=np.clip(.28*np.exp(-r*3.4)*flow+.72*strand+.24*second,0,1)*np.clip(1-r,0,1)**.8
    elif name=='kr-filament':alpha=np.exp(-x*x*15)*np.sin((y+1)*np.pi/2)**.6
    elif name=='kr-spark':alpha=np.clip(np.exp(-r*19)+.13*np.exp(-x*x*180-y*y*4),0,1)*np.clip(1-r,0,1)
    else:alpha=np.exp(-r*4.5)*np.clip(1-r,0,1)**1.5
    rgb=np.ones((n,n,3))*255
    Image.fromarray(np.dstack([rgb,alpha*255]).astype('uint8')).save(out/(name+'.png'),optimize=True)
native=root.parent/'native-tester/fivemro_native_vfx_tester/ember'
for p in [*out.glob('kinetic-*.png'),*out.glob('kr-*.png')]:shutil.copyfile(p,native/'assets'/p.name)
shutil.copyfile(root/'kinetic.js',native/'kinetic.js')
print('12 anatomical kinetic soles, four sprites and identical native graph written')
