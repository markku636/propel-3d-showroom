// The riders themselves: shapes from rider.json, what they wear (painted by a shader from a table with one row per rider), and how they move.
import * as THREE from 'three';
import {look,FIRST,LENS} from './kits.js?v=01020640';
const ROW=12,MAX=6;
export const NIGHT={value:0},TIME={value:0};      // 1 on the city circuit at night: reflective and glowing parts light up
// ---- one row per rider: 0 body colour, skin tone / 1 second colour, sleeves / 2 third colour, outfit / 3 shorts, beard / 4 socks, hair style / 5 shoes, lens / 6 gloves, number / 7 hair colour, helmet / 8 shoulders, waist, hips, eyes / 9 how visible / 10 helmet colour, own colours or as the jersey / 11 its second colour
export const table=()=>({value:Array.from({length:ROW*MAX},()=>new THREE.Vector4(1,1,1,1))});
export const visible=(tab,i)=>tab.value[i*ROW+9];      // x: 1 there, 0 melted away
const C=new THREE.Color(),NUM=[25,12,31,46,58,63];
export function wear(tab,i,code,bike){const k=look(code,bike),T=tab.value;k.worn=k.helmet>4&&!tab.caps?[0,1,0,0][k.helmet-5]:k.helmet;const put=(r,h,w)=>{C.set(h);T[i*ROW+r].set(C.r,C.g,C.b,w)};[[k.c[0],k.tone],[k.c[1],k.sleeve],[k.c[2],k.pattern],[k.c[3],k.beard],[k.socks,k.hair],[k.shoes,k.lens],[k.gloves,NUM[i]],[k.hairColour,k.worn]].forEach(([h,w],r)=>put(r,h,w));T[i*ROW+8].set(k.sh,k.wa,k.hi,k.eyes);put(10,k.h[0],k.hat);put(11,k.h[1],k.surface||0);return k}
const vec=h=>{C.set(h);return`vec3(${C.r.toFixed(4)},${C.g.toFixed(4)},${C.b.toFixed(4)})`};

// ---- vertex side: one knee or elbow bends softly, gear that was not chosen shrinks to a point, shoulders and hips follow the build
const VARS=`attribute float iS;
#ifdef BENDS
attribute float iK;
#endif
attribute vec3 aCol;attribute vec2 aTint;uniform vec4 uR[${ROW*MAX}];uniform float uTime;
// two kinds of helmet share one shell: 0 vented, 1 and 2 smooth, 3 long tail, 4 with a peak; 5 to 7 are in helmets.json
#define HAT(h) (h<1.5?h:h-1.)
`;
const JOINT=`float kj=floor(aTint.x*25.5+.5);
#ifdef BENDS
float J=kj==5.?475.:325.,S=kj==5.?78.:50.,w=iK*smoothstep(J-S,J+S,position.y),cw=cos(w),sw=sin(w);
#endif
`;
const NORM=`{${JOINT}
#ifdef BENDS
objectNormal.xy=vec2(objectNormal.x*cw-objectNormal.y*sw,objectNormal.x*sw+objectNormal.y*cw);
#endif
}`;
const POS=`{${JOINT}
#ifdef BENDS
vec2 q=vec2(position.x,position.y-J);transformed.xy=vec2(q.x*cw-q.y*sw,q.x*sw+q.y*cw+J);
#else
int ri=int(iS+.5)*${ROW};vec4 fit=uR[ri+8];
if(kj<1.5){float t=(position.x+225.)*.9131+(position.y-885.)*.4078;transformed.z*=mix(mix(fit.z,fit.y,smoothstep(20.,170.,t)),fit.x,smoothstep(330.,540.,t));}
else if(kj<2.5){transformed.z*=1.-(1.-fit.x)*1.1*smoothstep(1262.,1205.,position.y);float nk=smoothstep(1212.,1140.,position.y)*smoothstep(520.,470.,position.x);transformed.x-=52.*nk;transformed.y+=22.*nk;}
float mk=floor(aCol.x*255.+.5);if(mk>15.&&(abs(kj-3.5)<.6||kj==6.)){float kd=floor(mk/16.),no=mod(mk,16.);float on=kd<1.5?HAT(uR[ri+7].w):kd<2.5?fit.w+1.:uR[ri+4].w+1.;if(abs(no-on)>.5)transformed=vec3(446.,1290.,0.);
 else if(kd>2.5&&position.x<345.){float f=(345.-position.x)/120.;transformed.z+=f*f*(26.*sin(uTime*7.+iS)+9.*sin(uTime*12.3+iS*2.));transformed.y+=f*f*8.*sin(uTime*9.1+iS*3.);}}
#endif
}`;

