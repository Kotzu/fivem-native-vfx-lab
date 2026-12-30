from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
root=Path(__file__).resolve().parents[1]
checks=0
for profile in ['neutral','sport','combat','work','formal']:
 for variant in [0,1]:
  p=root/'styles-assets'/f'kinetic-{profile}-{variant}.png'
  a=np.asarray(Image.open(p).resize((256,512)),float)[:,:,3]
  inner=np.asarray(Image.fromarray((a>30).astype('uint8')*255).filter(ImageFilter.MinFilter(7)))>128
  toe=inner.copy();toe[:57]=False;toe[87:]=False
  assert np.median(a[toe])>170,(p.name,'toe cap is dim')
  assert (a[toe]>140).mean()>.65,(p.name,'toe cap must form a visible surface')
  cy=110 if profile not in ['neutral','formal'] else 111
  x=169 if profile not in ['neutral','formal'] else 158
  def peak(x):
   rows=np.flatnonzero(np.mean(a[cy-17:cy+24,x-1:x+2],axis=1)>145)
   assert len(rows),(p.name,'missing lug',x)
   return int(rows[0])+cy-17
  assert peak(128)+7<peak(x),(p.name,'chevron apex must point toward the toe, image-top')
  checks+=1
print(f'PASS {checks} actual Kinetic textures: forward chevrons and bright complete toe cap')
