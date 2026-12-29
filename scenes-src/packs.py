# packs each scene's pictures into one JSON of base64 WebP, so it loads the same way as bike.json
import json,base64,io,sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
def b(im,q,**k):f=io.BytesIO();im.save(f,'WEBP',quality=q,method=6,**k);return base64.b64encode(f.getvalue()).decode()
tile=lambda k:Image.open(f'/tmp/sc/t_{k}.ppm')
pl=b(Image.frombytes('RGBA',(2048,768),open('/tmp/sc/plants.raw','rb').read()),72,alpha_quality=80)
for n,t in (('mountain','ag'),('coast','csg'),('city','p')):
    im=Image.open(f'/tmp/sc/{n}.ppm');w,h=im.size;o={'pano':[b(im.crop((0,0,w//2,h)),80),b(im.crop((w//2,0,w,h)),80)],'plants':pl}
    for k in t:o[k]=b(tile(k),68)
    s=json.dumps(o);open(f'/root/work/bike/site/scene-{n}.json','w').write(s);print(n,w,h,len(s)//1000,'KB',{k:(len(v) if isinstance(v,str) else sum(map(len,v)))//1000 for k,v in o.items()})