// ---- fragment side
const SUIT=`
#define U(k) uR[vI*${ROW}+k]
float ln(float w,float d){float a=max(fwidth(d),.001);return clamp((w-abs(d))/a+.5,0.,1.)*min(1.,2.*w/a);}
float up(float d){float a=max(fwidth(d),.001);return clamp(d/a+.5,0.,1.);}
float hv(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hv(i),hv(i+vec3(1,0,0)),f.x),mix(hv(i+vec3(0,1,0)),hv(i+vec3(1,1,0)),f.x),f.y),mix(mix(hv(i+vec3(0,0,1)),hv(i+vec3(1,0,1)),f.x),mix(hv(i+vec3(0,1,1)),hv(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// nearest cell: distance to its border, and a number of its own
vec2 cell(vec2 x){vec2 n=floor(x),f=x-n,mg=vec2(0.),mr=vec2(0.);float d=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h2(n+g)-f;float e=dot(r,r);if(e<d){d=e;mr=r;mg=g;}}float b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(i,j),r=g+h2(n+g)-f;if(dot(mr-r,mr-r)>1e-5)b=min(b,dot(.5*(mr+r),normalize(r-mr)));}return vec2(b,h2(n+mg+7.).x);}
float tri(float x){return abs(fract(x)-.5)*2.;}
vec3 gEm=vec3(0.);float gIr=0.,gLens=0.,gSkin=0.;
// the drawing on the cloth. u.x runs along the body in mm, from the hips (0) over the shoulders (600) and on down the sleeves; u.y runs round it, 0 in the middle of the back
vec3 suit(vec2 u,float o,inout float ro){vec3 A=U(0).rgb,B=U(1).rgb,K=U(2).rgb,c=A;float s=u.x,w=u.y,W=176.*(1.-cos(min(w,352.)/112.));   // W: as w, but level where left meets right, so that lines run round the body without a kink
 // two colours that meet on a slant, with the lines of the edge getting thinner
 if(o<.5){float v=s-W*.36-262.;c=mix(A,B,up(v));for(int i=0;i<4;i++){float a=float(i);c=mix(c,B,ln(6.2-a*1.7,v+15.+a*(15.-a*.6)));}c=mix(c,K,ln(1.5,v-13.));}
 // small six-sided cells that come and go, and one line that changes with the angle
 else if(o<1.5){vec2 q=vec2(s,w)/vec2(11.,12.7),a=mod(q,vec2(1.,1.732))-vec2(.5,.866),b=mod(q+vec2(.5,.866),vec2(1.,1.732))-vec2(.5,.866),g=abs(dot(a,a)<dot(b,b)?a:b);float hx=max(g.x,g.x*.5+g.y*.866),m=smoothstep(.35,.75,vn(vec3(s*.006,w*.008,7.))),k=up(.40-hx)*m;c=mix(A,B,k*.55);ro=mix(.62,.40,k);float v=s-W*.30;gIr=max(ln(2.2,v-330.),ln(.9,v-341.));gEm+=K*gIr*.08*uNight;}
 // lines of equal height, as on a map of hills
 else if(o<2.5){float n=vn(vec3(s*.0068,w*.0076,2.))+.35*vn(vec3(s*.016,w*.018,9.)),x=n*8.5,f=max(fwidth(x),.001),d=abs(fract(x)-.5),thick=mod(floor(x),4.)<.5?1.:0.,l=clamp((mix(.020,.052,thick)+f*.35-abs(.5-d))/f+.5,0.,1.)*clamp(1.5-f*2.2,0.,1.);float g=smoothstep(60.,560.,s+40.*sin(w*.012));vec3 n2=mix(B,K,g);c=mix(A*.85,A*1.25+.004,smoothstep(0.,600.,s));l*=.35+.65*smoothstep(.25,.8,vn(vec3(s*.005,w*.006,30.)));c=mix(c,n2,l);gEm+=n2*l*(.05+1.3*uNight);}
 // dark stone; the veins are widest and warmest at the hem
 else if(o<3.5){vec3 q=vec3(s*.0105,w*.0125,4.);q.xy+=.55*vec2(vn(q*1.9+5.),vn(q*1.9+17.));float a=abs(vn(q)-.5)*2.,b=abs(vn(q*2.6+9.)-.5)*2.,heat=smoothstep(430.,-20.,s+90.*(vn(q*.6+31.)-.5)),fa=fwidth(a)+.002;float l=max(smoothstep(.02+.085*heat+fa,.0,a),.6*smoothstep(.01+.06*heat+fa,.0,b))*smoothstep(0.,.25,heat);vec3 fire=mix(B,K,smoothstep(.35,1.,l*heat*1.2));c=A*(.80+.45*vn(q*3.1+3.));c=mix(c,B*.55,smoothstep(.36,.0,a)*heat*.55);c=mix(c,fire,l);gEm+=fire*l*heat*(.10+.9*uNight);ro=.62;}
 // flat three-cornered pieces, pale on the shoulders and deeper towards the hem
 else if(o<4.5){vec2 q=vec2(s*.8+w*.2,w)/62.;q.x+=q.y*.5;vec2 i=floor(q),f=q-i;float t=step(1.,f.x+f.y),n=hv(vec3(i+17.,t*3.+2.)),g=clamp((430.-s)/470.+(n-.5)*.75,0.,1.);c=mix(A,K,smoothstep(.05,.55,g));c=mix(c,B,smoothstep(.55,1.05,g));c*=.95+.09*hv(vec3(i+3.,t+11.));float e=min(abs(f.x+f.y-1.)*.7,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));c=mix(c,A,smoothstep(.022,.0,e)*.35);ro=.50+.22*n;}
 // one soft change of colour, with a little grain
 else if(o<5.5){float g=s+26.*sin(w*.013+.6)+7.*(hv(floor(vec3(s,w,1.)*1.6))-.5);c=mix(A,B,smoothstep(20.,300.,g));c=mix(c,K,smoothstep(270.,590.,g));}
 // woodland shapes in tones close to each other
 else if(o<6.5){vec3 q=vec3(s*.0085,w*.0125,3.);float a=vn(q+.35*vn(q*2.3))+.28*vn(q*2.9),b=vn(q*1.25+20.)+.28*vn(q*3.3+8.);c=mix(A,mix(A,B,.62),up((a-.60)*50.));c=mix(c,B,up((a-.80)*50.));c=mix(c,mix(A,K,.20),up((b-.80)*50.)*.8);ro=.78;}
 // one jagged edge right round the body
 else if(o<7.5){float x=w/118.+.25,f=fract(x),j=mix(f*1.25,(1.-f)*5.,step(.8,f))*62.,v=s-250.-j-w*.10;c=mix(B,A,up(v));c=mix(c,K,ln(2.4,v+9.));c=mix(c,A,ln(1.3,v+20.)*.8);}
 else if(o<8.5)c=A;   // plain; the second colour is for the sleeves
 // a band across the chest
 else{float v=s-W*.05-405.;c=mix(A,B,ln(25.,v));c=mix(c,K,ln(2.6,abs(v)-35.));}
 return c;}
// two figures on a white square, as race numbers are
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float digit(vec2 p,int n){int m=n==0?119:n==1?36:n==2?93:n==3?109:n==4?46:n==5?107:n==6?123:n==7?37:n==8?127:111;float d=9.;vec2 a=vec2(-.42,.9),b=vec2(.42,.9),e=vec2(-.42,0.),f=vec2(.42,0.),g=vec2(-.42,-.9),h=vec2(.42,-.9);if((m&1)>0)d=min(d,seg(p,a,b));if((m&2)>0)d=min(d,seg(p,a,e));if((m&4)>0)d=min(d,seg(p,b,f));if((m&8)>0)d=min(d,seg(p,e,f));if((m&16)>0)d=min(d,seg(p,e,g));if((m&32)>0)d=min(d,seg(p,f,h));if((m&64)>0)d=min(d,seg(p,g,h));return d;}
vec3 tone(float t){return t<.5?mix(vec3(.640,.375,.262),vec3(.330,.158,.088),t*2.):mix(vec3(.330,.158,.088),vec3(.066,.030,.019),t*2.-1.);}
vec3 lensA(int i){${LENS.map((l,i)=>`if(i==${i})return ${vec(l[1])};`).join('')}return vec3(.02);}
vec3 lensB(int i){${LENS.map((l,i)=>`if(i==${i})return ${vec(l[2])};`).join('')}return vec3(.1);}
void body(inout vec3 c,inout float me,inout float ro){vec3 p=vP,A=U(0).rgb,B=U(1).rgb,K=U(2).rgb,D=U(3).rgb,skin=tone(U(0).w);float k=floor(vCode+.5),z=abs(p.z),o=U(2).w,sleeve=U(1).w;me=0.;ro=.7;
 if(k<1.5){float t=(p.x+225.)*.9131+(p.y-885.)*.4078,h=-(p.x+225.)*.4078+(p.y-885.)*.9131,w=atan(z,h-18.)*112.,wl=t-34.-10.*cos(z*.02)-26.*smoothstep(50.,130.,z)-84.*smoothstep(10.,-62.,h);
  c=suit(vec2(t,w),o,ro);
  // cut: a lighter weave under the arms, seams from the collar to the arms, three pockets
  float sd=smoothstep(138.,146.,w)*(1.-smoothstep(226.,236.,w))*step(t,500.),wv=clamp(1.6-fwidth(t)*.9,0.,1.);vec2 mh=fract(vec2(t,w)/4.2)-.5;c*=1.-.10*sd;c*=1.-.35*sd*wv*up(.20-length(mh));c*=1.-.30*ln(.8,t-672.+w*1.02)*step(w,190.);
  if(h>20.){float pk=max(ln(.9,t-168.+6.*cos(p.z*.03)),ln(.7,abs(p.z)-46.)*step(t,166.))*step(60.,t);c*=1.-.38*pk*step(z,112.);}
  float bib=1.-up(wl);c=mix(c,D,bib);gEm*=1.-bib;gIr*=1.-bib;ro=mix(ro,.62,bib);c=mix(c,D*.6+A*.25,ln(5.,wl-5.)*.55);c=mix(c,K,ln(.9,wl-11.)*step(.5,o)*.9);
  // number on the pockets, zip, collar
  vec2 q=vec2(p.z,t-112.)*vec2(1.18,1.);float pl=max(abs(q.x)-64.,abs(q.y)-46.);if(h>20.&&pl<6.){float r=length(max(abs(q)-vec2(57.,39.),0.))-7.;c=mix(c,vec3(.80,.80,.78),up(-r));c=mix(c,vec3(.12),ln(.55,r)*.55);gEm*=up(r);gIr*=up(r);int n=int(U(6).w+.5);vec2 e=vec2(q.x-q.y*.06,q.y*.86)/29.;float dg=min(digit(e-vec2(-.80,0.),n/10),digit(e-vec2(.80,0.),n%10));c=mix(c,vec3(.012),up(.185-dg)*up(-r));ro=mix(ro,.55,up(-r));}
  float fr=1.-up(h);c=mix(c,mix(c*.30,vec3(.10),.35),fr*ln(1.5,p.z)*up(t-60.));float co=t+h*.10;c=mix(c,vec3(.52),fr*up(2.6-abs(p.z))*up(5.-abs(co-664.)));vec3 cc=o<.5?B:A;c=mix(c,cc*.82,up(co-684.));c=mix(c,mix(B,K,step(.5,o)),ln(1.3,co-699.));c=mix(c,skin,up(co-706.));ro=mix(ro,.5,up(co-706.));gEm*=1.-up(co-684.);gIr*=1.-up(co-684.);}
 else if(k<2.5){c=skin;ro=.50;gSkin=1.;vec3 hc=U(7).rgb;float st=U(4).w,bald=step(3.5,st),fx=up(p.x-540.);
  // blood under the skin: cheeks, nose, ears and round the eyes; a little yellow on the forehead, blue-grey on the jaw
  vec3 warm=vec3(1.10,.74,.66);float n1=vn(p*.05),n2=vn(p*.45);c*=.95+.10*n1;c*=.975+.05*n2;
  float ck=smoothstep(27.,4.,length((p-vec3(570.,1254.,sign(p.z)*39.))*vec3(.7,1.15,1.))),ns=smoothstep(17.,4.,length(p-vec3(601.,1257.,0.))),er2=smoothstep(74.,82.,z)*up(1300.-p.y);
  c=mix(c,c*warm,clamp(ck*(.22+.16*n1)+ns*.42+er2*.5,0.,1.));c=mix(c,c*vec3(.93,.80,.78),smoothstep(20.,13.,length((p-vec3(566.,1279.,sign(p.z)*30.))*vec3(.8,1.1,.75)))*.18);c=mix(c,c*vec3(1.03,1.0,.92),smoothstep(1300.,1318.,p.y)*.5);
  c*=mix(.86,1.,smoothstep(1184.,1208.,p.y+(p.x-560.)*.2));ro=mix(ro,.40,max(ns,smoothstep(1306.,1316.,p.y)*fx)*.7);
  // lips
  float ly=1224.6+z*z*.006,lw=max(0.,1.-z*z/506.),lt=sqrt(lw),lu=3.9*lt+1.*exp(-(z-5.)*(z-5.)/16.)+3.6*lt+.4,ll=9.8*lt+.5,Y=p.y-ly,lm=smoothstep(.9,-.5,Y>0.?Y-lu:-Y-ll)*smoothstep(22.8,19.5,z)*fx;
  float lp=length((vec2(p.y,p.z)-vec2(1224.5,0.))*vec2(1.,.50)),be=U(3).w,jaw=smoothstep(1240.,1222.,p.y-(560.-p.x)*.34+(z-20.)*.05)*smoothstep(462.,486.,p.x)*smoothstep(1166.,1184.,p.y+(p.x-520.)*.1),mo=smoothstep(7.5,3.5,abs(p.y-1236.+z*.12))*smoothstep(33.,24.,z)*step(562.,p.x);float gr=.6+.4*vn(p*vec3(.9,.35,.9));
  if(be>.5){float q=max(jaw,mo)*smoothstep(7.,10.5,lp+step(p.x,568.)*20.);c=mix(c,mix(hc*.8,skin*.45,be<1.5?.55:0.),clamp(q*(be<1.5?.62:1.)*(be<1.5?gr:1.),0.,1.)*(.75+.25*gr));ro=mix(ro,.75,q*.7);}else c*=mix(vec3(1.),vec3(.90,.91,.93),max(jaw,mo)*.55);
  vec3 lc=skin*mix(vec3(.90,.68,.65),vec3(.99,.76,.72),smoothstep(.5,-4.,Y));lc*=.93+.10*vn(vec3(p.y*.25,p.z*1.6,2.));c=mix(c,lc,lm*.85);ro=mix(ro,.34,lm);c=mix(c,skin*vec3(.16,.06,.05),smoothstep(1.15,.35,abs(Y))*smoothstep(23.5,20.,z)*fx*.85);
  c*=1.-.75*smoothstep(2.9,1.6,length((p.yz-vec2(1248.,sign(p.z)*4.7))*vec2(1.25,.9)))*step(585.,p.x);     // nostrils
  // brows, drawn hair by hair
  float bz=clamp((z-11.)/36.,0.,1.),by=1295.8+5.2*sin(bz*2.35)-2.8*bz*bz,bh=mix(3.6,1.5,bz*bz)*smoothstep(0.,.10,bz)*smoothstep(1.,.93,bz);float bq=(p.y-by)-(bh>0.?0.:9.),hs=vn(vec3((z-p.y*(.5-bz))*.9,p.y*.35,sign(p.z)*4.));c=mix(c,mix(hc*.65,skin*.25,.25),smoothstep(bh+.5,bh-1.1,abs(bq))*step(540.,p.x)*(.60+.40*hs)*step(.01,bh)*.92);
  gAo=mix(gAo,1.,.45*smoothstep(26.,8.,length((p-vec3(566.,1273.,sign(p.z)*29.))*vec3(.6,1.2,.8))));
  // eyes
  vec3 e=p-vec3(560.,1282.5,sign(p.z)*29.6);float r=length(e),eq=e.z*sign(p.z)/13.6,op=1.-eq*eq,hi=4.5*op+.9*eq+.2;
  if(r<12.9&&e.x>2.5&&abs(eq)<1.03){float ir=length(vec2(e.y+.1,e.z-sign(p.z)*-.6));vec3 ic=mix(vec3(.060,.026,.011),vec3(.145,.068,.028),smoothstep(5.8,2.4,ir)*(.55+.45*vn(vec3(atan(e.y,e.z)*7.,ir*.4,1.))));if(st<4.5&&hc.b>hc.r*1.3)ic=ic.bgr*1.3;c=mix(vec3(.70,.665,.63),vec3(.60,.42,.38),smoothstep(.62,1.,abs(eq))*.7);c=mix(c,ic,smoothstep(6.15,5.75,ir));c*=1.-.6*smoothstep(1.1,0.,abs(ir-5.9));c=mix(c,vec3(.006),smoothstep(2.7,2.2,ir));c*=mix(.42,1.,smoothstep(0.,4.2,hi-e.y));ro=.10;gSkin=0.;}
  else if(e.x>-2.){float la=smoothstep(1.9,.3,abs(e.y-hi-.8))*smoothstep(1.16,1.0,abs(eq))*step(r,17.5);c=mix(c,vec3(.018,.011,.009),la*.92);float lo=-3.7*op+.9*eq+.2;c=mix(c,c*vec3(.55,.40,.38),smoothstep(1.3,.2,abs(e.y-lo+.5))*smoothstep(1.05,.9,abs(eq))*step(r,17.)*.6);}
  float hair=up(452.-p.x+(vn(p*.12)-.5)*10.)*up(p.y-1226.+(vn(p*.15)-.5)*12.)*(1.-smoothstep(76.5,78.,z));c=mix(c,mix(hc,skin*.72,bald),hair*mix(1.,.6,bald));gSkin*=1.-hair;
  float y=1290.-p.y;float sp=up(z-36.)*up(y)*max(ln(4.6,p.x-478.-y*.20),ln(4.6,p.x-430.-y*.86)*up(74.-y))*(1.-smoothstep(75.,77.,z)*step(p.x,470.))*step(U(7).w,7.5);c=mix(c,vec3(.014)+.012*step(.5,fract(p.y*.4)),sp);ro=mix(ro,.8,max(hair,sp));gSkin*=1.-sp;}
 else if(k<3.5){vec2 a=p.xy-vec2(444.,1311.);float x=a.x*.9888-a.y*.1494,y=a.x*.1494+a.y*.9888,s=300.-x*1.5,in_=length(vec3(x/139.,y/83.,z/82.)),hel=U(7).w;c=suit(vec2(s,z*1.5+40.),o,ro);
  if(o<.5){c=mix(A,B,up(z-36.-x*.05)*(1.-up(z-40.-x*.05)));c=mix(c,B,up(-x-60.+z*.5));}else if(o<1.5){c=A;gIr=max(ln(2.4,z-36.-x*.05),ln(2.,x+98.-z*.35));}else if(o>4.5&&o<5.5){s=300.-x*2.2;c=mix(K,B,smoothstep(120.,330.,s));c=mix(c,A,smoothstep(330.,560.,s));}
  ro=o>.5&&o<1.5?.42:.17;if(U(10).w>.5){vec3 H=U(10).rgb,J=U(11).rgb;gEm=vec3(0.);gIr=0.;ro=.17;c=mix(H,J,up(z-20.-x*.04)*(1.-up(z-33.-x*.10)));c=mix(c,J,up(-x-60.-y*.9+z*.35));if(x>118.&&hel>3.5&&y>-10.)c=J;if(hel>4.5)c=mix(H,J,hel<5.5?up(20.+(x+30.)*.10+z*.02-y)*up(38.-x)*up(z-50.):hel<6.5?max(up(-x-112.-y*.12),ln(1.6,z-52.-(x+20.)*.10)*up(60.-x)):up(25.-x*.03-z));D=J;K=J;}
  float sf=U(11).w;if(sf>1.5){ro=.20;gIr=max(gIr,.09);}else if(sf>.5)ro=max(ro,.56);
  float rim=y+40.;c=mix(c,mix(K,D,.0),ln(2.4,p.y-mix(1277.,1306.,smoothstep(455.,520.,p.x)))*step(.5,o)*up(p.x-400.));
  float hr=hel<.5||hel>3.5&&hel<5.5||hel>6.5?1.:0.;vec3 ax=vec3(155.,mix(97.,102.,hr),mix(93.,96.,hr));float kq=length(vec3(x,y,z)/ax),dd=kq*(kq-1.)/length(vec3(x,y,z)/ax/ax);float dk=max(up(1.045-in_),x>-55.&&hel<4.5?up(-2.6-dd):up((vCol.y-.5)*8.));c=mix(c,vec3(.010),dk);ro=mix(ro,.85,dk);gEm*=1.-dk;gIr*=1.-dk;}
 else if(k<4.5){if(vCol.y>.5){c=mix(D,K,step(.5,o));if(o<.5)c=vec3(.012);me=0.;ro=.22;}else{gLens=1.;c=vec3(.02);me=1.;ro=.035;}}
 else if(k<5.5){float w=abs(atan(p.z,p.x)),a=w*66.,hem=p.y-392.;c=skin*vec3(.77,.68,.645);gSkin=1.;vec3 q=vec3(p.x,p.y*.32,p.z);c*=1.+.16*(vn(p*.02)-.5);c=mix(c,skin*vec3(.90,.80,.76),smoothstep(26.,10.,length((p-vec3(60.,470.,0.))*vec3(.4,1.,.9)))*.35);ro=.42;
  float r2=.7;vec3 g=suit(vec2(560.-p.y*1.1,a),o,r2),L=D;float pat=o>.5&&o<1.5?1.:0.,sh=1.-up(hem);vec3 e0=gEm;L=mix(D,g,pat);gEm=e0*pat*sh;L=mix(L,L*.72+.012,smoothstep(1.42,1.46,w)*(1.-smoothstep(2.0,2.04,w)));gIr*=(o>.5&&o<1.5?1.:0.)*sh*step(230.,p.y);c=mix(c,L,sh);gSkin*=(1.-sh)*(1.-up(p.y-718.));ro=mix(ro,mix(.60,r2,pat),sh);float gb=up(p.y-346.)*sh,gf=clamp(1.5-fwidth(p.y)*.8,0.,1.);c=mix(c,D*.75+.006,gb);c=mix(c,mix(B,K,step(.5,o)),ln(1.8,p.y-341.)*sh);c=mix(c,c*1.7+.012,gb*gf*up(.26-length(fract(vec2(p.y,a)/5.5)-.5)));
  float top=p.y-718.,so=up(top);vec3 S=U(4).rgb;S=mix(S,mix(B,K,step(.5,o)),max(ln(7.,top-16.),ln(2.2,top-32.)));c=mix(c,S,so);ro=mix(ro,.86,so);if(o>1.5&&o<2.5){float m=max(ln(7.,top-16.),ln(2.2,top-32.));gEm+=K*m*(.1+1.5*uNight);}}
 else if(k<6.5){c=U(7).rgb*(.55+.75*vn(p*vec3(.14,.5,.5)));ro=.52;c*=mix(1.,.6,step(p.y,1200.)*0.);}
 else if(k<7.5){c=U(5).rgb;ro=.30;if(vCol.y>.5){c=mix(vec3(.55),K,step(.5,o)*.8);me=.85;ro=.28;}else{float f=-109.+10.*exp(-(p.x-28.)*(p.x-28.)/1600.);c=mix(c,mix(B,K,step(.5,o)),up(-p.x-20.-p.y*.25)*.0);vec3 T=mix(B,K,step(.5,o));c=mix(c,T,ln(3.,p.x+6.+p.y*.30)*up(z-14.));c=mix(c,T,ln(2.,p.x-6.+p.y*.30)*up(z-14.));vec2 g=fract(p.xz/9.)-.5;c=mix(c,c*.12,up(.22-length(g))*up(p.x-122.-z*.5)*up(30.-z)*up(p.y+99.));
   if(o>1.5&&o<2.5)gEm+=K*(ln(3.,p.x+6.+p.y*.30)*up(z-14.))*(.1+1.4*uNight);float so=1.-up(p.y-f-5.5);vec2 cb=floor((p.xz+p.y*.3)/5.);c=mix(c,vec3(.011+.010*mod(cb.x+cb.y,2.)),so);ro=mix(ro,.22,so);c=mix(c,vec3(.02),up(p.y+6.)*0.);}}
 else if(k<8.5){float w=abs(atan(p.z,p.x)),end=mix(292.,1e4,sleeve);c=skin*vec3(.77,.68,.645)*(1.+.16*(vn(p*.02)-.5));c=mix(c,c*vec3(1.05,.84,.80),smoothstep(46.,14.,abs(p.y-326.))*smoothstep(1.1,.3,w)*.7);ro=.46;float r2=.7;vec3 g=suit(vec2(600.-p.y*.9,w*52.+60.),o,r2);if(o<.5){g=B;gEm*=0.;}if(o>7.5&&o<8.5)g=B;float on=1.-up(p.y-end);c=mix(c,g,on);ro=mix(ro,r2,on);gEm*=on;gIr*=on;gSkin=1.-on;float cb=up(p.y-end+30.)*on,cf=clamp(1.5-fwidth(p.y)*.8,0.,1.);vec3 cu=mix(g*.80,g*.62+.01,step(.25,dot(g,vec3(.33))));c=mix(c,cu,cb);c=mix(c,c*.72+.015,cb*cf*up(.24-length(fract(vec2(p.y,w*46.)/5.)-.5)));c=mix(c,o<.5?A:mix(B,K,step(.5,o)),ln(1.7,p.y-end+33.)*on);
  float gl=up(p.y-596.);c=mix(c,U(6).rgb,gl);gSkin*=1.-gl;ro=mix(ro,.7,gl);gEm*=1.-gl;gIr*=1.-gl;}
 else if(k>10.5){c=vCol.y<.25?U(10).rgb:vCol.y<.75?U(11).rgb:vec3(.86,.89,.91);ro=.58;}   // the top hat: felt, ribbon, letters
 else{c=U(6).rgb;ro=.62;if(p.y>300.){c=mix(c,K,up(p.y-648.)*ln(16.,p.x-548.-(z-197.)*.3));}else c=mix(c,K,up(p.y-22.)*ln(9.,p.x+22.));}}
// the colour of a coated lens, or of a line that changes with the angle
vec3 film(float x){return .5+.5*cos(6.2832*(vec3(0.,.33,.67)+x));}
// height of folds, seams, ribs and veins in mm
float fr(vec3 q){float a=1.-abs(2.*vn(q)-1.);return a*a*a;}
float hgt(vec3 p){float k=floor(vCode+.5),z=abs(p.z),h=0.;
 if(k<1.5){float t=(p.x+225.)*.9131+(p.y-885.)*.4078,e=-(p.x+225.)*.4078+(p.y-885.)*.9131;if(t>700.)return 0.;float side=smoothstep(60.,-10.,e);h+=1.5*fr(vec3((t+e*.4)*.030,e*.010,p.z*.009))*(.12+.7*max(side,smoothstep(170.,60.,t)))*smoothstep(28.,60.,t);h+=2.6*fr(vec3((t-e*.8)*.026,z*.012,3.))*smoothstep(90.,20.,abs(t-520.))*smoothstep(80.,130.,z);h-=.9*smoothstep(2.6,0.,abs(z-104.+t*.03))*step(40.,t);h-=1.2*smoothstep(3.,0.,z)*smoothstep(30.,10.,t);h+=1.1*smoothstep(3.,0.,abs(t-34.-10.*cos(z*.02)-26.*smoothstep(50.,130.,z)-84.*smoothstep(10.,-62.,e)));float ww=atan(z,e-18.)*112.;h-=.8*smoothstep(2.2,0.,abs(t-672.+ww*1.02))*step(ww,190.);h+=.035*sin((t-ww*.35)*1.5)*smoothstep(480.,520.,t)*step(t,680.);if(e>20.){if(z<112.&&t>60.){h+=1.3*smoothstep(3.,0.,t-168.+6.*cos(p.z*.03))*smoothstep(150.,166.,t);h-=.7*smoothstep(1.8,0.,abs(z-46.))*step(t,166.);}float pl=max(abs(p.z)*1.18-64.,abs(t-112.)-46.);h+=.8*smoothstep(1.5,-.5,pl);}}
 else if(k<2.5){float y=1290.-p.y;if(z>75.&&p.x<472.)y=-1.;h+=.05*vn(p*1.1)*step(1190.,p.y);if(z>36.&&y>0.&&U(7).w<7.5)h+=1.5*max(smoothstep(4.9,3.9,abs(p.x-478.-y*.20)),smoothstep(4.9,3.9,abs(p.x-430.-y*.86))*step(y,74.));}
 else if(k>4.5&&k<5.5){if(p.y<390.){h+=1.1*fr(vec3(p.y*.028,atan(p.z,p.x)*1.3,1.))*smoothstep(200.,30.,p.y);h-=.8*smoothstep(3.,0.,abs(z-54.+p.y*.02));h+=.9*smoothstep(386.,390.,p.y);}else if(p.y>716.){float a=atan(p.z,p.x+3.);h+=.45*sin(a*44.)*smoothstep(750.,758.,p.y)+.8;}}
 else if(k>7.5&&k<8.5){float en=mix(292.,590.,U(1).w);if(p.y<en){h+=.12*sin(atan(p.z,p.x)*64.+p.y*.10)*smoothstep(-20.,20.,p.y)*smoothstep(en-36.,en-60.,p.y)+.9*smoothstep(en,en-3.,p.y);h+=1.2*fr(vec3(p.y*.03,atan(p.z,p.x),9.))*smoothstep(80.,20.,abs(p.y-325.))*U(1).w;}else if(p.y>596.)h+=.9;}
 else if(k>5.5&&k<6.5)h+=.9*sin(p.z*1.6+3.*vn(p*.05));
 return h;}
vec3 relief(vec3 N){vec3 dx=dFdx(vP),dy=dFdy(vP);float w=max(length(dx),length(dy)),m=clamp(1.7-w*.30,0.,1.);if(m<=0.)return N;float h=hgt(vP),a=hgt(vP+dx)-h,b=hgt(vP+dy)-h;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);return normalize(abs(d)*N-sign(d)*(a*r1+b*r2)*.001*m*(gl_FrontFacing?1.:-1.));}`;
const AO=`{float nv=saturate(dot(geometryNormal,geometryViewDir));float so=clamp(pow(nv+gAo,exp2(-16.*material.roughness-1.))-1.+gAo,0.,1.);reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=so;float dk=mix(1.,gAo,.45);reflectedLight.directDiffuse*=dk;reflectedLight.directSpecular*=dk;
 // light goes a little way into skin and comes out red: softer, warmer shade
 if(gSkin>0.){reflectedLight.indirectDiffuse*=mix(vec3(1.),mix(vec3(1.34,1.0,.90),vec3(1.10,1.03,1.),gAo),gSkin);reflectedLight.directDiffuse*=mix(vec3(1.),vec3(1.04,1.,.97),gSkin);}
 // cloth and skin catch a little light at the edge
 reflectedLight.indirectDiffuse*=1.+1.1*pow(1.-nv,3.)*(1.-gLens);}`;
