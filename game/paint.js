import {tr} from './i18n.js?v=01020130';
import {LOOKS} from './looks.js?v=12292400';
// Frame paint: five factory colours and the buyer's own TYPE 1 to 3 taken from the showroom page, and Giant Taiwan's other production colours for these bikes, drawn by the shader in bike millimetres.
// The production colours of Giant Taiwan's site, read on 2026-12-29 (list with page addresses in README.md). code: [name, bike, year and version, layout, matt?, paints, word mark, all word marks shown?]
// Names are the site's. How each one is drawn on the bike is in looks.js; the layout and paints here, sampled from the product pictures, serve the round picture in the shop and the simpler bikes of the other riders. Paints are [colour, companion, kind], kind: 0 solid, 1 metallic, 3 colour-shifting, 4 polished, 5 speckled, 6 flakes.
const COATS={
 carbon:[tr('碳纖黑'),'sl','2027 SL 1',1,1,[['#29292b']],['#b8955a','',4]],
 sunset:[tr('賽博落日'),'sl',tr('2027 SL 車架組'),4,0,[['#565b83','#8d5ba6',3],['#b23a26','',1]],['#cf9f50','',1]],
 chameleon:[tr('極光變色龍'),'sl',tr('2027 SL 車架組'),8,0,[['#0d0f11'],['#0c6a61','#0b69a4',3]],['#d5e0df']],
 quartz:[tr('電漿石英白'),'sl',tr('2027 SL 特仕車架組'),1,0,[['#dfe1e1','#f6f8f9',6]],['#21406f','',1],1],
 aurared:[tr('電漿紅極光'),'sl',tr('2027 SL 特仕車架組'),5,0,[['#b9bcbd','#eef2f4',6],['#a50507','',1]],['#cdbf82','',4],1],
 aurablue:[tr('電漿藍極光'),'sl',tr('2027 SL 特仕車架組'),5,0,[['#b9bcbd','#eef2f4',6],['#0560cc','#25b2f0',3]],['#d9dee4','',4],1],
 nitro:[tr('Nitro Purple 車隊版'),'sl',tr('2027 SL Team 車架組'),5,0,[['#c3c7ca','',1],['#4d1f9a','#7a4bd0',1]],['#cfd6d8']],
 goldsilver:[tr('流金曜銀'),'pro','2027 Pro 0 Dura-Ace',6,1,[['#b4b6b9','',1],['#b27b55','',1]],['#dccbea','#7fc0dc',3],1],
 greensilver:[tr('幻綠曜銀'),'pro','2027 Pro 0 Di2',6,0,[['#86878a','',1],['#72dcdb']],['#fb48a2'],1],
 violetsilver:[tr('紫光曜銀'),'pro','2027 Pro 0 Di2',6,0,[['#77787b','',1],['#e4eaea','',1]],['#b0868f','#d9b3bd',3],1],
 racing:[tr('古典賽車綠'),'pro','2027 Pro 0 Di2',4,0,[['#07534d','',1],['#45cb8d']],['#d6e6e4']],
 frost:[tr('冷霜藍'),'pro','2027 Pro 1 AXS',1,1,[['#8db3bf','',1]],['#3f6679','',1]],
 glacier:[tr('冰川藍綠'),'pro',tr('2027 Pro 車架組'),4,1,[['#2590b8','#7ccad6',3],['#0764a6','',1]],['#d3dcdf']],
 plasma:[tr('電漿藍'),'pro',tr('2027 Pro 車架組'),8,0,[['#0d0f11'],['#1c86c8','#5a7fe0',3]],['#d5e0e0']],
 tcrsunset:[tr('賽博落日'),'tcr',tr('2027 SL 車架組'),1,0,[['#545c86','#a07ac6',3]],['#cf98aa','#d6a75c',3]],
 graphite:[tr('石墨闇流'),'tcr',tr('2027 SL 車架組'),5,0,[['#868b98','',1],['#17181b','#666a72',5]],['#6fb2d6','#d9cf9c',3]],
 tcrmiami:[tr('邁阿密霓彩'),'tcr','2027 SL 1',9,0,[['#e6e8ea'],['#ea5f88'],['#189fe6']],['#f1f2f3']],
 purple:[tr('Purple Storm 車隊版'),'tcr','2026 SL 0 Team',5,0,[['#b7babd','',4],['#2b0c63','#8f1263',3]],['#f0f1f3']],
 kom:[tr('等高線圖騰'),'tcr','2026 SL 1 KOM SE',1,0,[['#e6e9e6']],['#111214']],
 turboteal:[tr('Turbo Teal 淺藍'),'tcr','2026 SL 0 RED',7,1,[['#4fa6d0','',1],['#0fa09c','',1],['#a5b548','',1]],['#d8a748','#7d93b4',3]],
 lava:[tr('Black Lava 黑熔岩紅'),'tcr','2025 SL 0 RED',1,0,[['#17131a','#a2401f',3]],['#3b86c0','#56bccb',3]],
 dragonfly:[tr('Blue Dragonfly / Iris 飛翔藍'),'tcr','2025 SL 1 AXS',1,0,[['#315a6b','#6f5590',3]],['#2a86a8','#74477f',3]]};
