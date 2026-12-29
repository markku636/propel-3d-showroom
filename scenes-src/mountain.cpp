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
static F canopy(F x,F z){const F c=7.2f;F X=x/c,Z=z/c;int i=floorf(X),j=floorf(Z);F m=0;for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){F px=i+a+.15f+.7f*rnd(i+a,j+b,200)-X,pz=j+b+.15f+.7f*rnd(i+a,j+b,201)-Z,q=rnd(i+a,j+b,202),d=sqrtf(px*px+pz*pz);bool con=rnd(i+a,j+b,203)<.55f;F h=(6+8*q)-(con?d*15.f:d*d*11.f);m=max(m,h);}return m+n2(x/1.7f,z/1.7f,204)*1.3f+n2(x/31,z/31,205)*4;}
int main(int c,char**v){int W=atoi(v[1]);F lo=-34*M_PI/180,hi=36*M_PI/180;int Hh=W*(hi-lo)/(2*M_PI);F u0=c>3?atof(v[3]):0,u1=c>4?atof(v[4]):1,e0=c>5?atof(v[5]):0,e1=c>6?atof(v[6]):1;Im im(W,Hh);const V o(0,1.6f,0);
 int CW=min(W,3072);Im cl_(CW,int(CW*(hi-lo)/(2*M_PI))),ct(cl_.w,cl_.h);
 par(cl_.h,[&](int y){F el=hi-(y+.5f)/cl_.h*(hi-lo);if(el<=0){for(int x=0;x<CW;x++)ct.at(x,y)=V(1);return;}for(int x=0;x<CW;x++){F T;V L=sky.clouds(o,dirOf((x+.5f)/CW*2*M_PI,el),T,rnd(x,y,9));cl_.at(x,y)=L;ct.at(x,y)=V(T);}});blur(cl_,.8f);blur(ct,.8f);
 const V fogC(.50f,.68f,.95f);
 par(Hh,[&](int y){if(y<e0*Hh-9||y>e1*Hh+9)return;for(int x=max(0,int(u0*W)-9);x<min(W,int(u1*W)+9);x++){V acc;const int A=4;static const F ox[4]={.375f,.875f,.125f,.625f},oy[4]={.125f,.375f,.625f,.875f};for(int s=0;s<A;s++){F az=(x+ox[s])/W*2*M_PI,el=hi-(y+oy[s])/Hh*(hi-lo);V d=dirOf(az,el);
  V bg=sky.clear(d);if(el>0){F u=az/(2*M_PI)*cl_.w,w=(hi-el)/(hi-lo)*cl_.h;bg=bg*ct.get(u,w).x+cl_.get(u,w);}
  F t=55,pt=t;bool hit=false;for(int i=0;i<900&&t<60000;i++){V p=o+d*t;if(d.y>0&&p.y>2600)break;F h=H(p.x,p.z,t<9000?6:5);F g=p.y-h;if(g<0){hit=true;break;}pt=t;t+=max(2.5f+t*.0018f,g*.42f);}
  V col=bg;if(hit){F a=pt,b=t;for(int i=0;i<9;i++){F m=(a+b)/2;V p=o+d*m;(p.y<H(p.x,p.z,8)?b:a)=m;}t=b;V p=o+d*t;F e=max(1.2f,t*.0008f);int oc=t<3500?11:t<8000?10:8;F h0=H(p.x,p.z,oc),hx=H(p.x+e,p.z,oc),hz=H(p.x,p.z+e,oc);V n=nrm(V(h0-hx,e,h0-hz));
   F steep=1-n.y;F tree=1-ss(.36f,.52f,steep+.16f*(fbm2(p.x/160,p.z/160,3,300)-.5f)+ss(700,1500,p.y)*.35f);
   F near_=ss(9000,900,t);if(tree>0){F q=max(.7f,t*.0004f);F c0=canopy(p.x,p.z);V nn=nrm(V((c0-canopy(p.x+q,p.z))/q*.8f,1,(c0-canopy(p.x,p.z+q))/q*.8f));n=nrm(n+nn*(tree*.9f*near_));}
   F sh=1;F st=30;for(int i=0;i<34;i++){V q=p+SUN*st+V(0,6,0);F g=q.y-H(q.x,q.z,5);if(g<0){sh=0;break;}sh=min(sh,g/(st*.05f));st+=max(25.f,g*.8f);if(st>7000)break;}sh=cl(sh);
   F sp=n2(p.x/13,p.z/13,310),lg=fbm2(p.x/420,p.z/420,4,320);V forest=mix(V(.020f,.043f,.016f),V(.055f,.085f,.026f),cl(sp*.6f+lg*.75f-.2f));forest=mix(forest,V(.11f,.125f,.045f),ss(.62f,.78f,lg)*.55f);
   V rock=mix(V(.078f,.072f,.064f),V(.235f,.215f,.185f),fbm2((p.x+p.z)/40,p.y/18,7,330));V grass=mix(V(.13f,.16f,.05f),V(.20f,.20f,.08f),lg);V alb=mix(mix(grass,rock,ss(.30f,.45f,steep)),forest,tree);
   F ao=tree>.1f?mix(1,.45f+.55f*cl(canopy(p.x,p.z)/15),near_*tree):1;F nl=max(0.f,dot(n,SUN));
   col=alb*(V(3.6f,3.3f,2.8f)*(nl*sh)+V(.36f,.50f,.74f)*((.5f+.5f*n.y)*ao)*.9f+V(.16f,.17f,.10f)*(.5f-.5f*n.y));
   F f=1-expf(-powf(t/21000,1.15f));F hf=.0f;{F k=1/170.f,dh=(p.y-o.y);F dd=fabsf(dh)<1?1:(1-expf(-dh*k))/(dh*k);hf=1-expf(-t*.000020f*expf(-max(p.y+420.f,0.f)/330)*1.6f*expf(-(o.y+260)*k*0)*dd*(.6f+.8f*fbm2(p.x/1500,p.z/1500,3,340)));hf=cl(hf)*.74f;}
   F mu=max(0.f,dot(d,SUN));V fc=mix(fogC,V(1.0f,.90f,.76f),powf(mu,5)*.55f);col=mix(col,fc*.92f,f);col=mix(col,mix(V(.80f,.86f,.95f),V(1.1f,1.0f,.88f),powf(mu,4)*.6f),hf);
  }acc=acc+col;}im.at(x,y)=acc*(1.f/A);}});
 blur(im,.55f);save(im,v[2],.92f,1.08f);}