const FADE={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
// near: others can melt away; they write 0 into the alpha of the picture so that the motion blur leaves them sharp
export function cloth(tab,{near=false,bends=false,ghost=false}={}){const m=new THREE.MeshStandardMaterial();if(bends)m.defines={...m.defines,BENDS:1};if(near)Object.assign(m,FADE,{transparent:true});if(ghost)Object.assign(m,{transparent:true,depthWrite:false});m.customProgramCacheKey=()=>'human1'+(near?'n':'')+(bends?'b':'')+(ghost?'g':'');
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uR:tab,uNight:NIGHT,uTime:TIME});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VARS+'varying vec3 vP;varying vec2 vCol;varying float vCode,vAo;flat varying int vI;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+NORM).replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vCol=aCol.xy;vCode=aTint.x*25.5;vAo=aTint.y;vI=int(iS+.5);'+POS);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform vec4 uR[${ROW*MAX}];uniform float uNight;varying vec3 vP;varying vec2 vCol;varying float vCode,vAo;flat varying int vI;float gAo=1.;`+SUIT)
   .replace('#include <map_fragment>',`${near?'float seen=U(9).x;if(seen<.05)discard;':''}gAo=vAo;vec3 pc=vec3(0.);float pMe=0.,pRo=.7;body(pc,pMe,pRo);diffuseColor.rgb=pc;`)
   .replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\nnormal=relief(normal);')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=pRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=pMe;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;')
   .replace('#include <lights_physical_fragment>',`{float nv=saturate(dot(normal,normalize(vViewPosition)));if(gLens>.5){int li=int(U(5).w+.5);diffuseColor.rgb=mix(lensA(li),lensB(li),smoothstep(.95,.25,nv+(vP.y-1275.)*.006))*1.15+film(nv*1.6+vP.y*.004)*.10;metalnessFactor=1.;}
 if(gIr>0.){diffuseColor.rgb=mix(diffuseColor.rgb,film(nv*1.3+vP.x*.0016+vP.y*.0021)*.75+.06,gIr);metalnessFactor=mix(metalnessFactor,.75,gIr);roughnessFactor=mix(roughnessFactor,.24,gIr);}}
