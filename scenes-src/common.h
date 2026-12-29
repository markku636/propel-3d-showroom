// Offline renderer for the far backgrounds. Everything is made from noise functions; no photo or map data goes in. Units: metres, y up, bike at the origin facing +x.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <thread>
#include <atomic>
#include <algorithm>
#include <functional>
#include <cstdint>
using namespace std;typedef float F;
struct V{F x,y,z;V(F a=0):x(a),y(a),z(a){}V(F a,F b,F c):x(a),y(b),z(c){}};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}static inline V operator*(V a,F b){return{a.x*b,a.y*b,a.z*b};}static inline V operator*(F b,V a){return a*b;}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline F len(V a){return sqrtf(dot(a,a));}static inline V nrm(V a){return a*(1/len(a));}
static inline F cl(F x,F a=0,F b=1){return x<a?a:x>b?b:x;}static inline F mix(F a,F b,F t){return a+(b-a)*t;}static inline V mix(V a,V b,F t){return a+(b-a)*t;}
static inline F ss(F a,F b,F x){F t=cl((x-a)/(b-a));return t*t*(3-2*t);}
static inline uint32_t hsh(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u*3u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;return h^(h>>13);}
static inline F rnd(int x,int y,int z=0){return hsh(x,y,z)*(1.f/4294967296.f);}
static inline F n2(F x,F y,int s=0){int i=floorf(x),j=floorf(y);F u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);return mix(mix(rnd(i,j,s),rnd(i+1,j,s),u),mix(rnd(i,j+1,s),rnd(i+1,j+1,s),u),v);}
static inline F n3(V p,int s=0){int i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);F u=p.x-i,v=p.y-j,w=p.z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);auto r=[&](int a,int b,int c){return hsh(i+a,j+b,(k+c)*7+s)*(1.f/4294967296.f);};
 return mix(mix(mix(r(0,0,0),r(1,0,0),u),mix(r(0,1,0),r(1,1,0),u),v),mix(mix(r(0,0,1),r(1,0,1),u),mix(r(0,1,1),r(1,1,1),u),v),w);}
static inline F fbm2(F x,F y,int o,int s=0,F g=.5){F a=1,t=0,n=0;for(int i=0;i<o;i++){t+=a*n2(x,y,s+i);n+=a;a*=g;F X=x*1.6f+y*1.2f+13.7f;y=-x*1.2f+y*1.6f+4.1f;x=X;}return t/n;}
static inline F ridge2(F x,F y,int o,int s=0){F a=1,t=0,n=0,w=1;for(int i=0;i<o;i++){F r=1-fabsf(2*n2(x,y,s+i)-1);r*=r;t+=a*r*w;n+=a;w=cl(r*1.6f);a*=.5f;F X=x*1.6f+y*1.2f+7.3f;y=-x*1.2f+y*1.6f+9.1f;x=X;}return t/n;}
static inline F fbm3(V p,int o,int s=0){F a=1,t=0,n=0;for(int i=0;i<o;i++){t+=a*n3(p,s+i);n+=a;a*=.5f;p=p*2.03f+V(3.1f,1.7f,5.3f);}return t/n;}
static inline F g2s(F c){c=cl(c);return c<=.0031308f?12.92f*c:1.055f*powf(c,1/2.4f)-.055f;}
static inline F tone(F x){x=max(0.f,x);return cl((x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f));}   // filmic curve
static void par(int n,function<void(int)>f){atomic<int>k{0};vector<thread>t;for(int i=0;i<4;i++)t.emplace_back([&]{for(int j;(j=k++)<n;)f(j);});for(auto&x:t)x.join();}
struct Im{int w,h;vector<V>d;Im(int a,int b):w(a),h(b),d(size_t(a)*b){}V&at(int x,int y){return d[size_t(y)*w+((x%w)+w)%w];}
 V get(F x,F y){x-=.5f;y-=.5f;y=cl(y,0,h-1.001f);int i=floorf(x),j=floorf(y);F u=x-i,v=y-j;int j1=min(j+1,h-1);return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j1),at(i+1,j1),u),v);}};
