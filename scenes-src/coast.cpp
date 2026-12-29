#include "common.h"
static const V SUN=nrm(V(-.90f,.40f,-.10f));static const F SEA=-3.2f;
static Sky S(){Sky s;s.sun=SUN;s.zen=V(.13f,.29f,.60f);s.hor=V(.70f,.78f,.88f);s.glow=V(1.f,.74f,.46f);s.glowK=.75f;s.sunC=V(2.5f,2.15f,1.75f);s.base=1500;s.top=2500;s.cover=.47f;s.scale=2300;s.camb=V(.50f,.54f,.66f);s.seed=31;return s;}
static const Sky sky=S();
// two invented headlands, far left and right of the bay
static F H(F x,F z,int o){F r=ridge2(x/900+4,z/900+8,o,7);auto cape=[&](F cx,F cz,F ax,F az,F h){F u=(x-cx)/ax,v=(z-cz)/az;F q=1-sqrtf(u*u+v*v)+.55f*(fbm2(x/700,z/700,4,21)-.5f);return q<=0?-30.f:h*powf(cl(q*1.5f),.6f)*(.45f+.75f*r);};
 F a=cape(-5200,-2100,2600,900,330),b=cape(6800,-3300,2300,1200,420),c=cape(3600,-9500,2600,900,360);F land=z>0?ss(0,260,z)*(14+34*fbm2(x/420,z/420,4,33))+ss(600,3500,z)*320*r-ss(60,0,z)*30:-30;return max(max(a,b),max(c,land));}