#include <lights_physical_fragment>`).replace('#include <aomap_fragment>',AO)
   .replace('#include <dithering_fragment>','gl_FragColor.a='+(near?'seen':'0.')+';');
  if(ghost)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float gr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.5);gl_FragColor=vec4(vec3(.30,.55,.68)*(.7+1.3*gr),(.24+.5*gr)*smoothstep(1.2,3.2,length(vViewPosition)));').replace('gl_FragColor.a=0.;','')};return m}
function shadow(tab,bends){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});if(bends)m.defines={...m.defines,BENDS:1};m.customProgramCacheKey=()=>'humand'+(bends?'b':'');m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uR:tab,uTime:TIME});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VARS).replace('#include <begin_vertex>','#include <begin_vertex>\n'+POS)};return m}

// ---- meshes for some riders: ids are their rows in the table
const half=(g,side)=>{const p=g.attributes.position,ix=g.index.array,o=[];for(let i=0;i<ix.length;i+=3)if(p.getZ(ix[i])*side>0)o.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(o);return g};
const flip=g=>{const h=g.clone();for(const k of['position','normal']){const a=h.attributes[k];for(let i=0;i<a.count;i++)a.setZ(i,-a.getZ(i))}const ix=h.index.array;for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];return h};
export function people(scene,geom,shapes,ids,tab,near){const N=ids.length,mats=[false,true].map(bends=>cloth(tab,{near,bends})),dm=[false,true].map(b=>shadow(tab,b)),mesh={};
 const add=(k,g,as=k,per=1)=>{const n=N*per,b=k==='leg'||k==='arm';g.deleteAttribute('aMr');g.setAttribute('iS',new THREE.InstancedBufferAttribute(new Float32Array(n).map((_,i)=>ids[Math.floor(i/per)]),1));if(b)g.setAttribute('iK',new THREE.InstancedBufferAttribute(new Float32Array(n),1));const m=new THREE.InstancedMesh(g,mats[+b],n);m.customDepthMaterial=dm[+b];m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData={per,as,bends:b,own:m.material};scene.add(m);mesh[k]=m};
 add('torso',geom(shapes.torso));add('head',geom(shapes.head));add('face',geom(shapes.face),'head');add('leg',geom(shapes.leg),'leg',2);add('shoe',geom(shapes.shoe),'shoe',2);add('arm',geom(shapes.arm),'arm',2);add('handR',half(geom(shapes.hands),1));add('handL',half(geom(shapes.hands),-1));const f=geom(shapes.fist);add('fistL',flip(f));add('fistR',f);return mesh}
