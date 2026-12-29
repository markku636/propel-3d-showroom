# ripples in the night river: each row of the mirror picture is pushed sideways by fine noise and softened, more the nearer the water. Works on cityfull.ppm
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
f='/tmp/sc/cityfull.ppm';m=np.asarray(Image.open(f).convert('RGB')).astype(np.float32);H,W,_=m.shape;lo,hi=-34*np.pi/180,36*np.pi/180
x0,x1=int(.252*W),int(.748*W);el=hi-(np.arange(H)+.5)/H*(hi-lo);rng=np.random.default_rng(3)
def noise(ny,nx,w,h):return np.asarray(Image.fromarray(rng.standard_normal((ny,nx)).astype(np.float32)).resize((w,h),Image.BICUBIC))
az=(np.arange(x0,x1)+.5)/W*2*np.pi;edge=np.arctan((-4.2-1.6)/(400/np.maximum(-np.cos(az),.04)));rows=np.where(el<edge.max()+.004)[0];y0=rows[0];h=H-y0;w=x1-x0
n=noise(h//3,w//260,w,h)*.6+noise(h//9,w//700,w,h)*.8+noise(h//2,w//60,w,h)*.25
dep=np.clip((edge[None,:]-el[y0:,None])/.5,0,1);amp=np.where(dep>0,3+46*dep**.7,0)
sub=m[y0:,x0:x1];X=np.clip(np.arange(w)[None,:]+n*amp,0,w-1.01);i=X.astype(int);u=(X-i)[...,None];r=np.arange(h)[:,None];out=sub[r,i]*(1-u)+sub[r,i+1]*u
c=np.cumsum(np.pad(out,((0,0),(33,33),(0,0)),mode='edge'),1)
def box(R):return (c[:,33+R:33+R+w]-c[:,32-R:32-R+w])/(2*R+1)
k=np.clip(dep*1.6,0,1)[...,None];soft=box(3)*(1-k)+box(11)*k;on=(dep>0)[...,None];m[y0:,x0:x1]=np.where(on,soft,sub)
Image.fromarray(np.clip(m,0,255).astype(np.uint8)).save('/tmp/sc/cityriver.ppm')
