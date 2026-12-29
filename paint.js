// Paint data from the colour chart and the three Propel templates on Giant Taiwan's custom-bike page (read 2026-12-24).
// Hex values are sampled from the chart picture, so they are close matches and not paint formulas.
// kind: 0 solid, 1 metallic, 2 hand-made random pattern (SD), 3 colour-shifting (CL), 4 electroplated (EP)
const rows=`WT-001 捷安特白 dcd9d6 0
WT-002 獨角獸白 d6cdb9 1
WT-003 紫櫻白 d2d0ce 1
BK-001 捷安特黑 2b2928 0
BK-002 星鑽黑 32302f 1
BK-003 極光黑 2b2a2b 1
YL-001 極光金 daad01 1
YL-002 檸檬黃 cacd00 0
GY-001 冰晶銀 c8c5b8 1
GY-002 璀璨銀 bdb8b6 1
GY-003 清水模 ada7a6 0
GY-004 鋼鐵灰 595754 1
RD-001 粉櫻桃 fd005f 0
RD-002 寶石紅 a21b30 1
RD-003 玫瑰金 cca390 1
RD-004 環櫻粉 f5888e 0
BU-001 極光藍 3a8db6 1
BU-002 銀河藍 4e5a7e 1
BU-003 鈷藍 0076eb 0
GN-001 湖水綠 6ec9ba 0
GN-002 幻影綠 46463a 1
GN-003 金龜綠 49be00 1
PP-001 星辰紫 9a7d78 1
OG-001 甜橘光 f47f22 1
OG-002 琥珀橙 e64b06 1
SD-001 波賽頓 3f4857 2 b3bcbe
SD-002 森林迷彩 2f2f27 2 8b8b52
SD-003 沙漠風暴 5b4630 2 e1bf92
SD-004 德古拉 2b2526 2 c4302c
SD-005 閃耀冰晶 a9a6a1 2 e6e5e1
CL-001 異星 65506a 3 3f86a6
CL-002 晚霞 d9814f 3 a63f62
CL-003 迷幻叢林 4d6f58 3 2fbd92
CL-004 青草湖畔 5a9480 3 6fc8d6
CL-005 超級變色龍 33473a 3 3a9a6c
CL-006 星際塵埃 85857f 3 3fd0a8
EP-001 閃銀 c4c4ba 4
EP-002 幻影紅 b53a42 4
EP-003 熾焰橘 e24a10 4
EP-004 古銅金 b39c84 4
EP-005 鉻金 cdb400 4
EP-006 惡魔綠 0f9a4e 4
EP-007 清芎藍 0095c2 4
EP-008 海洋之星 2f5fbe 4
EP-009 皇家紫 6a3fae 4
EP-010 靛洋玫瑰 cb3484 4`;
export const PAINTS=Object.fromEntries(rows.split('\n').map(l=>{const[id,name,c,k,c2]=l.split(' ');return[id,{id,name,c:'#'+c,c2:'#'+(c2||c),kind:+k}]}));
export const GROUPS=[['經典塗裝','',p=>p.kind<2],['手工亂紋系列','+3,000／色',p=>p.kind===2],['變色龍系列','+3,000／色',p=>p.kind===3],['電鍍系列','+6,000／色',p=>p.kind===4]];
export const extra=p=>[0,0,3000,3000,6000][p.kind];
// Factory colours of the Advanced SL grade: name, bike, note, swatch
export const PRODS={day:['白晝流星','Advanced SL 1 Force','官網「白晝流星」：珍珠白車架，GIANT 字樣是會變色的彩虹光澤。','linear-gradient(135deg,#efefee 55%,#9cc3cf 70%,#d9b98a 85%,#8d86a8)'],
 miami:['邁阿密霓彩','Advanced SL 0 RED','官網「邁阿密霓彩」：白色車架配粉紅、紫、藍漸層，上面有淺色的格紋和條紋。官網只有一張右側照，左側和正面是照右側推估的。','linear-gradient(115deg,#f3f3f3 18%,#e2689a 38%,#8a62c4 58%,#35a8ee 78%)'],
 silver:['銀／綠','Advanced SL 0 RED','官網「銀/綠」：車尾是銀色，往前漸層成湖水綠，綠色部分有不規則的碎片紋理。碎片是仿照片的隨機排法，每一片的位置和實車不同。','linear-gradient(115deg,#c3c7ca 35%,#33cfc9 62%,#0fb4b2)']};