// the three helmets that come later: drawn by the same shader, on the same head
export function capped(mesh,geom,shape){const h=mesh.head,g=geom(shape),n=h.count,m=new THREE.InstancedMesh(g,h.userData.own,h.instanceMatrix.count);g.deleteAttribute('aMr');g.setAttribute('iS',h.geometry.attributes.iS.clone());m.count=n;m.customDepthMaterial=h.customDepthMaterial;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData={...h.userData};m.visible=h.visible;h.parent.add(m);mesh.cap=m}
// the head holds every other helmet, pair of glasses and hair style; only those that somebody in the group wears are worth drawing
export function trim(mesh,fits){if(mesh.cap)only(mesh.cap.geometry,fits);only(mesh.head.geometry,fits)}
function only(g,fits){const m=g.attributes.aCol.array,all=g.userData.all??=g.index.array,want=new Set(fits.flatMap(k=>[16+[0,1,1,2,3,4,5,6,7][k.worn],33+k.eyes,49+k.hair])),key=[...want].sort().join();if(g.userData.key===key)return;g.userData.key=key;const o=[];for(let i=0;i<all.length;i+=3){const v=m[all[i]*3];if(v<16||want.has(v))o.push(all[i],all[i+1],all[i+2])}g.setIndex(new THREE.BufferAttribute(new all.constructor(o),1))}

