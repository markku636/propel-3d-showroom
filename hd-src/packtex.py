import json,base64,os
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
O='/root/work/bike/hd/';S='/root/work/bike/site/';b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
M=json.load(open(O+'mesh.json'));mm=M['w']/M['ppmm']
for tag,f in(('',1),('s-',2)):
    im=[Image.open(O+k).convert('L') for k in('ao.pgm','edge.pgm')]
    for k,i in enumerate(im):(i.resize((i.width//f,i.height//f),Image.BOX) if f>1 else i).save(f'{O}out/{tag}sheet-{k}.webp',quality=86,method=4)
    tot=0
    for grp,ks in dict(a=['sheet','paint','peel'],b=['ud','weave','tyre','tape'],c=['rubber','saddle','brushed','satin']).items():
        d={k:[b(f'{O}out/{tag}{k}-{c}.webp') for c in range(2 if k in('sheet','peel') else 4)] for k in ks}
        if grp=='a':d['mm']=round(mm,2)
        s=json.dumps(d);open(f'{S}hd-{tag}{grp}.json','w').write(s);tot+=len(s);print(tag+grp,len(s)//1000,'KB')
    print(tag,'total',tot/1e6)
