#include "common.h"
static const F WAT=-4.2f;struct B{F x0,x1,z0,z1,h;int id;F lit;int st;V tint;};static vector<B>bs;struct Hit{F t;int b,side;F u;};
static V light(F r){return r<.55f?V(1.f,.72f,.40f):r<.85f?V(1.f,.86f,.64f):V(.72f,.86f,1.f);}
static V skyC(V d){F e=max(d.y,0.f);V c=mix(V(.020f,.036f,.085f),V(.105f,.105f,.165f),powf(1-e,5));c=c+V(.42f,.22f,.12f)*(powf(1-e,16)*.42f);F w=fbm2(d.x/(e+.12f)*1.3f+4,d.z/(e+.12f)*1.3f,5,8);c=c+V(.075f,.062f,.075f)*(ss(.48f,.78f,w)*ss(.0f,.10f,e));return c;}
static V face(const B&b,int side,F u,F y,F t){F fh=3.5f+.5f*(b.id%3)*.5f,ww=b.st==1?1.5f:b.st==2?5.5f:2.6f;int fl=floorf(y/fh),k=floorf(u/ww);F fy=y/fh-fl,fx=u/ww-k;V base=b.tint*(.55f+.45f*(side&1));
 F r=rnd(fl*31+side,k,b.id),fr=rnd(fl,b.id,77);F on=b.st==2?(fr<b.lit*1.2f?1:0)*(.55f+.45f*r):(r<b.lit*(fr<.25f?1.8f:.8f)?1.f:0.f)*(.35f+.65f*rnd(k,fl,b.id+5));
 F px=t*.0012f;F wy=ss(.14f-px/fh,.14f+px/fh+.02f,fy)*(1-ss(b.st==2?.72f:.84f,(b.st==2?.72f:.84f)+px/fh+.02f,fy)),wx=b.st==2?1:ss(.10f,.10f+px/ww+.04f,fx)*(1-ss(.88f-px/ww,.92f,fx));V col=mix(base,V(.018f,.024f,.036f),wy*wx*.7f);
 col=col+light(b.st==2?.9f-.3f*fr:rnd(k/3,fl/4,b.id+9))*(on*wy*wx*(b.st==2?.75f:1.05f));if(y>b.h-2.2f&&b.id%4==0)col=col+light(rnd(b.id,3))*1.3f;return col;}
