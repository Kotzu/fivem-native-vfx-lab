"""Check actual authored PNG alpha, independently of quad and UV landmarks."""
from pathlib import Path
from PIL import Image
import numpy as np

root=Path(__file__).resolve().parents[1]
profiles=['neutral','sport','combat','work','formal']

def metrics(image):
    a=np.asarray(image.convert('RGBA').resize((256,512)),float)[:,:,3]
    mask=a>max(8,a.max()*.12)
    def edges(y):
        row=np.mean(mask[y-2:y+3],axis=0)>.6
        spans=np.flatnonzero(np.diff(np.r_[False,row,False])).reshape(-1,2)
        lo,hi=max(spans,key=lambda s:s[1]-s[0]);return lo,hi-1
    ball=np.median([edges(y) for y in [145,160,175]],axis=0)
    arch=np.median([edges(y) for y in [250,265,280]],axis=0)
    medial=arch[0]-ball[0];lateral=ball[1]-arch[1]
    difference=np.count_nonzero(mask!=mask[:,::-1])/np.count_nonzero(mask|mask[:,::-1])
    return medial-lateral,difference

if __name__=='__main__':
    cases=0
    for kind in ['blood','mud','wet','poison','smoke','gold','kinetic','ember']:
        for profile in profiles:
            for variation in ([0] if kind=='ember' else [0,1]):
                path=root/'v3/assets'/f'ember-{profile}-scorch.png' if kind=='ember' else root/'styles-assets'/f'{kind}-{profile}-{variation}.png'
                image=Image.open(path)
                indent,difference=metrics(image)
                assert indent>=12,(path.name,'medial arch must indent more than the lateral edge',indent)
                assert difference>.15,(path.name,'actual left and right silhouettes must differ',difference)
                cases+=1
    # The five real toe pads, including the medial hallux, must exist in the image.
    for kind in ['blood','mud','wet','poison','smoke','gold']:
        a=np.asarray(Image.open(root/'styles-assets'/f'{kind}-barefoot-0.png'))[:,:,3]
        assert all(a[int(y*2),int(x*2)]>35 for x,y in [(86,75),(119,77),(143,90),(163,106),(179,124)])
    print(f'PASS {cases} actual shoe PNGs: medial arch, lateral edge, >15% mirrored silhouette difference; barefoot toe pads present')