// ---- movement. All lengths in mm in the rider's own space: x forward, y up, z to the right
const V=(x,y,z)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4(),A=M(),R0=M(),B0=M(),S0=M(),T0=M(),H0=M(),X=V(),Y=V(),Z=V(),ZZ=V(0,0,1),ONE=V(1,1,1),NONE=M().makeScale(0,0,0),P0=V(),P1=V(),P2=V(),Q0=new THREE.Quaternion(),Q1=new THREE.Quaternion();
const LEG=[475,490],ARM=[325,300],TAU=Math.PI*2,GRIP=V(512,508,208),WRIST=V(-56,6,0);
// a limb of two straight bones from a to b: sets the matrix of the upper one (x points to the outside of the bend) and gives back how far the joint is bent
function limb(m,root,a,b,l1,l2,pole,g=1){const d=b.clone().sub(a),D=Math.min(d.length(),l1+l2-1),u=d.normalize(),x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=pole.addScaledVector(u,-pole.dot(u)).normalize(),y=u.clone().multiplyScalar(x).addScaledVector(n,h).normalize(),e=n.clone().addScaledVector(y,-n.dot(y)).normalize();
 P2.copy(a).addScaledVector(y,l1);m.makeBasis(e,y,V().crossVectors(e,y)).scale(X.set(g,1,g)).setPosition(a);m.premultiply(root);return Math.acos(Math.max(-1,Math.min(1,(D*D-l1*l1-l2*l2)/(2*l1*l2))))}
