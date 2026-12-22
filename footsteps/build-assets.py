from PIL import Image, ImageDraw, ImageFilter
import random, math, struct, json, io
from pathlib import Path
out=Path(__file__).parent/'assets';out.mkdir(exist_ok=True)
W,H=256,512
S=2
def shape(poly):
    im=Image.new('L',(W*S,H*S));d=ImageDraw.Draw(im);d.polygon([(int(x*S),int(y*S))for x,y in poly],fill=255);return im
# Toe at top, compact heel at bottom. Original boot-tread shapes; no branding.
outline=[(93,64),(124,50),(151,54),(173,67),(185,90),(187,139),(174,184),(162,222),(160,248),(170,281),(173,324),(167,373),(148,393),(107,398),(87,382),(79,353),(81,313),(94,269),(86,224),(73,186),(67,138),(72,91)]
sole=shape(outline).filter(ImageFilter.GaussianBlur(2*S))
mask=Image.new('L',(W*S,H*S));d=ImageDraw.Draw(mask)
def lug(poly):d.polygon([(x*S,y*S)for x,y in poly],fill=255)
for iy,(y,span) in enumerate([(81,48),(113,53),(145,51),(177,43),(209,34)]):
    x=128-span
    lug([(x,y),(119,y+9),(119,y+28),(x+3,y+22),(x-2,y+12)])
    lug([(137,y+9),(128+span,y),(130+span,y+12),(126+span,y+22),(137,y+28)])
    lug([(121,y+11),(128,y+5),(135,y+11),(135,y+29),(128,y+34),(121,y+29)])
for y in [265,299,333,365]:
    for x0,x1 in [(92,118),(138,163)]:
        lug([(x0,y),(x1,y+4),(x1-2,y+23),(x0+2,y+20)])
    lug([(121,y+5),(135,y+5),(135,y+21),(121,y+21)])
# Keep lugs inside outline.
from PIL import ImageChops
mask=ImageChops.multiply(mask,sole)
mask=mask.resize((W,H),Image.Resampling.LANCZOS);sole=sole.resize((W,H),Image.Resampling.LANCZOS)
rng=random.Random(310)
# Subtle imperfect smouldering detail, wide smooth halo and clear sole pattern.
broad=mask.filter(ImageFilter.GaussianBlur(16));hot=mask.filter(ImageFilter.GaussianBlur(4.5));edge=mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
dark=sole.filter(ImageFilter.GaussianBlur(9))
a=mask.load();b=broad.load();h=hot.load();e=edge.load();s=sole.load();z=dark.load()
heat=Image.new('RGBA',(W,H));scorch=Image.new('RGBA',(W,H));hp=heat.load();sp=scorch.load()
for y in range(H):
 for x in range(W):
    a0=a[x,y]/255; a1=h[x,y]/255; a2=b[x,y]/255; a3=e[x,y]/255
    n=(.85+.15*math.sin(x*.17+y*.09))*(.92+.08*rng.random())
    # bright amber core, burnt red falloff; outer colour remains saturated not white.
    rgb=(255,int(42+158*a0*n+30*a3),int(7+60*a0*n))
    alpha=min(1,.17*a2+.43*a1+.80*a3+.25*a0)
    hp[x,y]=(*rgb,int(255*alpha))
    # black coal silhouette with patterned warm residual ember
    sv=s[x,y]/255;dv=z[x,y]/255
    sp[x,y]=(int(25+56*a0*n),int(15+14*a0*n),int(13+3*a0),int(205*max(.40*dv,.75*sv,.87*a3)))
heat.save(out/'heat.png',optimize=True);scorch.save(out/'scorch.png',optimize=True)
# Procedural asphalt reference, tiled (original) without GTA assets.
N=512; rng=random.Random(88); noise=Image.new('L',(N,N));noise.putdata([rng.randrange(256) for _ in range(N*N)])
fine=noise.filter(ImageFilter.GaussianBlur(.35));coarse=noise.filter(ImageFilter.GaussianBlur(7))
f=fine.load();c=coarse.load();asphalt=Image.new('RGB',(N,N));ap=asphalt.load()
for y in range(N):
 for x in range(N):
    g=int(28+f[x,y]*.17+(c[x,y]-128)*.23);ap[x,y]=(g+2,g+2,g+3)
asphalt.save(out/'asphalt.jpg',quality=91)
# GLB plane assets using the exact same public PNGs. The browser only wraps the image
# into geometries; native game uses the raw PNGs and the same quad math.
buf=bytearray();views=[];access=[];meshes=[];mats=[];images=[];textures=[];nodes=[]
def view(data,target=None):
    while len(buf)%4:buf.append(0)
    i=len(views);v={'buffer':0,'byteOffset':len(buf),'byteLength':len(data)}
    if target:v['target']=target
    views.append(v);buf.extend(data);return i
def acc(data,fmt,typ,count,components,target,lo=None,hi=None):
    i=len(access);v={'bufferView':view(struct.pack('<' +fmt*len(data),*data),target),'componentType':5126 if fmt=='f'else 5123,'count':count,'type':typ}
    if lo is not None:v.update(min=lo,max=hi)
    access.append(v);return i
for name,tex,mime,uv,norm in [('Asphalt','asphalt.jpg','image/jpeg',24,True),('Scorch','scorch.png','image/png',1,False),('Heat','heat.png','image/png',1,False)]:
    idx=len(images);images.append({'bufferView':view((out/tex).read_bytes()),'mimeType':mime});textures.append({'source':idx,'sampler':0 if norm else 1})
    mat={'name':name,'pbrMetallicRoughness':{'baseColorTexture':{'index':idx},'metallicFactor':0,'roughnessFactor':.99},'doubleSided':True}
    if not norm:mat.update(alphaMode='BLEND',extensions={'KHR_materials_unlit':{}})
    else:mat.update(extensions={'KHR_materials_unlit':{}})
    mats.append(mat)
    size=24 if norm else .5
    p=[-size,0,-size,size,0,-size,size,0,size,-size,0,size]
    P=acc(p,'f','VEC3',4,3,34962,[-size,0,-size],[size,0,size]);U=acc([0,uv,uv,uv,uv,0,0,0],'f','VEC2',4,2,34962);I=acc([0,2,1,0,3,2],'H','SCALAR',6,1,34963)
    meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':P,'TEXCOORD_0':U},'indices':I,'material':idx}]});nodes.append({'mesh':idx,'name':name})
j={'asset':{'version':'2.0','generator':'FiveM.ro original procedural tread textures'},'extensionsUsed':['KHR_materials_unlit'],'scene':0,'scenes':[{'nodes':[0,1,2]}],'nodes':nodes,'meshes':meshes,'materials':mats,'textures':textures,'images':images,'samplers':[{'wrapS':10497,'wrapT':10497,'magFilter':9729,'minFilter':9987},{'wrapS':33071,'wrapT':33071,'magFilter':9729,'minFilter':9729}],'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(buf)}]}
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf+=b'\0'*(-len(buf)%4)
(out/'trail-scene.glb').write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf)
print('Original tread textures and GLB:',[(x.name,x.stat().st_size)for x in out.iterdir()])