// az 0 = +z, 90 = +x, matching the viewer
static inline V dirOf(F az,F el){return{cosf(el)*sinf(az),sinf(el),cosf(el)*cosf(az)};}
static void blur(Im&a,F r){int R=ceilf(r*2.5f);vector<F>k;F s=0;for(int i=-R;i<=R;i++){k.push_back(expf(-i*i/(2*r*r)));s+=k.back();}for(F&q:k)q/=s;Im b(a.w,a.h);par(a.h,[&](int y){for(int x=0;x<a.w;x++){V c;for(int i=-R;i<=R;i++)c=c+a.at(x+i,y)*k[i+R];b.at(x,y)=c;}});par(a.h,[&](int y){for(int x=0;x<a.w;x++){V c;for(int i=-R;i<=R;i++)c=c+b.at(x,min(max(y+i,0),a.h-1))*k[i+R];a.at(x,y)=c;}});}
static void save(Im&a,const char*f,F ex,F sat=1.f){FILE*o=fopen(f,"wb");fprintf(o,"P6 %d %d 255\n",a.w,a.h);vector<unsigned char>q(size_t(a.w)*a.h*3);for(size_t i=0;i<a.d.size();i++){V c=a.d[i]*ex;c={tone(c.x),tone(c.y),tone(c.z)};F l=dot(c,V(.21f,.72f,.07f));c=mix(V(l),c,sat);F n=(hsh(i,7,3)*(1.f/4294967296.f)-.5f)/255;q[i*3]=cl(g2s(c.x)+n)*255+.5f;q[i*3+1]=cl(g2s(c.y)+n)*255+.5f;q[i*3+2]=cl(g2s(c.z)+n)*255+.5f;}fwrite(q.data(),1,q.size(),o);fclose(o);}
// ---- sky with volumetric fair-weather clouds
struct Sky{V sun,zen,hor,glow;F glowK;V sunC;F base,top,cover,scale;V camb;int seed;
 V clear(V d)const{F e=max(d.y,0.f),t=powf(1-e,3.2f),m=max(0.f,dot(d,sun));V c=mix(zen,hor,t*.92f);c=c+glow*(powf(m,6)*glowK*.35f*(.35f+.65f*t))+glow*(powf(m,60)*glowK*.6f)+sunC*(powf(m,2600)*3.f);return c;}
 F dens(V p,bool fine)const{F h=(p.y-base)/(top-base);if(h<=0||h>=1)return 0;V q=p*(1/scale);F c=fbm3(V(q.x,q.y*.6f,q.z),4,seed);F sh=ss(0,.10f,h)*(1-ss(.35f,1.f,h));F d=c-(1-cover)-(1-sh)*.34f;if(d<=-.08f)return 0;if(fine)d-=(1-fbm3(q*6.5f,3,seed+40))*.13f*(1-d);return cl(d*7);}
 // returns colour and how much of the clear sky shows through
 V clouds(V o,V d,F&T,F jit)const{T=1;V L;if(d.y<.012f)return L;F t0=(base-o.y)/d.y,t1=(top-o.y)/d.y;if(t0>60000)return L;int N=52;F s=(t1-t0)/N;s=min(s,900.f);F t=t0+s*jit;for(int i=0;i<N&&T>.02f&&t<t1;i++,t+=s){V p=o+d*t;F q=dens(p,true);if(q<=.001f)continue;F od=0,ls=(top-base)*.10f;for(int j=0;j<5;j++){V a=p+sun*(ls*(j+.5f)*(1+j*.35f));od+=dens(a,j<2)*ls*(1+j*.35f);}
   F sig=.0042f;F lt=expf(-od*sig*1.0f)*.75f+expf(-od*sig*.22f)*.28f,m=dot(d,sun);F ph=.72f+.9f*powf(max(0.f,m),8);F h=(p.y-base)/(top-base);V c=sunC*(lt*ph)+camb*(.55f+.75f*h);F a=1-expf(-q*sig*s*1.35f);F fade=ss(52000,9000,t);L=L+mix(hor*1.02f,c,fade)*(T*a*fade);T*=1-a*fade;}return L;}
};