const near=(a,b)=>{const d=(b-a)%TAU;return a+(d>Math.PI?d-TAU:d<-Math.PI?d+TAU:d)};
// the hand that closes round the lower part of the bar: x of the hand points along the fingers, y out of the back of the hand
const DROP=[1,-1].map(s=>new THREE.Quaternion().setFromRotationMatrix(M().makeBasis(V(.77,-.64,0),V(0,0,s),V(-.64,-.77,0).multiplyScalar(s))));
export const still=()=>({stand:0,cheer:0,rest:0,drop:0,low:0,turn:0,parts:{},bend:{},way:0});
// off the bike, standing up: r.feet is the place on the podium. The first throws both arms up, the second waves, the third has a fist in the air
function onFeet(p,r,time,body){const P=p.parts,t=r.since,n=r.feet,up=Math.min(1,Math.max(0,(t-.5-n*.22)/.7)),u=up*up*(3-2*up),br=Math.sin(time*1.7+n*2.1),shift=Math.sin(time*.8+n)*14;
 for(const q of['body','steer','wf','wr','crank','pedalR','pedalL','handR','handL'])(P[q]??=M()).copy(NONE);p.stand=p.cheer=p.rest=p.drop=p.low=p.turn=0;
 const root=R0.makeBasis(X.set(Math.cos(r.h),0,Math.sin(r.h)),Y.set(0,1,0),Z.set(-Math.sin(r.h),0,Math.cos(r.h)));root.setPosition(r.x,r.y,r.z);root.multiply(A.makeScale(.001,.001,.001));(p.root??=M()).copy(root);
 const pitch=1.02+.012*br+u*.05,hy=1035+2*br,tor=T0.makeTranslation(-26,hy,shift).multiply(A.makeRotationX(-shift*.0011)).multiply(A.makeRotationZ(pitch)).multiply(A.makeTranslation(212,-868,0));
 (P.torso??=M()).multiplyMatrices(root,tor);const turn=(n===1?.10:n===2?-.22:.22)*Math.sin(time*.55+n);(P.head??=M()).copy(P.torso).multiply(A.makeTranslation(398,1180,0)).multiply(A.makeRotationZ(-pitch+.08+u*.05)).multiply(A.makeRotationY(-turn)).multiply(A.makeScale(1.05,1.05,1.05)).multiply(A.makeTranslation(-420,-1205,0));
 for(const[side,s]of[[1,'R'],[-1,'L']]){const an=V(-34,112,128*side),hp=V(-205,865,88*side*body.hi).applyMatrix4(tor);
  p.bend['leg'+s]=limb(P['leg'+s]??=M(),root,hp,an,LEG[0],LEG[1],V(1,0,side*.22),body.gi);(P['shoe'+s]??=M()).copy(root).multiply(A.makeTranslation(an.x,an.y,an.z)).multiply(A.makeRotationY(-side*.24));
  const sh=V(322,1128,170*side*body.sh).applyMatrix4(tor),high=n===1||side===(n===2?1:-1),w=time*(n===2?6.5:5)+side*.4,wr=V(42,1038,292*side);
  if(high)wr.lerp(n===1?P2.set(70+16*Math.sin(w),1985+26*Math.abs(Math.sin(w)),400*side):n===2?P2.set(150,1800,(360+70*Math.sin(w))*side):P2.set(90,1900+70*Math.abs(Math.sin(w)),300*side),u);
  p.bend['arm'+s]=limb(P['arm'+s]??=M(),root,sh,wr,ARM[0],ARM[1],V(high?-.35*u-.6*(1-u):-.7,-.2,side*(.45+.5*u)),body.gi);
  // the fist goes on from the forearm
  const fx=P0.copy(wr).sub(P2).normalize(),fy=P1.set(high?-.35:.1,.2,side).addScaledVector(fx,-(fx.x*(high?-.35:.1)+fx.y*.2+fx.z*side)).normalize();Q1.setFromRotationMatrix(A.makeBasis(fx,fy,V().crossVectors(fx,fy)));P1.copy(WRIST).applyQuaternion(Q1);P0.copy(wr).sub(P1);(P['fist'+s]??=M()).compose(P0,Q1,ONE).premultiply(root)}}