static V env(V d,Im&c,Im&t,F lo,F hi){V b=sky.clear(d);F az=atan2f(d.x,d.z);if(az<0)az+=2*M_PI;F el=asinf(cl(d.y,-1,1));if(el>0){F u=az/(2*M_PI)*c.w,w=(hi-min(el,hi))/(hi-lo)*c.h;b=b*t.get(u,w).x+c.get(u,w);}return b;}
int main(int c,char**v){int W=atoi(v[1]);F lo=-34*M_PI/180,hi=36*M_PI/180;int Hh=W*(hi-lo)/(2*M_PI);Im im(W,Hh);const V o(0,1.6f,0);
 int CW=min(W,3072);Im cc(CW,int(CW*(hi-lo)/(2*M_PI))),ct(cc.w,cc.h);
 par(cc.h,[&](int y){F el=hi-(y+.5f)/cc.h*(hi-lo);if(el<=0){for(int x=0;x<CW;x++)ct.at(x,y)=V(1);return;}for(int x=0;x<CW;x++){F T;V L=sky.clouds(o,dirOf((x+.5f)/CW*2*M_PI,el),T,rnd(x,y,9));cc.at(x,y)=L;ct.at(x,y)=V(T);}});blur(cc,.8f);blur(ct,.8f);
 auto wave=[&](F x,F z,F t){F e=max(.05f,t*.0012f);auto h=[&](F a,F b){F w=0;w+=.30f*(fbm2(a/16+b/60,b/7,3,60)-.5f)*2;w+=.16f*(fbm2(a/2.6f,b/1.5f,3,70)-.5f)*2*ss(700,120,t);w+=.05f*(n2(a/.7f,b/.45f,80)-.5f)*2*ss(160,30,t);w+=.6f*(fbm2(a/60,b/28,2,90)-.5f)*2;return w;};F a=h(x,z);return V((a-h(x+e,z))/e,1,(a-h(x,z+e))/e);};
 par(Hh,[&](int y){for(int x=0;x<W;x++){V acc;const int A=4;for(int s=0;s<A;s++){F az=(x+(s*.25f+.125f))/W*2*M_PI,el=hi-(y+fmodf(s*.618f+.3f,1.f))/Hh*(hi-lo);V d=dirOf(az,el);V bg=env(d,cc,ct,lo,hi);
  F tw=d.y<0?(SEA-o.y)/d.y:1e9f;F t=60,pt=t;bool hit=false;F lim=min(tw,30000.f);for(int i=0;i<400&&t<lim;i++){V p=o+d*t;if(d.y>0&&p.y>700)break;F g=p.y-H(p.x,p.z,5);if(g<0){hit=true;break;}pt=t;t+=max(2.f+t*.0022f,g*.45f);}
  V col=bg;F T=0;if(hit){F a=pt,b=t;for(int i=0;i<9;i++){F m=(a+b)/2;V p=o+d*m;(p.y<H(p.x,p.z,6)?b:a)=m;}t=b;V p=o+d*t;F e=max(2.f,t*.0018f);F h0=H(p.x,p.z,7);V n=nrm(V(h0-H(p.x+e,p.z,7),e,h0-H(p.x,p.z+e,7)));F q=max(1.5f,t*.001f);auto cn=[](F x,F z){return n2(x/8,z/8,200)*4+n2(x/22,z/22,202)*5;};F st=1-n.y;F c0=cn(p.x,p.z);F tree=1-ss(.30f,.45f,st);V nn=nrm(n+V((c0-cn(p.x+q,p.z))/q*.6f,0,(c0-cn(p.x,p.z+q))/q*.6f)*(tree*ss(9000,1500,t)));
    V alb=mix(mix(V(.24f,.20f,.15f),V(.36f,.31f,.24f),fbm2(p.x/30,p.y/9,4,33)),mix(V(.035f,.062f,.022f),V(.10f,.12f,.045f),fbm2(p.x/120,p.z/120,4,44)),tree);if(p.y<4)alb=V(.45f,.38f,.28f);
    col=alb*(V(2.9f,2.45f,1.95f)*max(0.f,dot(nn,SUN))+V(.50f,.58f,.76f)*(.5f+.5f*nn.y));T=t;}
  else if(d.y<0&&tw<1e8f){V p=o+d*tw;F sl=ss(20000,300,tw);V n=wave(p.x,p.z,tw);n=nrm(V(n.x*sl*.85f+0,1,n.z*sl*.85f));F cosi=max(.02f,-dot(d,n));F fr=.02f+.98f*powf(1-cosi,5);fr=min(fr*.85f,.55f);V r=d-n*(2*dot(d,n));r.y=fabsf(r.y)+.01f;r=nrm(r);V re=env(r,cc,ct,lo,hi);
    F gl=0;{V h=nrm(SUN-d);F rough=mix(.0035f,.012f,ss(100,6000,tw));F nh=max(0.f,dot(n,h));gl=expf((nh*nh-1)/(rough*nh*nh+1e-6f))*.55f;}
    F shore=ss(70,18,-p.z+8*(fbm2(p.x/40,1,3,99)-.5f)),patch_=fbm2(p.x/170,p.z/70,3,120);V deep=mix(V(.010f,.062f,.125f),V(.016f,.100f,.165f),patch_);V turq=mix(V(.035f,.185f,.235f),V(.075f,.265f,.285f),patch_);V body=mix(deep,turq,shore);body=body*(.85f+n.x*-.6f+n.z*.5f);
    col=mix(body,re,fr)+V(2.5f,2.1f,1.6f)*gl;
    F cap=fbm2(p.x/9+p.z/50,p.z/2.6f,4,130);col=mix(col,V(.95f,.95f,.93f),ss(.74f,.80f,cap)*ss(3000,200,tw)*ss(40,140,tw)*.45f);T=tw;}
  if(T>0){F f=1-expf(-powf(T/21000,1.1f));V fc=mix(V(.62f,.74f,.90f),V(1.15f,.95f,.72f),powf(max(0.f,dot(d,SUN)),6)*.8f);col=mix(col,fc*.95f,f*.92f);}
  acc=acc+col;}im.at(x,y)=acc*(1.f/A);}});
 blur(im,W/8192.f*.9f);save(im,v[2],.90f,1.08f);}