export const TYPES=[['量產色',''],['TYPE 1','全車一個顏色，再配商標顏色。'],['TYPE 2','車身主色，加上前後截色。電鍍系列不能用在這個版型。'],['TYPE 3','車身主色，往車頭和車尾漸層成第二個顏色。']];
export const chip=p=>p.kind===2?[[12,30,9],[38,75,12],[62,25,10],[88,65,11],[20,88,7],[78,8,6]].map(([x,y,s])=>`radial-gradient(ellipse ${s*2}% ${s*1.5}% at ${x}% ${y}%,${p.c2} 40%,transparent 95%)`).join()+','+p.c:p.kind===3?`linear-gradient(135deg,${p.c},${p.c2})`:p.kind===4?`linear-gradient(180deg,color-mix(in srgb,${p.c},#fff 55%),${p.c} 42%,color-mix(in srgb,${p.c},#000 45%) 56%,${p.c})`:p.kind===1?`linear-gradient(180deg,color-mix(in srgb,${p.c},#fff 28%),${p.c} 60%)`:p.c;

// The frame and fork share one shader patch. It works in bike millimetres, so the template borders sit in the same place on both sides.
export function patch(mat,fork,U){mat.defines={...mat.defines,FORK:fork?1:0};mat.customProgramCacheKey=()=>'paint8'+(fork?1:0);mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMm,vNm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMm=(modelMatrix*vec4(position,1.)).xyz;vNm=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vMm,vNm;uniform vec3 uA[4];uniform vec2 uKind;uniform float uType,uMatte,uScheme;
float sst(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.5+n3(p*2.1+7.)*.28+n3(p*4.3+3.)*.15+n3(p*9.1)*.07;}
float edge(float d){return sst(-.7,.7,d);}
// 0 = main colour, 1 = the second colour at the front and rear ends
float zone(vec3 p){
 if(uType<1.5)return 0.;
#if FORK
 float s=(p.x-388.)*.29237-(p.y-546.)*.9563-145.;
 return uType<2.5?edge(92.-s):1.-sst(95.,285.,s);
#else
 float u=p.x*.6595+p.y*.7517,st=-p.x*.28402+p.y*.95882;
 if(uType<2.5){
  if(p.x>70.)return p.y>440.?1.:edge(u-458.);
  float mast=edge(st-446.);
  float rear=edge(-(p.x*.68+p.y*.73)+(-256.*.68+217.*.73));
  float cs=p.y<82.?edge(-46.-p.x):0.;
  return p.y>385.?mast:max(rear*step(p.x,-120.),cs);
 }
 float dt=sst(455.,600.,u),tt=sst(60.,270.,p.x);
 float front=p.x<40.?0.:mix(dt,max(dt,tt),sst(425.,480.,p.y));
 float rear=(1.-sst(-345.,-150.,p.x))*(1.-step(372.,p.y));
 return max(p.y>480.?tt:front,rear);
#endif
}
void coat(vec3 a,vec3 b,float k,vec3 p,float nv,out vec3 c,out float me,out float ro){
 c=a;me=0.;ro=mix(.42,.62,uMatte);
 if(k>3.5){me=1.;ro=mix(.1,.36,uMatte);c=a*1.12;}
 else if(k>2.5){c=mix(b,a,sst(.25,.92,nv));me=.55;ro=mix(.3,.48,uMatte);}
 else if(k>1.5){float n=fbm(p*vec3(.045,.03,.045)+fbm(p*.02)*3.);float v=sst(.07,.0,abs(n-.5))*.85+sst(.56,.66,n)*.6;c=mix(a,b,clamp(v,0.,1.));me=.15;ro=mix(.4,.6,uMatte);}
 else if(k>.5){float f=h3(floor(p*1.6));c=a*(.93+.22*f*f);me=.42;ro=mix(.34,.52,uMatte);}
}
// ---- two factory colours of the 2027 Propel Advanced SL 0 RED. Zones are placed in bike millimetres, read off the side photos on Giant Taiwan's site.
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float sq(float x,float g){float w=max(fwidth(g)*1.1,.012),f=abs(fract(x)-.5)*2.;return mix(sst(.5-w,.5+w,f),.5,clamp(w*1.6-.5,0.,1.));}
float hc(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*37.);}
// Stencil look, as in the close-ups: each angular patch stays clean inside, and paint misted along two of its sides fades out over a couple of centimetres with a visible grain.
float gFl=1.;
float flakes(vec2 q,vec3 p){float v=0.,px=max(length(fwidth(q)),.05);float grain=h3(floor(p*2.6));for(int l=0;l<2;l++){float g=l==0?47.:36.;vec2 o=q/g+float(l)*17.3,c=floor(o);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=c+vec2(i,j);float a=hc(k)*6.2832,e=hc(k+91.7),t=hc(k+47.1);if(e<(l==0?.05:.18))continue;
 vec2 d=(o-k-vec2(.5)-vec2(t-.5,e-.57)*.62)*g;d=vec2(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x);d.x+=d.y*(t-.5)*.42;d.y+=d.x*(e-.57)*.30;vec2 h=g*vec2(.25+.13*t,.23+.15*e),r=abs(d)-h;
 float inside=sst(px*.7,-px*.7,max(r.x,r.y)),out1=length(max(r,0.));
 float ty=step(0.,d.y),tx=step(0.,d.x)*step(.42,t),oy=sst(-.4,.4,r.y),ox=sst(-.4,.4,r.x);   // misted along the top side, and on most patches round the corner down the next side too
 float lit=max(ty*oy*(1.-ox*(1.-tx)*sst(0.,1.6,r.x)),tx*ox*(1.-oy*(1.-ty)*sst(0.,1.6,r.y))*mix(.75,1.,ty*oy)),w=g*(.34+.2*e);
 float mist=lit*pow(clamp(1.-out1/w,0.,1.),1.5)*(.72+.28*e);mist*=mix(1.,.45+1.1*grain,sst(0.,w*.8,out1)*clamp(1.6-px*2.2,0.,1.));
 v=mix(max(v,mist),v*.12,inside);}}return clamp(v,0.,1.);}