const paint=([c,c2,kind=0])=>({c,c2:c2||c,kind});
export const FACTORY=Object.fromEntries(Object.entries(COATS).map(([code,[name,bike,from,type,matte,paints,logo,words]])=>[code,{name,bike,from,type,matte:!!matte,paints:paints.map(paint),logo:paint(logo),words:!!words}]));
const two=({type,paints:[a,b,c]})=>type===1?`linear-gradient(135deg,${a.c} 45%,${a.c2})`:type===4?`linear-gradient(120deg,${a.c} 58%,${b.c} 58%)`:`linear-gradient(120deg,${a.c} 30%,${b.c} ${c?60:80}%${c?','+c.c+' 88%':''})`;
// name, round picture, year and version on the site
export const PRODS={day:[tr('白晝流星'),'linear-gradient(135deg,#efefee 55%,#9cc3cf 70%,#d9b98a 85%,#8d86a8)','2027 SL 1 Force'],miami:[tr('邁阿密霓彩'),'linear-gradient(115deg,#f3f3f3 18%,#e2689a 38%,#8a62c4 58%,#35a8ee 78%)','2027 SL 0 RED'],silver:[tr('銀／綠'),'linear-gradient(115deg,#c3c7ca 35%,#33cfc9 62%,#0fb4b2)','2027 SL 0 RED'],prism:[tr('稜鏡珍珠'),'linear-gradient(120deg,#f2f3f1 30%,#d9ebe4 48%,#eadfee 64%,#5a49b8 88%)','2027 SL 0 RED'],black:[tr('黑'),'linear-gradient(135deg,#3a3230 30%,#1d1816 70%,#5a4f4b)','2027 Pro 0 AXS'],
 ...Object.fromEntries(Object.entries(FACTORY).map(([k,f])=>[k,[f.name,two(f),f.from]]))};