int main(int c,char**v){int W=atoi(v[1]);F lo=-34*M_PI/180,hi=36*M_PI/180;int Hh=W*(hi-lo)/(2*M_PI);Im im(W,Hh);const F oy=1.6f;int id=0;
 auto add=[&](F x,F z,F w,F d,F h){B b{x-w/2,x+w/2,z-d/2,z+d/2,h,id++,.16f+.46f*rnd(id,1),int(rnd(id,2)*3),mix(V(.030f,.036f,.052f),V(.075f,.066f,.066f),rnd(id,4))};bs.push_back(b);if(h>70&&rnd(id,5)<.5f){B q=b;F s=w*.18f;q.x0+=s;q.x1-=s;q.z0+=d*.18f;q.z1-=d*.18f;q.h=h*(1.12f+.16f*rnd(id,6));q.id=id++;bs.push_back(q);}};
 for(int row=0;row<7;row++)for(int i=-44;i<44;i++){F z=-(430+row*150+60*rnd(i,row,1)),x=i*62+40*(rnd(i,row,2)-.5f)+row*17;F core=expf(-powf((x+520)/760,2))+.75f*expf(-powf((x-1150)/420,2));F h=16+46*rnd(i,row,3)+(row>0?1:.25f)*core*290*powf(rnd(i,row,4),1.7f);if(rnd(i,row,8)<.12f)continue;add(x,z,24+26*rnd(i,row,5),22+20*rnd(i,row,6),h);}
 for(int row=0;row<6;row++)for(int i=-26;i<26;i++){F z=165+row*85+22*rnd(i,row,11),x=i*44+20*(rnd(i,row,12)-.5f);if(rnd(i,row,18)<.18f)continue;add(x,z,20+18*rnd(i,row,15),20+14*rnd(i,row,16),20+44*rnd(i,row,13)+row*9*rnd(i,row,14));}
 par(W,[&](int x){vector<Hit>hs[2];const int A=2;for(int a=0;a<A;a++){F az=(x+(a+.5f)/A)/W*2*M_PI;F dx=sinf(az),dz=cosf(az);auto&L=hs[a];for(size_t i=0;i<bs.size();i++){B&b=bs[i];F ix=1/(fabsf(dx)<1e-6f?1e-6f:dx),iz=1/(fabsf(dz)<1e-6f?1e-6f:dz);F a0=b.x0*ix,a1=b.x1*ix,b0=b.z0*iz,b1=b.z1*iz;F tx=min(a0,a1),tz=min(b0,b1),te=max(tx,tz),tl=min(max(a0,a1),max(b0,b1));if(te<tl&&te>20){bool sx=tx>tz;L.push_back({te,int(i),sx?(dx>0?0:2):(dz>0?1:3),sx?dz*te-b.z0:dx*te-b.x0});}}sort(L.begin(),L.end(),[](const Hit&p,const Hit&q){return p.t<q.t;});}
  auto shade=[&](int a,F tl,V d)->V{ // tl = tan(elevation)
   for(auto&h:hs[a]){B&b=bs[h.b];F y=oy+tl*h.t;if(y>b.h||y<0)continue;V c=face(b,h.side,h.u,y,h.t);F f=1-expf(-h.t/2100);c=c+V(.55f,.36f,.20f)*(expf(-y/9)*.30f);return mix(c,V(.115f,.095f,.110f)+V(.12f,.07f,.04f)*expf(-y/60),f);}return skyC(d);};
  F az0=(x+.5f)/W*2*M_PI;bool river=cosf(az0)<-.02f;
  for(int y=0;y<Hh;y++){V acc;const int N=6;for(int s=0;s<N;s++){int a=s%A;F az=(x+(a+.5f)/A)/W*2*M_PI,el=hi-(y+(s+.5f)/N)/Hh*(hi-lo);V d=dirOf(az,el);F tl=tanf(el),cz=cosf(az);F bank=cz<0?400/max(-cz,.04f):1e9f;V col;
    F y0=tl<0?(cz<0?(WAT-oy)/tl:oy/-tl):1e9f;
    if(tl<0&&cz<0&&y0<min(bank,6000.f)){ // water: mirror with small upright waves, so lights stretch into columns
      F px=d.x/cosf(el)*y0,pz=d.z/cosf(el)*y0;V r;const int M=10;for(int k=0;k<M;k++){F q=(rnd(x,y*8+s,k)-.5f)*2;F w=(fbm2(px/3.5f+k*.0f,pz/1.3f,3,40)-.5f)*2;F sl=(.055f*q*fabsf(q)*1.7f+.05f*w*ss(400,30,y0));F tr=-tl+sl*2;tr=fabsf(tr)+.002f;V dd=nrm(V(d.x,tr*cosf(el),d.z));
        r=r+shade(a,tr,dd);}r=r*(1.f/M);F fr=.10f+.72f*powf(1-cl(-tl/.8f),3);col=V(.006f,.011f,.020f)+r*fr;F f=1-expf(-y0/2600);col=mix(col,V(.11f,.09f,.10f),f);}
    else if(tl<0&&y0<2000&&cz>=0){F t=y0;V p(d.x/cosf(el)*t,0,d.z/cosf(el)*t);col=V(.030f,.030f,.036f)*(.7f+.6f*fbm2(p.x/9,p.z/9,3,3))+V(.30f,.19f,.10f)*.10f;for(auto&h:hs[a])if(h.t<t){col=shade(a,tl,d);break;}}
    else{col=shade(a,tl,d);}
    if(cz<0){F e=(oy+tl*bank);F sx=d.x/cosf(el)*bank;if(e>WAT&&e<2.2f)col=V(.050f,.048f,.052f)*(e<0?.6f:1.f)+V(.40f,.25f,.13f)*(.22f*ss(-4,2,e));   // far bank, its trees and lamps
      F tr=2.f+7.5f*fbm2(sx/9,3,4,55);if(e>=2.f&&e<tr&&bank<4000)col=V(.022f,.028f,.022f)+V(.16f,.11f,.05f)*(expf(-(e-2)/2.5f)*(.4f+.6f*n2(sx/2,e/1.2f,57)));
      F k=sx/26,g=(k-floorf(k)-.5f)*26,q=sqrtf(g*g+(e-6.2f)*(e-6.2f));if(bank<4000)col=col+V(1.f,.74f,.42f)*(1.6f*expf(-q*q*1.4f)+.10f*expf(-q*.55f));}
    acc=acc+col;}im.at(x,y)=acc*(1.f/N);}});
 blur(im,W/8192.f*1.15f);save(im,v[2],1.25f,1.05f);}
