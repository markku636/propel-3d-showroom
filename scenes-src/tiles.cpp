#include "common.h"
// seamless 1024 px surface tiles; noise is wrapped by hashing coordinates modulo the period
static F pn(F x,F y,int per,int s){int i=floorf(x),j=floorf(y);F u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);auto h=[&](int a,int b){return rnd(((i+a)%per+per)%per,((j+b)%per+per)%per,s);};return mix(mix(h(0,0),h(1,0),u),mix(h(0,1),h(1,1),u),v);}
static F pf(F x,F y,int per,int o,int s){F a=1,t=0,n=0;for(int i=0;i<o;i++){t+=a*pn(x*per,y*per,per,s+i);n+=a;a*=.55f;per*=2;}return t/n;}
// nearest and second cell distance on a wrapped grid
static void cell(F x,F y,int per,int s,F&d1,F&d2,int&id){d1=d2=9;F X=x*per,Y=y*per;int i=floorf(X),j=floorf(Y);for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){int p=((i+a)%per+per)%per,q=((j+b)%per+per)%per;F cx=i+a+.15f+.7f*rnd(p,q,s),cy=j+b+.15f+.7f*rnd(p,q,s+1);F d=hypotf(X-cx,Y-cy);if(d<d1){d2=d1;d1=d;id=p*131+q;}else if(d<d2)d2=d;}}
int main(int c,char**v){const int N=1024;Im im(N,N);char k=v[1][0];
 if(k=='g'){ // grass seen from above: blades painted back to front
  vector<F>z(N*N,-1);for(auto&q:im.d)q=V(.030f,.040f,.014f);for(int i=0;i<52000;i++){F x=rnd(i,1)*N,y=rnd(i,2)*N,a=rnd(i,3)*6.283f,L=16+34*rnd(i,4),bend=(rnd(i,5)-.5f)*2.2f,w=.8f+1.5f*rnd(i,6),lv=F(i)/52000;F dry=ss(.62f,.95f,rnd(i,7)*.6f+.55f*pn(x/N*5,y/N*5,5,70));V col=mix(mix(V(.050f,.092f,.018f),V(.135f,.200f,.045f),rnd(i,8)),V(.30f,.27f,.11f),dry*.85f)*(.35f+.75f*lv);
   for(F t=0;t<1;t+=.6f/L){F b=a+bend*t;x+=cosf(b)*.6f;y+=sinf(b)*.6f;F ww=w*(1-t*.85f);for(int e=-2;e<=2;e++)for(int f=-2;f<=2;f++){F cov=cl(ww+.5f-hypotf(e,f));if(cov>0){int X=((int(x)+e)%N+N)%N,Y=((int(y)+f)%N+N)%N;V&q=im.at(X,Y);q=mix(q,col*(.62f+.5f*t),cov*.9f);}}}}
 }else par(N,[&](int y){for(int x=0;x<N;x++){F u=(x+.5f)/N,w=(y+.5f)/N;V col;
  if(k=='a'){F d1,d2;int id;cell(u,w,150,1,d1,d2,id);F st=ss(.52f,.30f,d1),t=rnd(id,5),big=pf(u,w,6,5,20);col=mix(V(.040f,.040f,.042f),mix(V(.075f,.075f,.077f),V(.185f,.180f,.170f),t*t),st*(.55f+.45f*rnd(id,9)))*(.82f+.36f*big);F e1,e2;int i2;cell(u+.02f*(pf(u,w,9,3,60)-.5f),w+.02f*(pf(u,w,9,3,64)-.5f),3,40,e1,e2,i2);}
  if(k=='s'){F b=pf(u,w,4,6,3),g=rnd(x,y,8),g2=pn(u*340,w*340,340,5);F rp=sinf((w*13+.55f*(pf(u,w,4,4,30)-.5f)*2.2f)*6.2832f);col=mix(V(.46f,.365f,.250f),V(.62f,.515f,.375f),b)*(.88f+.10f*g+.10f*g2)*(1+.075f*rp);if(rnd(x/3,y/3,99)<.0011f)col=mix(col,V(.80f,.76f,.70f),.8f);if(rnd(x/2,y/2,98)<.0016f)col=col*.55f;}
  if(k=='p'||k=='c'){ // pavers: 4 x 8 slabs in running bond (c = pale concrete, p = dark granite)
   int R=k=='p'?8:4,C=k=='p'?4:2;F ry=w*R;int r=floorf(ry);F rx=u*C+(r%2)*.5f;int q=((int)floorf(rx))%C;F fx=rx-floorf(rx),fy=ry-r;F gx=min(fx,1-fx)/C,gy=min(fy,1-fy)/R;F g=min(gx,gy)*N;F j=ss(1.2f,3.4f,g);F t=rnd(q,r,3);F m=pf(u,w,8,6,10+q*7+r*3),sp=rnd(x,y,6),s2=pn(u*256,w*256,256,12);
   if(k=='p'){col=mix(V(.088f,.090f,.098f),V(.150f,.150f,.156f),t)*(.80f+.35f*m);col=col*(.80f+.24f*s2+.16f*sp);col=col*(1+.45f*ss(.70f,.95f,pn(u*410,w*410,410,19)));col=mix(V(.022f,.022f,.025f),col,j);}
   else{col=mix(V(.40f,.375f,.335f),V(.50f,.475f,.430f),t)*(.80f+.36f*m)*(.93f+.09f*sp+.05f*s2);if(s2>.90f)col=col*.86f;col=mix(V(.16f,.14f,.115f),col,j);}
   col=col*(1+.10f*ss(9,3,g)*(fy<.5f?1:-1)*j);}
  im.at(x,y)=col;}});
 FILE*o=fopen(v[2],"wb");fprintf(o,"P6 %d %d 255\n",N,N);for(auto&q:im.d)for(F e:{q.x,q.y,q.z})fputc(int(cl(g2s(e))*255+.5f),o);fclose(o);}
