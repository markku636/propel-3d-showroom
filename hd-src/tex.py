# Surface textures for the high-detail version. All made here from noise and geometry; nothing is photographed or traced.
# Each set = 4 grey pictures: normal x, normal y, roughness, tint. python3 tex.py [name ...]
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFont
O='/root/work/bike/hd/out';os.makedirs(O,exist_ok=True);F=np.float32
def noise(w,h,px,py,seed):                       # smooth value noise, seamless; px,py = cells across the tile
    r=np.random.default_rng(seed).random((py,px),dtype=F);x=np.arange(w,dtype=F)*px/w;y=np.arange(h,dtype=F)*py/h
    i=x.astype(int);j=y.astype(int);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);i1=(i+1)%px;j1=(j+1)%py
    a=r[j][:,i]*(1-u)+r[j][:,i1]*u;b=r[j1][:,i]*(1-u)+r[j1][:,i1]*u;return a*(1-v)[:,None]+b*v[:,None]
def fbm(w,h,px,py,seed,o=4,g=.5):
    t=0;n=0;a=1
    for k in range(o):
        if px>=w or py>=h:break
        t=t+a*noise(w,h,px,py,seed+k);n+=a;a*=g;px*=2;py*=2
    return t/n
def cells(w,h,px,py,seed,want=1):                # nearest cell centre, seamless: d1,d2,id,dx,dy
    g=np.random.default_rng(seed);ox=g.random((py,px),dtype=F);oy=g.random((py,px),dtype=F);ids=g.random((py,px),dtype=F)
    X=np.broadcast_to((np.arange(w,dtype=F)*px/w),(h,w));Y=np.broadcast_to((np.arange(h,dtype=F)*py/h)[:,None],(h,w));I=X.astype(np.int32);J=Y.astype(np.int32)
    d1=np.full((h,w),9,F);d2=np.full((h,w),9,F);idn=np.zeros((h,w),F)
    for b in(-1,0,1):
        for a in(-1,0,1):
            p=(I+a)%px;q=(J+b)%py;dx=X-(I+a+.1+.8*ox[q,p]);dy=Y-(J+b+.1+.8*oy[q,p]);d=np.sqrt(dx*dx+dy*dy);m=d<d1
            d2=np.where(m,d1,np.minimum(d2,d));idn=np.where(m,ids[q,p],idn);d1=np.where(m,d,d1)
    return d1,d2,idn
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def nrm(h,k):                                    # height (in px units * k) to normal x,y in 0..1
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*k;gy=(np.roll(h,1,0)-np.roll(h,-1,0))*.5*k;l=1/np.sqrt(gx*gx+gy*gy+1);return .5-gx*l*.5,.5-gy*l*.5
def save(name,nx,ny,ro,ti,small=2):
    h,w=nx.shape;full=[np.clip(a,0,1) for a in(nx,ny,ro,ti)]
    for tag,f in(('',1),('s-',small)):
        fr=[Image.fromarray((a*255+.5).astype(np.uint8)) for a in full]
        if f>1:fr=[i.resize((w//f,h//f),Image.BOX) for i in fr]
        W,H=fr[0].size;s=Image.new('L',(W*2,H*2)) if W*2<=8192 and H*2<=8192 else None
        for k,i in enumerate(fr):i.save(f'{O}/{tag}{name}-{k}.webp',quality=(68 if name=="paint" else 82) if k<2 else (60 if name=="paint" else 74),method=4)
        print(tag+name,W,H,sum(os.path.getsize(f'{O}/{tag}{name}-{k}.webp') for k in range(4))//1000,'KB',flush=True)
def paint():                                     # 205 mm across: flakes 0.08 to 0.16 mm lying at small random angles in the colour coat
    n=4096;d1,d2,i=cells(n,n,1250,1250,1);g=np.random.default_rng(5);lut=g.random(4096).astype(F);k=(i*4095).astype(int);a=lut[k]*2*np.pi;t=lut[(k*7+13)%4096]**2.2
    nx=.5+.5*np.sin(a)*t*.62;ny=.5+.5*np.cos(a)*t*.62;ti=.42+.30*lut[(k*3+5)%4096]**3+.10*(fbm(n,n,6,6,9,3)-.5)
    # polishing swirls and a little dust in the lacquer
    sw=Image.new('L',(n,n),0);dr=ImageDraw.Draw(sw);r=np.random.default_rng(3)
    for _ in range(1500):
        x,y=r.random(2)*n;R=r.random()*900+200;s=r.random()*360;e=s+r.random()*22+4
        for ax in(0,-n,n):
            for ay in(0,-n,n):
                if -R*1.05<x+ax-0<n+R*1.05 and -R*1.05<y+ay<n+R*1.05:dr.arc([x+ax-R,y+ay-R,x+ax+R,y+ay+R],s,e,fill=int(40+90*r.random()),width=1)
    ro=.40+.20*(fbm(n,n,5,5,21,5)-.5)+np.asarray(sw,F)/255*.35;save('paint',nx,ny,ro,ti)
def peel():                                      # 41 mm: the faint waviness of sprayed lacquer
    n=512;h=fbm(n,n,18,18,31,3,.45);nx,ny=nrm(h,1.6);save('peel',nx,ny,h*0+.5,h*0+.5,1)
def ud():                                        # 102 mm: unidirectional carbon, fibres along u
    n=2048;f=.5*noise(n,n,10,900,41)+.3*noise(n,n,24,420,42)+.2*noise(n,n,5,1000,43);tow=noise(n,n,3,56,44);wav=noise(n,n,4,16,45)
    h=f*.7+tow*.5;nx,ny=nrm(h,.9);v=noise(n,n,40,300,46);ti=.38+.30*(f-.5)+.34*(tow-.5)+.14*(wav-.5)+.22*sm(.74,.95,v);ro=.44+.26*(f-.5)-.16*(tow-.5)+.10*(fbm(n,n,6,6,47,4)-.5);save('ud',nx,ny,ro,ti)
def weave():                                     # 64 mm: 2/2 twill of 2 mm tows, each thread bundle rounded
    n=2048;T=32;x=np.broadcast_to(np.arange(n,dtype=F)*T/n,(n,n));y=np.broadcast_to((np.arange(n,dtype=F)*T/n)[:,None],(n,n));i=x.astype(int);j=y.astype(int);u=x-i;v=y-j;up=((i+j)%4)<2
    # position inside the float of the thread that lies on top (each float is two cells long)
    ph=(i+j)%4;s=np.where(up,(np.where(ph==0,0,1)+u)/2,0);s2=np.where(up,0,(np.where(ph==2,0,1)+v)/2)
    hx=np.sqrt(np.clip(1-(2*v-1)**2*.92,0,1))*.55+np.sin(np.pi*np.clip(s,0,1))*.45;hy=np.sqrt(np.clip(1-(2*u-1)**2*.92,0,1))*.55+np.sin(np.pi*np.clip(s2,0,1))*.45;h=np.where(up,hx,hy)
    fx=noise(n,n,40,1000,51);fy=noise(n,n,1000,40,52);fib=np.where(up,fx,fy);nx,ny=nrm(h*20+fib*1.1,.34)
    ti=np.where(up,.60,.30)+.20*(fib-.5)+.10*(noise(n,n,8,8,53)-.5);ti*=.62+.38*sm(.0,.45,h);ro=np.where(up,.36,.42)+.2*(fib-.5);save('weave',nx,ny,ro,ti)
def tyre():                                      # one eighth of the circumference (266 mm) by the full 62.6 mm of rubber you can see
    w,h=4096,2048;X=np.broadcast_to((np.arange(w,dtype=F)+.5)/w*266.2,(h,w));V=np.broadcast_to((((np.arange(h,dtype=F)+.5)/h-.5)*62.6)[:,None],(h,w));a=np.abs(V)
    grain=noise(w,h,1700,820,61);big=fbm(w,h,12,4,62,4);H=grain*.10+.05*big
    # shoulder, as on the maker's close-ups: a slick crown, a hair line along each shoulder with tiny nibs, and one short curved cut every 44 mm, the two sides half a step apart
    pit=266.2/6;sg=np.where(V>0,0,.5);t=(a-6.8)/9.0;bend=1.9*np.clip(t,0,1)**2.2*pit*0+2.6*np.clip(t,0,1)**2.5;q=((X+bend)/pit+sg)%1;q=np.minimum(q,1-q)*pit;cut=(1-sm(.34,.62,q*(1+.5*sm(.8,1.,t))))*sm(6.6,7.3,a)*(1-sm(15.0,15.8,a));H=H-cut*1.15
    seam=np.exp(-((a-12.3)/.11)**2);nib=np.exp(-(((X/7.39+sg)%1-.5)*7.39/.28)**2-((a-12.3)/.30)**2);H=H-seam*.22+nib*.5
    # crown: buffed across, with a fine mould line
    buf=noise(w,h,1500,46,63);H=H+.10*np.exp(-(V/.12)**2)+.07*(buf-.5)*(1-sm(9,12,a))
    # sidewall: fine marks running out from the rim, two moulded rings and the size in raised letters (numbers from the size this bike carries)
    side=sm(16.4,17.8,a);rad=noise(w,h,1300,24,64);H=H+side*(rad-.5)*.30
    for r0,wd,am in((16.9,.30,.25),(26.6,.30,.45),(27.8,.22,.40),(29.0,.22,.35)):H=H+am*np.exp(-((a-r0)/wd)**2)
    L=Image.new('L',(w,h),0);fn=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',96)
    for top in(1,0):
        t=Image.new('L',(w,150),0);d=ImageDraw.Draw(t);d.text((420,20),'700x28C  28-622',font=fn,fill=255)
        t=t.resize((w,int(150*32.7/15.4*.52))).transpose(Image.FLIP_TOP_BOTTOM);yc=h//2+(-1 if top else 1)*int(21.4*32.7);tt=t if top else t.transpose(Image.ROTATE_180)
        L.paste(tt,(0,yc-tt.size[1]//2))
    let=np.asarray(L,F)[:,::-1]/255;H=H+.26*let;gx=(np.roll(H,-1,1)-np.roll(H,1,1))*.5*16*.30*.62;gy=(np.roll(H,1,0)-np.roll(H,-1,0))*.5*16*.30;l=1/np.sqrt(gx*gx+gy*gy+1);nx=.5-gx*l*.5;ny=.5-gy*l*.5
    ti=.46+.05*(grain-.5)+.10*(big-.5)-.24*cut-.08*seam+.06*(1-sm(5.5,8.5,a))*(.5+.5*fbm(w,h,60,8,64,3))+.05*let+side*(.16*(rad-.5)-.02);ro=.76+.10*(grain-.5)+.12*(buf-.5)*(1-sm(9,12,a))+.12*cut-.07*let+side*.14*(rad-.5);save('tyre',nx,ny,ro,ti)
def tape():                                      # 88.6 mm, once round the bar: soft synthetic with a pressed zigzag, as on the maker's close-ups
    n=2048;y,x=np.mgrid[0:n,0:n].astype(F);mm=88.6/n;z=np.abs((x/n*10)%1-.5)*2;ph=(y*mm+z*3.6)/(88.6/36);t=np.abs(ph%1-.5)*2;ridge=sm(.30,.62,t);d1,d2,i=cells(n,n,190,190,71);skin=sm(0,.2,d2-d1)*.35+.3*noise(n,n,900,900,73);wear=fbm(n,n,6,6,72,4)
    H=ridge*1.25+skin;nx,ny=nrm(H*6,.40);ti=.50+.12*(wear-.5)-.11*(1-ridge);ro=.68+.12*(1-ridge)+.12*(noise(n,n,500,500,74)-.5)+.08*(wear-.5);save('tape',nx,ny,ro,ti)
def rubber():                                    # 26 mm: plain matt skin, very fine grain
    n=1024;d1,d2,i=cells(n,n,120,120,81);g=noise(n,n,430,430,82);H=sm(0,.3,d2-d1)*.55+g*.3;nx,ny=nrm(H*4,.30);ti=.50+.05*(fbm(n,n,4,4,83,4)-.5)+.05*(i-.5);ro=.72+.10*(g-.5)+.08*(i-.5);save('rubber',nx,ny,ro,ti)
def saddle():                                    # 60 mm: microfibre cover, irregular pebbles
    n=2048;d1,d2,i=cells(n,n,88,88,91);e1,e2,_=cells(n,n,210,210,92);c=sm(0,.22,d2-d1);f=sm(0,.25,e2-e1);H=c*1.0+f*.35+.12*noise(n,n,700,700,93)+(i-.5)*.2*c;nx,ny=nrm(H*5,.40);ti=.48+.07*(c-.5)+.10*(fbm(n,n,5,5,94,4)-.5)+.06*(i-.5);ro=.66-.12*(c-.5)+.10*(fbm(n,n,14,14,95,3)-.5);save('saddle',nx,ny,ro,ti)
def brushed():                                   # 100 mm: turned or ground metal, lines along u
    n=2048;f=.55*noise(n,n,6,1000,101)+.3*noise(n,n,16,600,102)+.15*noise(n,n,3,180,103);H=f;nx,ny=nrm(H*3,.5);s=Image.new('L',(n,n),0);d=ImageDraw.Draw(s);r=np.random.default_rng(6)
    for _ in range(260):
        x,y=r.random(2)*n;L=r.random()*160+20;a=(r.random()-.5)*.5;d.line([x,y,x+L*np.cos(a),y+L*np.sin(a)],fill=int(60+160*r.random()),width=1)
    sc=np.asarray(s,F)/255;ti=.52+.26*(f-.5)+.10*(fbm(n,n,5,5,104,4)-.5)+.14*sc;ro=.42+.42*(f-.5)+.18*(fbm(n,n,8,8,105,4)-.5)+.15*sc;save('brushed',nx,ny,ro,ti)
def satin():                                     # 40 mm: bead-blasted and anodised alloy, with a few rubbed marks
    n=1024;d1,d2,i=cells(n,n,230,230,111);H=(1-d1)*.9+.4*noise(n,n,500,500,112);nx,ny=nrm(H*3,.34);w=fbm(n,n,5,5,113,5);ti=.48+.08*(i-.5)+.10*(w-.5);ro=.50+.14*(i-.5)+.26*(w-.5);save('satin',nx,ny,ro,ti)
if __name__=='__main__':
    for k in sys.argv[1:] or 'paint peel ud weave tyre tape rubber saddle brushed satin'.split():globals()[k]()