void silverTeal(vec3 p,out vec3 c,out float me,out float ro){float t=1.,f=1.;
#if !FORK
 if(p.x<-130.){t=p.y<130.?sst(-232.,-172.,p.x):0.;f=sst(-205.,-185.,p.x);}
 else if(p.y>468.){t=sst(82.,170.,p.x);f=sst(180.,225.,p.x);}
 else if(p.x<62.&&p.y>95.){t=1.-sst(228.,305.,p.y);f=1.-sst(100.,150.,p.y);}
#endif
 // sides and front or top faces each get their own flat projection, so a patch keeps its square shape all the way round
 vec3 n=normalize(vNm);float side=sst(.45,.80,abs(n.z)),sg=p.z<0.?137.:0.,k=0.;if(side>0.)k=flakes(vec2(p.x+sg,p.y),p)*side;if(side<1.)k=max(k,flakes(vec2(p.z+71.,p.x*.9+p.y*1.15),p)*(1.-side));k*=f*t;k=clamp(k+.16*sst(.45,.75,n3(p*.017+5.))*t,0.,1.);
 vec3 teal=mix(lin(vec3(.05,.72,.705)),lin(vec3(.0,.52,.555)),k),silver=lin(vec3(.83,.845,.855))*(.965+.07*h3(floor(p*1.6)));
 c=mix(silver,teal,t);me=mix(.55,.0,t);gFl=.18;ro=mix(.29,.42,t);}
