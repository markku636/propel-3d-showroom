#include "common.h"
static const V SUN=nrm(V(-.70f,.62f,.42f));
static Sky S(){Sky s;s.sun=SUN;s.zen=V(.115f,.27f,.60f);s.hor=V(.62f,.76f,.93f);s.glow=V(1.f,.86f,.66f);s.glowK=.5f;s.sunC=V(2.5f,2.32f,2.05f);s.base=2300;s.top=3700;s.cover=.50f;s.scale=2900;s.camb=V(.42f,.52f,.68f);s.seed=11;return s;}
static const Sky sky=S();
static F H(F x,F z,int o){F d=sqrtf(x*x+z*z);F wx=x+900*(fbm2(x/3800,z/3800,3,50)-.5f)*2,wz=z+900*(fbm2(x/3800,z/3800,3,60)-.5f)*2;
 F r=ridge2(wx/4600+3.1f,wz/4600+1.7f,o,5);F big=fbm2(x/15000+2.2f,z/15000+.4f,3,90);
 F az=z/max(d,1.f);F side=ss(-.12f,.42f,az+.22f*(fbm2(x/900+5,z/900,3,70)-.5f));           // 1 behind the camera side: the hill the road is cut into
 F far=ss(900,9000,d);
 F v=-640+powf(r,1.15f)*(950+2100*far)+(big-.5f)*1500*far+300*ss(5000,16000,d);
 F hill=-6+d*(.12f+.42f*fbm2(x/1500+9,z/1500+2,4,75))*expf(-d/4200)+r*520*ss(200,2500,d);
 return mix(v,max(v,hill),side);}
static F canopy(F x,F z){F a=n2(x/9,z/9,200),b=n2(x/4.1f,z/4.1f,201),c=n2(x/27,z/27,202);return a*5+b*2.2f+c*5;}
int main(int c,char**v){int W=atoi(v[1]);F lo=-34*M_PI/180,hi=36*M_PI/180;int Hh=W*(hi-lo)/(2*M_PI);Im im(W,Hh);const V o(0,1.6f,0);
 int CW=min(W,3072);Im cl_(CW,int(CW*(hi-lo)/(2*M_PI))),ct(cl_.w,cl_.h);
 par(cl_.h,[&](int y){F el=hi-(y+.5f)/cl_.h*(hi-lo);if(el<=0){for(int x=0;x<CW;x++)ct.at(x,y)=V(1);return;}for(int x=0;x<CW;x++){F T;V L=sky.clouds(o,dirOf((x+.5f)/CW*2*M_PI,el),T,rnd(x,y,9));cl_.at(x,y)=L;ct.at(x,y)=V(T);}});blur(cl_,.8f);blur(ct,.8f);
 const V fogC(.50f,.68f,.95f);
 par(Hh,[&](int y){for(int x=0;x<W;x++){V acc;const int A=2;for(int s=0;s<A;s++){F az=(x+(s+.5f)/A)/W*2*M_PI,el=hi-(y+(s?.25f:.75f))/Hh*(hi-lo);V d=dirOf(az,el);
  V bg=sky.clear(d);if(el>0){F u=az/(2*M_PI)*cl_.w,w=(hi-el)/(hi-lo)*cl_.h;bg=bg*ct.get(u,w).x+cl_.get(u,w);}
  F t=55,pt=t;bool hit=false;for(int i=0;i<900&&t<60000;i++){V p=o+d*t;if(d.y>0&&p.y>2600)break;F h=H(p.x,p.z,t<9000?6:5);F g=p.y-h;if(g<0){hit=true;break;}pt=t;t+=max(2.5f+t*.0018f,g*.42f);}
  V col=bg;if(hit){F a=pt,b=t;for(int i=0;i<9;i++){F m=(a+b)/2;V p=o+d*m;(p.y<H(p.x,p.z,7)?b:a)=m;}t=b;V p=o+d*t;F e=max(3.f,t*.0016f);int oc=t<6000?8:7;F h0=H(p.x,p.z,oc),hx=H(p.x+e,p.z,oc),hz=H(p.x,p.z+e,oc);V n=nrm(V(h0-hx,e,h0-hz));
   F steep=1-n.y;F tree=1-ss(.36f,.52f,steep+.16f*(fbm2(p.x/160,p.z/160,3,300)-.5f)+ss(700,1500,p.y)*.35f);
   F near_=ss(9000,900,t);if(tree>0){F q=max(1.6f,t*.0009f);F c0=canopy(p.x,p.z);V nn=nrm(V((c0-canopy(p.x+q,p.z))/q*.8f,1,(c0-canopy(p.x,p.z+q))/q*.8f));n=nrm(n+nn*(tree*.9f*near_));}
   F sh=1;F st=30;for(int i=0;i<34;i++){V q=p+SUN*st+V(0,6,0);F g=q.y-H(q.x,q.z,5);if(g<0){sh=0;break;}sh=min(sh,g/(st*.05f));st+=max(25.f,g*.8f);if(st>7000)break;}sh=cl(sh);
   F sp=n2(p.x/13,p.z/13,310),lg=fbm2(p.x/420,p.z/420,4,320);V forest=mix(V(.020f,.043f,.016f),V(.055f,.085f,.026f),cl(sp*.6f+lg*.75f-.2f));forest=mix(forest,V(.11f,.125f,.045f),ss(.62f,.78f,lg)*.55f);
   V rock=mix(V(.115f,.105f,.092f),V(.21f,.195f,.17f),fbm2(p.x/40,p.y/18,4,330));V grass=mix(V(.13f,.16f,.05f),V(.20f,.20f,.08f),lg);V alb=mix(mix(grass,rock,ss(.30f,.45f,steep)),forest,tree);
   F ao=tree>.1f?mix(1,.45f+.55f*cl(canopy(p.x,p.z)/12),near_*tree):1;F nl=max(0.f,dot(n,SUN));
   col=alb*(V(3.1f,2.85f,2.45f)*(nl*sh)+V(.36f,.50f,.74f)*((.5f+.5f*n.y)*ao)*.9f+V(.16f,.17f,.10f)*(.5f-.5f*n.y));
   F f=1-expf(-powf(t/14500,1.1f));F hf=.0f;{F k=1/170.f,dh=(p.y-o.y);F dd=fabsf(dh)<1?1:(1-expf(-dh*k))/(dh*k);hf=1-expf(-t*.000020f*expf(-max(p.y+420.f,0.f)/330)*1.6f*expf(-(o.y+260)*k*0)*dd*(.6f+.8f*fbm2(p.x/1500,p.z/1500,3,340)));hf=cl(hf)*.9f;}
   F mu=max(0.f,dot(d,SUN));V fc=mix(fogC,V(1.0f,.90f,.76f),powf(mu,5)*.55f);col=mix(col,fc*.92f,f);col=mix(col,mix(V(.80f,.86f,.95f),V(1.1f,1.0f,.88f),powf(mu,4)*.6f),hf);
  }acc=acc+col;}im.at(x,y)=acc*(1.f/A);}});
 blur(im,W/8192.f*.9f);save(im,v[2],.92f,1.08f);}