const more=b=>Object.keys(FACTORY).filter(k=>FACTORY[k].bike===b);
// The bikes to choose from. The four figures are settings of this game, not measured data.
export const BIKES={sl:{name:'Propel Advanced SL',spec:tr('一體式座桿、CADEX 輪組，46/33T'),prods:['day','miami','silver',...more('sl')],ride:{top:1.009,push:1,grip:.97,rest:.95},bars:[95,80,72,70]},tcr:{name:'TCR Advanced SL',spec:tr('一體式座桿、CADEX Max 40 輪組，46/33T'),prods:['prism',...more('tcr')],ride:{top:.998,push:1.09,grip:1.04,rest:1.02},bars:[78,95,84,78]},pro:{name:'Propel Advanced Pro',spec:tr('Vector 座桿、Giant SLR 輪組，48/35T'),prods:['black',...more('pro')],ride:{top:.997,push:1.06,grip:1.06,rest:1.16},bars:[82,88,90,86]}};
// Layouts 1 to 3 are the TYPEs of the chart, 4 to 9 those of the production colours: 4 seat tube band and fork tips, 5 front, 6 front and rear ends, 7 low parts, 8 glow on black, 9 three colours.
// Where the second colour of TYPE 2 (cut ends) and TYPE 3 (fade) sits: 0 = main colour, 1 = second colour at the front and rear ends. The Propel borders are the showroom's; the TCR has a sloping top tube, so its own are moved to the same places on that frame.
export const ZONE=`float sst(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float edge(float d){return sst(-.7,.7,d);}
float zone2(vec3 p,float type,bool fork,bool tcr){
 float s=(p.x-388.)*.29237-(p.y-546.)*.9563-145.;
 if(fork)return type<4.5?edge(s-255.):type<5.5?1.:type<6.5?1.-sst(170.,300.,s):type<7.5?0.:type<8.5?(1.-sst(150.,290.,s))*sst(8.,60.,s):sst(20.,110.,s)*(1.-sst(170.,250.,s));
 float u=p.x*.6595+p.y*.7517,st=-p.x*.28402+p.y*.95882,o=p.x+.296*p.y;
 if(type<4.5)return p.x>0.||o>45.?0.:edge(502.-st)*edge(st-336.);
 float lo=tcr?400.:425.,hi=tcr?440.:480.;
 if(type<6.5){float dt=type<5.5?sst(290.,425.,u):sst(330.,500.,u),tt=sst(50.,190.,p.x);
  float front=p.x<40.?0.:mix(dt,max(dt,tt),sst(lo,hi,p.y)),rear=type<5.5?0.:(1.-sst(-320.,-140.,p.x))*(1.-step(372.,p.y));return max(p.y>hi?tt:front,rear);}
 if(type<7.5)return 1.-sst(70.,300.,p.y);
 if(type<8.5)return p.x>60.?(p.y>hi?sst(250.,340.,p.x):sst(300.,480.,u)):sst(120.,200.,st)*(1.-sst(330.,440.,st))*sst(-330.,-200.,p.x);
 if(p.x>62.)return p.y>hi?0.:sst(300.,360.,u)*(1.-sst(440.,510.,u));
 return sst(330.,425.,st)*(1.-sst(500.,590.,st))*(1.-sst(-90.,60.,p.x));
}
// the third colour of layouts 7 and 9
float zone3(vec3 p,float type,bool fork){
 float s=(p.x-388.)*.29237-(p.y-546.)*.9563-145.,u=p.x*.6595+p.y*.7517;
 if(type<6.5||type>7.5&&type<8.5)return 0.;
 if(type<7.5)return fork?sst(215.,300.,s):0.;
 if(fork)return sst(215.,290.,s);
 return max(step(62.,p.x)*max(sst(450.,520.,u)*step(230.,p.x),(1.-step(410.,p.y))*sst(80.,170.,u)*(1.-sst(290.,350.,u))),max((1.-sst(-345.,-215.,p.x))*(1.-step(330.,p.y)),(1.-sst(60.,190.,length(p.xy)))));
}
float zone(vec3 p,float type,bool fork,bool tcr){
 if(type<1.5)return 0.;
 if(type>3.5)return zone2(p,type,fork,tcr);
 if(fork){float s=(p.x-388.)*.29237-(p.y-546.)*.9563-145.;return type<2.5?edge(92.-s):1.-sst(95.,285.,s);}
 float u=p.x*.6595+p.y*.7517,st=-p.x*.28402+p.y*.95882;
 if(type<2.5){
  if(p.x>70.)return p.y>440.?1.:edge(u-(tcr?502.:458.));
  if(tcr&&p.x>-95.&&p.y>422.)return 1.;
  float rear=edge(-(p.x*.68+p.y*.73)+(-256.*.68+217.*.73)),cs=p.y<82.?edge(-46.-p.x):0.;
  return p.y>385.?edge(st-(tcr?424.:446.)):max(rear*step(p.x,-120.),cs);
 }
 float dt=sst(455.,600.,u),tt=sst(60.,270.,p.x),lo=tcr?400.:425.,hi=tcr?440.:480.;
 float front=p.x<40.?0.:mix(dt,max(dt,tt),sst(lo,hi,p.y)),rear=(1.-sst(-345.,-150.,p.x))*(1.-step(372.,p.y));
 return max(p.y>hi?tt:front,rear);
}`;
// The frame and fork share one shader patch. It works in bike millimetres, so the template borders sit in the same place on both sides.
// With a production colour set in userData.look only that colour's own function is compiled, so a phone never carries the others.
export function patch(mat,fork,U,lite){mat.defines={...mat.defines,FORK:fork?1:0,LITE:lite?1:0};const look=()=>LOOKS[mat.userData.look];mat.customProgramCacheKey=()=>'gpaint7'+(fork?1:0)+(look()?mat.userData.look:'');mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aTint;varying float vAo;varying vec3 vMm,vNo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMm=position;vNo=normal;vAo=aTint.y;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vAo;varying vec3 vMm,vNo;uniform sampler2D uPat;uniform float uScheme;uniform vec3 uA[6],uOwn,uKind;   // uA = main, second and third colour, each with its companion; uOwn = layout, matt, TCR frame
${ZONE}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.5+n3(p*2.1+7.)*.28+n3(p*4.3+3.)*.15+n3(p*9.1)*.07;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float sq(float x,float g){float w=max(fwidth(g)*1.1,.012),f=abs(fract(x)-.5)*2.;return mix(sst(.5-w,.5+w,f),.5,clamp(w*1.6-.5,0.,1.));}
float hc(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*37.);}
${look()||`// the five kinds of the colour chart: solid, metallic, hand-made pattern, colour-shifting, electroplated; then speckled and flakes for the production colours
void coat(vec3 a,vec3 b,float k,vec3 p,float nv,out vec3 c,out float me,out float ro){float mt=uOwn.y;
 c=a;me=0.;ro=mix(.42,.62,mt);
 if(k>5.5){float n=n3(p*vec3(.10,.17,.12))*.6+n3(p*.33)*.4;c=mix(a,b,sst(.50,.60,n)*.75);me=.3;ro=mix(.32,.5,mt);}
 else if(k>4.5){float n=n3(p*.22)*.4+n3(p*.55)*.35+h3(floor(p*1.3))*.25;c=mix(a,b,sst(.46,.62,n));me=.2;ro=mix(.4,.6,mt);}
 else if(k>3.5){me=1.;ro=mix(.1,.36,mt);c=a*1.12;}
 else if(k>2.5){c=mix(b,a,sst(.25,.92,nv));me=.55;ro=mix(.3,.48,mt);}
 else if(k>1.5){float n=fbm(p*vec3(.045,.03,.045)+fbm(p*.02)*3.);float v=sst(.07,.0,abs(n-.5))*.85+sst(.56,.66,n)*.6;c=mix(a,b,clamp(v,0.,1.));me=.15;ro=mix(.4,.6,mt);}
 else if(k>.5){float f=h3(floor(p*1.6));c=a*(.93+.22*f*f);me=.42;ro=mix(.34,.52,mt);}
}
// ---- two factory colours of the 2027 Propel Advanced SL 0 RED. Zones are placed in bike millimetres, read off the side photos on Giant Taiwan's site.
// Stencil look, as in the close-ups: each angular patch stays clean inside, and paint misted along two of its sides fades out over a couple of centimetres with a visible grain.
float flakes(vec2 q,vec3 p){float v=0.,px=max(length(fwidth(q)),.05);float grain=h3(floor(p*2.6));for(int l=0;l<2;l++){float g=l==0?47.:36.;vec2 o=q/g+float(l)*17.3,c=floor(o);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=c+vec2(i,j);float a=hc(k)*6.2832,e=hc(k+91.7),t=hc(k+47.1);if(e<(l==0?.08:.32))continue;
 vec2 d=(o-k-vec2(.5)-vec2(t-.5,e-.57)*.62)*g;d=vec2(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x);d.x+=d.y*(t-.5)*1.1;d.y+=d.x*(e-.57)*.5;vec2 h=g*vec2(.27+.15*t,.22+.16*e),r=abs(d)-h;
 float inside=sst(px*.7,-px*.7,max(r.x,r.y)),out1=length(max(r,0.));
 float lit=step(0.,d.y)*sst(1.5,-1.5,r.x+max(r.y,0.)*.35*(e-.3)),w=g*(.36+.2*e);
 float mist=lit*pow(clamp(1.-out1/w,0.,1.),1.5)*(.72+.28*e);mist*=mix(1.,.62+.76*grain,sst(0.,w*.8,out1)*clamp(1.6-px*2.2,0.,1.));
 v=mix(max(v,mist),v*.12,inside);}}return clamp(v,0.,1.);}
void silverTeal(vec3 p,out vec3 c,out float me,out float ro){float t=1.,f=1.;
#if !FORK
 if(p.x<-130.){t=p.y<130.?sst(-232.,-172.,p.x):0.;f=sst(-205.,-185.,p.x);}
 else if(p.y>468.){t=sst(82.,170.,p.x);f=sst(180.,225.,p.x);}
 else if(p.x<62.&&p.y>95.){t=1.-sst(228.,305.,p.y);f=1.-sst(100.,150.,p.y);}
#endif
 float k=flakes(vec2(p.x+p.z*.62,p.y+p.z*.12),p)*f*t;
 vec3 teal=mix(lin(vec3(.19,.75,.735)),lin(vec3(.0,.53,.57)),k),silver=lin(vec3(.715,.735,.75))*(.95+.1*h3(floor(p*1.6)));
 c=mix(silver,teal,t);me=mix(.42,.0,t);ro=mix(.36,.42,t);}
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
 c=mix(white,mix(neon(m),pale,s),a);}`}`).replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
{diffuseColor.rgb=vec3(.604,.604,.597);metalnessFactor=0.;roughnessFactor=.42;vec3 Ve=normalize(vViewPosition);float g=dot(normal,Ve);if(g<.22){normal=normalize(normal+Ve*(.22-g));clearcoatNormal=normal;}${look()?'px=max(max(length(dFdx(vMm)),length(dFdy(vMm)))*.8,.02);look(vMm,normalize(vNo),clamp(dot(normal,Ve),0.,1.),diffuseColor.rgb,metalnessFactor,roughnessFactor);}':`if(uScheme>4.5){float nv=clamp(dot(normal,Ve),0.,1.),z=zone(vMm,uOwn.x,FORK==1,uOwn.z>.5);
if(z<1.)coat(uA[0],uA[1],uKind.x,vMm,nv,diffuseColor.rgb,metalnessFactor,roughnessFactor);if(z>0.){vec3 c;float m,r;coat(uA[2],uA[3],uKind.y,vMm,nv,c,m,r);diffuseColor.rgb=mix(diffuseColor.rgb,c,z);metalnessFactor=mix(metalnessFactor,m,z);roughnessFactor=mix(roughnessFactor,r,z);}
z=zone3(vMm,uOwn.x,FORK==1);if(z>0.){vec3 c;float m,r;coat(uA[4],uA[5],uKind.z,vMm,nv,c,m,r);diffuseColor.rgb=mix(diffuseColor.rgb,c,z);metalnessFactor=mix(metalnessFactor,m,z);roughnessFactor=mix(roughnessFactor,r,z);}}else if(uScheme>3.5){float f=h3(floor(vMm*1.9)),nv=abs(dot(normal,Ve)),t=n3(vMm*.006)*.7+nv*1.25;vec3 gr=vec3(.60,.70,.655),pk=vec3(.70,.60,.69),bl=vec3(.60,.655,.72);vec3 tint=mix(mix(gr,pk,sst(.35,.75,t)),bl,sst(.95,1.35,t));diffuseColor.rgb=mix(vec3(.70,.71,.70),tint,.62-.30*sst(.5,1.,nv))*(.965+.06*f);metalnessFactor=.12;roughnessFactor=.36;}else if(uScheme>2.5){float f=h3(floor(vMm*1.6));diffuseColor.rgb=vec3(.0232,.0168,.0152)*(.93+.22*f*f);metalnessFactor=.42;roughnessFactor=.34;}else if(uScheme>1.5)silverTeal(vMm,diffuseColor.rgb,metalnessFactor,roughnessFactor);else if(uScheme>.5){miami(vMm,diffuseColor.rgb);metalnessFactor=0.;roughnessFactor=.42;}}`}`).replace('#include <dithering_fragment>','gl_FragColor.a=0.;').replace('#include <aomap_fragment>',`{float gAo=vAo,nv=saturate(dot(geometryNormal,geometryViewDir)),so=clamp(pow(nv+gAo,exp2(-16.*material.roughness-1.))-1.+gAo,0.,1.),dk=mix(1.,gAo,.45);reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=so;reflectedLight.directDiffuse*=dk;reflectedLight.directSpecular*=dk;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=so;clearcoatSpecularDirect*=dk;
#endif
}`)};return mat}