// k = the bike's fixed points {RX, FX, AY, FLOOR, MID, HEAD, AX}; body = the build of this rider; own = seen through the rider's own eyes
export function pose(p,r,dt,time,k,body={sh:1,gi:1,hi:1},own=false){if(r.feet)return onFeet(p,r,time,body);const P=p.parts,ease=(n,to,rate)=>p[n]+=(to-p[n])*(1-Math.exp(-dt*rate)),{RX,FX,AY,FLOOR,MID,HEAD,AX}=k,stopped=r.v<.3&&!r.pedal&&!r.cheer&&!r.seat;
 if(r.cheer&&p.cheer<.02)p.way=Math.floor(time*7.3)%3;ease('stand',r.sprint>.5&&r.v>3&&!r.cheer?1:0,5);ease('drop',(r.sprint>.5&&r.v>3||(r.tuck||0)>.5)&&!r.cheer?1:0,6);ease('cheer',r.cheer?1:0,3.4);ease('rest',stopped?1:0,stopped?3.5:7);ease('low',Math.min(1,Math.max(0,(r.v-7)/8)),1.5);
 // pedals: level when rolling straight, the outer one down in a bend
 {const to=r.pedal||stopped||r.v<2?0:near(r.crank,r.lean>.2?-Math.PI/2:r.lean<-.2?Math.PI/2:Math.cos(r.crank)>0?0:Math.PI)-r.crank;p.turn+=(to-p.turn)*(1-Math.exp(-dt*(r.pedal?7:4)))}
 const c=r.crank+p.turn,s=p.stand,ch=p.cheer,re=p.rest,beat=Math.sin(c),right=V(170*Math.cos(c),-170*beat,0),sway=s*.17*beat-re*.075;p.sway=sway;
 const root=R0.makeBasis(X.set(Math.cos(r.h),0,Math.sin(r.h)),Y.set(0,1,0),Z.set(-Math.sin(r.h),0,Math.cos(r.h)));root.setPosition(r.x,r.y,r.z);root.multiply(A.makeRotationZ(Math.atan(r.grade||0))).multiply(A.makeRotationX(r.lean)).multiply(A.makeScale(.001,.001,.001)).multiply(A.makeTranslation(-MID,-FLOOR,0));(p.root??=M()).copy(root);
 const rock=B0.makeTranslation(0,FLOOR,0).multiply(A.makeRotationX(sway)).multiply(A.makeTranslation(0,-FLOOR,0));
 const frame=(P.body??=M()).multiplyMatrices(root,rock);const turn=-(r.barAngle??0);const st=S0.makeTranslation(HEAD.x,HEAD.y,0).multiply(A.makeRotationAxis(AX,turn)).multiply(A.makeTranslation(-HEAD.x,-HEAD.y,0));
 (P.steer??=M()).multiplyMatrices(frame,st);const spin=-(r.wheel%TAU);(P.wf??=M()).copy(P.steer).multiply(A.makeTranslation(FX,AY,0)).multiply(A.makeRotationZ(spin)).multiply(A.makeTranslation(-FX,-AY,0));
 (P.wr??=M()).copy(frame).multiply(A.makeTranslation(RX,AY,0)).multiply(A.makeRotationZ(spin)).multiply(A.makeTranslation(-RX,-AY,0));(P.crank??=M()).copy(frame).multiply(A.makeRotationZ(-c));
 // trunk: low and flat at speed, thrown forward over the bars in a sprint, upright when stopped or when there is something to celebrate; it leans into a bend with the rider's weight
 const work=r.pedal?1:0,tuck=r.tuck||0,bob=work*Math.sin(c*2)*(3+s*16)+(1-work)*Math.sin(time*1.6)*2,both=p.way<2?1:.55,pitch=-.09-.075*p.low-tuck*.10-s*.11+re*.42+ch*(.74*both+.02*Math.sin(time*5)),bend=Math.max(-1,Math.min(1,r.lean/.6))*(1-s);
 const hx=-215+s*118+re*150-tuck*18,hy=870+s*66-re*96+bob,hz=s*26*beat+bend*20-re*10,tor=T0.makeTranslation(hx,hy,hz).multiply(A.makeRotationZ(pitch)).multiply(A.makeRotationY(-.045*beat*work*(1+s)-bend*.07)).multiply(A.makeRotationX(-.035*beat*work+s*-.05*beat+bend*.10)).multiply(A.makeTranslation(215,-870,0));
 (P.torso??=M()).multiplyMatrices(root,tor);(P.head??=M()).copy(P.torso).multiply(A.makeTranslation(398,1180,0)).multiply(A.makeRotationY(-(r.look||0)-bend*.12)).multiply(A.makeRotationZ(.07-pitch*(1-ch*.35)*.92-s*.13-tuck*.02+ch*.05)).multiply(A.makeRotationX(-r.lean*.62-bend*.08)).multiply(A.makeScale(1.05,1.05,1.05)).multiply(A.makeTranslation(-420,-1205,0));
 for(const[side,n]of[[1,'R'],[-1,'L']]){const pe=V(right.x*side,right.y*side,128*side),phase=c+(side>0?0:Math.PI),down=side<0?re:0;let heel=-.13-.22*Math.sin(phase-.5);
  (P['pedal'+n]??=M()).copy(frame).multiply(A.makeTranslation(pe.x,pe.y,0)).multiply(A.makeRotationZ(heel*(1-down)*.8));const an=V(-118,118,0).applyAxisAngle(ZZ,heel).add(pe).applyMatrix4(rock);if(down>.001){an.lerp(P0.set(95,FLOOR+113,-235),down);heel*=1-down}
  const hp=V(-205,865,88*side*body.hi).applyMatrix4(tor),knee=Math.max(0,(side>0?r.lean:-r.lean)-.22)*(r.pedal?.3:2.4);
  p.bend['leg'+n]=limb(P['leg'+n]??=M(),root,hp,an,LEG[0],LEG[1],V(1,.35,side*(.03+knee+s*.10+down*.1)),body.gi);
  (P['shoe'+n]??=M()).copy(root).multiply(A.makeTranslation(an.x,an.y,an.z)).multiply(A.makeRotationX(sway*(1-down))).multiply(A.makeRotationY(down*-side*.18)).multiply(A.makeRotationZ(heel));
  const sh=own?V(70,905,236*side).applyMatrix4(rock):V(322,1128,170*side*body.sh).applyMatrix4(tor),hold=ch*(p.way===2&&side<0?0:1),d=own?0:p.drop;
  const onBar=H0.copy(rock).multiply(st),wr=V(486,652,197*side).applyMatrix4(onBar);let hand=0;
  if(d>.002){hand=1;Q0.setFromRotationMatrix(onBar).multiply(DROP[side>0?0:1]);P0.copy(GRIP).setZ(GRIP.z*side).applyMatrix4(onBar);P1.copy(WRIST).applyQuaternion(Q0).add(P0);wr.lerp(P1,d)}
  if(hold>.002){hand=1;const w=time*8+side*.4,pump=Math.sin(w);P1.copy(p.way===0?P2.set(250+22*pump,1960+60*Math.abs(pump),400*side):p.way===1?P2.set(90+14*pump,1590+36*Math.sin(w*.5),770*side):P2.set(430,1800+120*pump,250));wr.lerp(P1,hold)}
  p.bend['arm'+n]=limb(P['arm'+n]??=M(),root,sh,wr,ARM[0],ARM[1],own?V(-.2,-.5,side*.9):V(-.75*(1-hold)-s*.1,-.45,side*(.34+s*.75+hold*.5+tuck*-.18)),body.gi);
  const show=P['fist'+n]??=M(),hood=P['hand'+n]??=M();if(!hand){show.copy(NONE);hood.copy(P.steer)}
  else{hood.copy(NONE);// in the air the fist follows the forearm
   Q1.identity();if(hold>.002||d<.998){const fx=P0.copy(wr).sub(P2).normalize(),fy=P1.set(-.35,.2,side).addScaledVector(fx,-(fx.x*-.35+fx.y*.2+fx.z*side)).normalize();Q1.setFromRotationMatrix(A.makeBasis(fx,fy,V().crossVectors(fx,fy)))}
   const t=Math.max(hold,1-d);Q0.setFromRotationMatrix(onBar).multiply(DROP[side>0?0:1]).slerp(Q1,t);P1.copy(WRIST).applyQuaternion(Q0);P0.copy(wr).sub(P1);show.compose(P0,Q0,ONE).premultiply(root)}}}
