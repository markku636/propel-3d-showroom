# packs each scene's pictures into JSON of base64 WebP, so they load the same way as bike.json. python3 packs.py [place]
# <place>full.ppm is 16384 wide: scene-*.json gets it at half size (everyone), far-*.json the river/sea/valley half at full size (big screens, fetched afterwards)
import json,base64,io,sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
def b(im,q,**k):f=io.BytesIO();im.save(f,'WEBP',quality=q,method=6,**k);return base64.b64encode(f.getvalue()).decode()
tile=lambda k:Image.open(f'/tmp/sc/t_{k}.ppm')
pl=b(Image.frombytes('RGBA',(2048,768),open('/tmp/sc/plants.raw','rb').read()),72,alpha_quality=80)
for n,t in (('mountain','ag'),('coast','csg'),('city','p')):
    if len(sys.argv)>1 and n not in sys.argv[1:]:continue
    F=Image.open(f'/tmp/sc/{n}full.ppm' if n!='city' else '/tmp/sc/cityriver.ppm')   # city: run river.py first
    F=F.convert('RGB');W,H=F.size;im=F.resize((W//2,H//2),Image.LANCZOS);w,h=im.size;o={'pano':[b(im.crop((0,0,w//2,h)),80),b(im.crop((w//2,0,w,h)),80)],'plants':pl}
    for k in t:o[k]=b(tile(k),68)
    s=json.dumps(o);open(f'/root/work/bike/site/scene-{n}.json','w').write(s);r=json.dumps({'far':[b(F.crop((W//4,0,W//2,H)),74),b(F.crop((W//2,0,W*3//4,H)),74)]});open(f'/root/work/bike/site/far-{n}.json','w').write(r)
    print(n,W,H,len(s)//1000,'KB, far',len(r)//1000,'KB')
