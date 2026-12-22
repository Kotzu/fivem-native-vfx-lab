from PIL import Image,ImageDraw
from pathlib import Path
import math,json
import sys
root=Path(sys.argv[1])
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
for folder in sorted(root.iterdir()):
    if not folder.is_dir():continue
    dest=folder.name
    sprites={p.stem:Image.open(p).convert('RGBA') for p in folder.glob('*.png')}
    rows=json.loads((folder/'frames.json').read_text())
    W,H=560,300
    bg=Image.new('RGBA',(W,H),(58,67,67,255))
    # neutral presentation gradient, not part of particle effect
    d=ImageDraw.Draw(bg)
    for y in range(H):
        f=y/H
        d.line((0,y,W,y),fill=(int(49+17*f),int(58+14*f),int(59+10*f),255))
    # Scale each thumbnail to the visible particle envelope; no size claims on cards.
    visible=[r for r in rows if r[9]>.08 and r[15] in sprites]
    left=min(r[0]-max(r[3],r[4])*.5 for r in visible)
    right=max(r[0]+max(r[3],r[4])*.5 for r in visible)
    bottom=min(r[2]-max(r[3],r[4])*.5 for r in visible)
    top=max(r[2]+max(r[3],r[4])*.5 for r in visible)
    pix=min(W*.79/max(.25,right-left),H*.84/max(.25,top-bottom),300)
    cx=(left+right)*.5;cz=(bottom+top)*.5
    xmid=W/2;ymid=H/2
    # Ground reference line if it is in view.
    ground=round(ymid+cz*pix)
    if 0<=ground<H:d.line((0,ground,W,ground),fill=(67,82,76,255),width=1)
    for row in sorted(rows,key=lambda r:-r[1]):
        x,y,z,sw,sh,rot,r,g,b,a=row[:10]
        if a<.005 or not row[15] or row[15] not in sprites:continue
        sprite=sprites[row[15]]
        # account for texture atlases when present
        frame,cols,rr=row[10:13];cols=max(1,int(cols));rr=max(1,int(rr));frame=max(0,int(frame))
        if cols>1 or rr>1:
            w,h=sprite.size; i=frame%(cols*rr);sprite=sprite.crop((i%cols*w//cols,i//cols*h//rr,(i%cols+1)*w//cols,(i//cols+1)*h//rr))
        l=sprite.getchannel('R')
        c=Image.merge('RGBA',(l.point(lambda p:p*r),l.point(lambda p:p*g),l.point(lambda p:p*b),sprite.getchannel('A').point(lambda p:p*a)))
        if row[13]:c=c.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if row[14]:c=c.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        c=c.resize((max(1,round(sw*pix)),max(1,round(sh*pix))),Image.Resampling.BICUBIC)
        c=c.rotate(-rot,resample=Image.Resampling.BICUBIC,expand=True)
        bg.alpha_composite(c,(round(xmid+(x-cx)*pix-c.width/2),round(ymid-(z-cz)*pix-c.height/2)))
    bg.convert('RGB').save(out/(dest+'.webp'),quality=88)