vec3 neon(float m){vec3 b=lin(vec3(.18,.63,.90)),v=lin(vec3(.50,.36,.76)),k=lin(vec3(.865,.37,.575));return m<.5?mix(b,v,sst(0.,1.,m*2.)):mix(v,k,sst(0.,1.,m*2.-1.));}
void miami(vec3 p,out vec3 c){float a=0.,m=0.,s=0.;// a = how much colour covers the white, m = blue to pink, s = pale stripes on top
 float col,w;
#if FORK
 a=1.-sst(236.,300.,p.y);m=sst(146.,196.,p.y);
 w=p.x+(p.y-240.)*.42;col=floor(w/7.5);s=sq(p.y/9.5+mod(col,2.)*.5,p.y/9.5)*sst(188.,204.,p.y)*(1.-sst(252.,275.,p.y))*sst(506.,513.,w)*.55;
#else
 float u=p.x*.6595+p.y*.7517,b=p.y*.6595-p.x*.7517;
 if(p.x+.296*p.y<-26.&&(p.x<-130.?p.y<388.:false)){
  if(p.y>92.&&p.x>-385.){a=1.-sst(-262.,-196.,p.x);m=sst(-326.,-286.,p.x);w=p.y*.735-p.x*.678;s=sq(w/6.+floor((p.x*.735+p.y*.678)/21.)*.37,w/6.)*sst(-292.,-270.,p.x)*(1.-sst(-225.,-212.,p.x))*.5;}
  else{a=1.-sst(-296.,-236.,p.x);m=sst(-376.,-336.,p.x);}
 }else if(p.x<120.&&p.y>395.){
  a=sst(604.,540.,p.y)*sst(428.,492.,p.y)*(1.-sst(-20.,52.,p.x));m=1.;
  w=p.x+(p.y-506.)*.55;float up=step(506.+p.x*.02,p.y);s=sq(w/11.+up*.5,w/11.)*sst(-70.,-60.,p.x)*(1.-sst(30.,55.,p.x))*(1.-sst(5.,8.,abs(p.y-506.-p.x*.03)))*.75;
 }else if(p.x<72.&&p.y>98.&&b>42.){
  float o=p.x+.296*p.y;a=(1.-sst(-2.,24.,o))*(1.-sst(268.,306.,p.y+o*.8))*sst(98.,130.,p.y);m=0.;
  float g=p.y+o*mix(.1,.9,sst(200.,290.,p.y));col=floor((o+40.)/8.5);s=sq(g/12.+mod(col,2.)*.5,g/12.)*sst(172.,186.,p.y)*.6;
 }else if(p.y>468.&&p.x<345.){a=sst(280.,312.,p.x);m=0.;}
 else{
  // head tube: colour runs from blue behind to pink in front, and ends on a slanted line above the down tube
  float line=p.y-(456.-(p.x-350.)*.34),d=p.x-.45*(p.y-430.);
  float hd=sst(-14.,12.,line),mh=sst(368.,428.,d);
  float ad=sst(88.,126.,u)*(1.-sst(500.,576.,u)),md=sst(258.,352.,u);
  a=mix(ad,1.,hd);m=mix(md,mh,hd);
  float cx=p.x+(p.y-490.)*.02;float n=step(398.,cx)+step(422.-(470.-p.y)*.08,cx)+step(441.,cx);
  float sl=mix(.62,.22,sst(430.,545.,p.y));float hw=(p.y-sl*(p.x-385.))/15.5,hs=sq(hw+n*.5,hw)*sst(358.,374.,p.x)*.62;
  float cu=floor((u+b*.35)/27.),dir=mod(cu,2.);float dw=(u*mix(.75,.35,sst(120.,260.,u))+b*(dir>.5?1.:-.55))/8.6,ds=sq(dw+dir*.5,(u*.6+b)/8.6)*sst(108.,128.,u)*(1.-sst(285.,325.,u))*.55;
  float streak=sst(.62,.8,n3(vec3(u*.012,b*.35,3.)))*sst(300.,340.,u)*.28;
  s=mix(max(ds,streak),hs,hd);
 }
#endif
 vec3 white=lin(vec3(.835,.835,.835)),pale=lin(vec3(.80,.79,.85));
 c=mix(white,mix(neon(m),pale,s),a);}`).replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
{vec3 Ve=normalize(vViewPosition);float g=dot(normal,Ve);if(g<.22){normal=normalize(normal+Ve*(.22-g));
#ifdef USE_CLEARCOAT
clearcoatNormal=normal;
#endif
}float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.),z=zone(vMm);vec3 c0,c1;float m0,m1,r0,r1;coat(uA[0],uA[1],uKind.x,vMm,nv,c0,m0,r0);coat(uA[2],uA[3],uKind.y,vMm,nv,c1,m1,r1);
diffuseColor.rgb=mix(c0,c1,z);metalnessFactor=mix(m0,m1,z);roughnessFactor=mix(r0,r1,z);
if(uScheme>1.5)silverTeal(vMm,diffuseColor.rgb,metalnessFactor,roughnessFactor);else if(uScheme>.5){miami(vMm,diffuseColor.rgb);metalnessFactor=0.;roughnessFactor=.42;}}`)};return mat}
