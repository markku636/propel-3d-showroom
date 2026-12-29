// The production colours, one shader function each, drawn in bike millimetres. The places were read off the public product pictures, the drawing is this game's own.
// look() gets p = place in mm (x forward, y up, bottom bracket at 0,0), N = the surface's own direction, nv = how squarely it faces the eye, and gives colour, metalness and roughness. px = millimetres per screen pixel, so fine patterns turn into their mean before they flicker.
// The display curve of the game takes a little light off every colour, which turns muted paints gaudy and dark ones black; that part is put back here.
const hex=h=>{const c=[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2),m=Math.min(...c),up=m<.04?.4*Math.sqrt(m)-m:.04;return`vec3(${c.map(v=>(v+up*.85).toFixed(4)).join()})`};
// colours are written as #rrggbb inside the shader text and turned into linear numbers here
const glsl=t=>t.replace(/#[0-9a-f]{6}\b/g,hex);
const HELP=`
float px=1.;
float aa(float d){return clamp(.5+d/max(px,.08),0.,1.);}
float gone(float size){return clamp(1.7-px/size*.8,0.,1.);}
float ho=0.,hu=0.,ht=0.,hs=0.;
#define places(p) ho=p.x+.296*p.y;hu=p.x*.6595+p.y*.7517;ht=-p.x*.28402+p.y*.95882;hs=(p.x-388.)*.29237-(p.y-546.)*.9563-145.
// fine metal flake: its mean stays 1, single grains light up as the bike turns
float flake(vec3 p,float nv){float a=h3(floor(p*1.9)),b=h3(floor(p*1.9)+37.3);float g=abs(fract(b+nv*2.2)-.5)*2.;return 1.+gone(.55)*(.20*(a-.5)+.55*sst(.72,1.,a)*sst(.72,1.,g)-.03);}
vec3 rainbow(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
#if LITE
#define SHARDS 1
#else
#define SHARDS 2
#endif
// crushed crystal under the lacquer: small long splinters in loose groups; x = how much of one is here, yzw = its glint
vec4 crystal(vec3 p,float nv){vec4 r=vec4(0.);if(gone(2.2)<=0.)return r;float group=sst(.30,.62,n3(p*.052+4.)*.65+n3(p*.15)*.35);
 for(int l=0;l<SHARDS;l++){float g=l==0?8.5:5.2;vec2 q=vec2(p.x+p.z*.5,p.y+p.z*.2)/g+float(l)*9.7,c=floor(q);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=c+vec2(i,j);float a=hc(k)*6.2832,e=hc(k+51.7),t=hc(k+17.1);if(e>.06+.9*group)continue;
  vec2 d=(q-k-vec2(.5)-vec2(t-.5,e-.5)*.7)*g;d=vec2(cos(a)*d.x+sin(a)*d.y,cos(a)*d.y-sin(a)*d.x);d.y+=.10*d.x*d.x*(t-.5);vec2 h=g*vec2(.26+.30*t,.07+.15*hc(k+77.));float in1=aa(h.y*(1.-.6*abs(d.x)/h.x)-abs(d.y))*step(abs(d.x),h.x);
  float w=abs(fract(t*7.+nv*2.6+a)-.5)*2.;r=max(r,vec4(in1*(.25+.75*t),in1*pow(w,2.5)*mix(vec3(.75),rainbow(e*3.+nv*1.5+d.x*.08),.7)));}}
 return r*gone(2.2);}
// soft pale streaks blown backwards by the wind
float wind(vec2 q,float k){float a=n3(vec3(q.x*.010,q.y*.20,k)),b=n3(vec3(q.x*.022,q.y*.47,k+5.));return sst(.46,.86,a*.68+b*.32);}
// 1 on the outside of the bike, 0 on the faces that look at the wheel
float outer(vec3 p,vec3 N){return sst(-.35,.05,N.z*sign(p.z)*step(12.,abs(p.z)));}
// the side pattern of a finish: seen flat from the side, and on round fronts carried on along the surface
vec2 around(vec3 p,vec3 N,float half_){return p.xy+vec2(max(0.,half_-abs(p.z))*sst(.35,1.,N.x),0.);}
`;
// the band of five stripes that grow into the darker colour, on the seat tube, the stays and the fork; 1 = second colour
const BELT=`float belt(vec3 p,float up){
#if FORK
 float t=(189.3-p.y-.31*(p.x-532.))/6.5,i=floor(t);return t<0.?0.:t>5.14?1.:aa((1.7+.55*i)*.5-abs(t-i-.5)*6.5);
#else
 if(p.x>120.||p.x>62.&&p.y<440.)return 0.;
 float t=(336.55-p.y-.31*(p.x+88.))/6.7,i=floor(t),a=t<0.?0.:t>5.05?1.:aa((2.2+.7*i)*.5-abs(t-i-.5)*6.7),d=p.x-33.;
 float top=d<0.?min(498.6+.077*p.x,499.2):499.3-.26*d+.0022*d*d;return (1.-a)*aa(top+up-p.y);
#endif
}`;
const CRYSTAL=`void base(vec3 p,float nv,vec4 k,out vec3 c,out float me,out float ro){float f=n3(p*.35)*.5+n3(p*.9)*.5;c=#c8cacb*(.88+.24*f)+k.x*.16+k.yzw*.55;me=.12;ro=.34;}
void candy(vec3 p,vec3 N,float nv,vec3 deep,vec3 lit,out vec3 c,out float me,out float ro){vec4 k=crystal(p,nv);float t;
#if FORK
 t=1.;
#else
 places(p);t=p.x<40.?0.:p.y>470.?sst(48.,185.,p.x):sst(312.,470.,hu);
#endif
 float m,r;vec3 s;base(p,nv,k,s,m,r);float g=n3(p*.30)*.5+n3(p*.11)*.5;vec3 q=mix(deep,lit,(1.-sst(.35,1.,nv))*.5+g*.55)*(.88+.24*k.x)+lit*k.yzw*.14;q*=flake(p,nv);
 c=s*pow(max(q,vec3(.002))/s,vec3(t*t));me=mix(m,.18,t);ro=mix(r,.24,t);}`;
const TWO=`void ends(vec3 p,float nv,vec3 silver,vec3 tint,out vec3 c,out float me,out float ro){float t;
#if FORK
 t=1.-sst(215.,350.,hs);
#else
 t=p.x>40.?(p.y>478.?sst(60.,200.,p.x):sst(360.,520.,hu)):(1.-sst(-345.,-150.,p.x))*(1.-step(372.,p.y));
#endif
 c=mix(silver,tint,t)*flake(p,nv);me=.60;ro=.33;}`;
// code: [needed helpers, the function's body]
const L={
 carbon:['',`float a=n3(vec3(p.x*.03,p.y*.03,p.z*.03)+3.),b=sst(.45,.55,n3(vec3((p.x+p.y)*.05,(p.x-p.y)*.35,p.z*.1))),d=sst(.45,.55,n3(vec3((p.x-p.y)*.05,(p.x+p.y)*.35,p.z*.1)));c=mix(#232326,#2c2c30,mix(b,d,sst(.4,.6,a))*gone(1.5));me=.12;ro=.52;`],
 sunset:[BELT,`float z=belt(p,0.),f=flake(p,nv);vec3 b=mix(#744a94,#55568e,sst(.45,.90,nv));b=mix(b,#4d6da0,sst(.88,1.,nv)*.75);c=mix(b,#a9361f*(.85+.35*nv),z)*f;me=.22;ro=.30;`],
 racing:[BELT,`float z=belt(p,2.75);c=mix(#06524c*flake(p,nv),#4cce8e,z);me=.15*(1.-z);ro=mix(.34,.42,z);`],
 glacier:[BELT,`float z=belt(p,2.75);vec3 a=mix(#78c8be,#1f82ab,sst(.28,.84,nv));c=mix(a,#07579a*(.8+.4*nv),z)*flake(p,nv);me=.22;ro=.42;`],
 chameleon:['',`vec2 q=around(p,N,FORK==1?20.:22.);float v=texture2D(uPat,vec2((q.x+400.)*.001,q.y/560.)).r*outer(p,N);
 // the streaks are printed in dots on a slanted grid; the front edges carry a soft band from black over teal to blue
 vec2 g=fract(vec2(q.x+q.y,q.x-q.y)/1.75)-.5;float dots=mix(sst(-.24,.24,.66*sqrt(v)-length(g)),v,sst(.45,.9,px)),L=0.,e;
#if FORK
 e=q.x+.3876*(q.y-416.)-462.;L=sst(-15.,1.,e)*sst(75.,215.,q.y)*sst(418.,380.,q.y);
#else
 if(p.x>340.&&p.y>395.){e=q.x+.357*(q.y-486.)-437.;L=sst(-50.,-4.,e)*sst(396.,420.,q.y);}else if(abs(ho)<48.&&p.x<40.){e=q.x+.296*q.y-24.;L=sst(-19.,-1.,e)*sst(150.,185.,q.y)*sst(468.,438.,q.y);}
#endif
 vec3 b=mix(#07080a,#0b8f8c,sst(0.,.62,L));b=mix(b,#0f6fa8,sst(.6,1.,L));b=mix(b,#0a4a86,sst(4.,16.,e)*step(.01,L));
 float on=dots*sst(.03,.14,v);c=mix(b,mix(#1fae8a,#178f9a,sst(.7,.3,nv)),on)*mix(1.,flake(p,nv),max(on,L));me=.12*max(on,L);ro=.30;`],
 plasma:['',`vec2 q=around(p,N,FORK==1?20.:22.);vec3 v=texture2D(uPat,vec2((q.x+400.)*.001,q.y/560.)).rgb*outer(p,N);float gr=(h3(floor(p*2.4))-.5)*gone(.6);
 float a=clamp(v.r+gr*.16*v.r,0.,1.);c=mix(#08090c,#0b3f8c,sst(.05,.42,a));c=mix(c,#0a6fbe,sst(.40,.85,a));c=mix(c,#64b5c6*(1.+gr*.12),sst(.25,.9,v.g));c=mix(c,#a368b8,sst(.12,.7,v.b)*.85);me=.06*a;ro=.32;`],
 quartz:[CRYSTAL,`vec4 k=crystal(p,nv);base(p,nv,k,c,me,ro);float side=sst(.55,.95,abs(N.z));c=mix(#e6e7e6,#d2d4d3+k.x*.20+k.yzw*.5,side);me=0.;ro=.33;`],
 aurared:[CRYSTAL,`candy(p,N,nv,#8d0206,#cf0d10,c,me,ro);`],
 aurablue:[CRYSTAL,`candy(p,N,nv,#004fc6,FORK==1?mix(#0a5cc8,#16a6f2,sst(130.,330.,p.y)):#0a66cc,c,me,ro);`],
 nitro:['',`float t=1.,w=0.;
#if FORK
 w=sst(195.,235.,p.y)*sst(362.,335.,p.y);vec2 q=vec2(p.x-480.,p.y-.10*(p.x-480.));
#else
 vec2 q=vec2(p.x-390.,p.y-.14*(p.x-390.));
 if(ho<-30.&&p.y<372.&&p.x<-60.)t=p.y>92.+(p.x+385.)*.35?0.:sst(-300.,-215.,p.x);
 else if(p.x<62.&&p.y<470.||ho<40.&&p.x<-60.){t=sst(312.,248.,p.y);w=sst(182.,200.,p.y)*sst(285.,255.,p.y);q=vec2(p.x,p.y+.05*p.x);}
 else if(p.y>474.&&p.x<345.)t=sst(160.,222.,p.x);
 else w=max(sst(345.,372.,p.x)*sst(412.,432.,p.y)*sst(535.,508.,p.y),sst(300.,340.,p.x)*sst(425.,405.,p.y)*.8);
#endif
 float k=wind(q,2.)*w;vec3 v=mix(#7540b8,#5c2a9e,sst(.6,1.,nv));v=mix(v,#a184d8,k*.68)*flake(p,nv);c=mix(#c3c6c8*(.97+.03*flake(p,nv)),v,t);me=mix(.30,.15,t);ro=mix(.36,.30,t);`],
 goldsilver:[TWO,`places(p);ends(p,nv,#cdcecd,#b58263,c,me,ro);`],
 greensilver:[TWO,`places(p);ends(p,nv,#8b8c8f,mix(#7fe6e2,#6fdcd8,nv),c,me,ro);me*=mix(1.,.3,sst(.05,.4,c.g-c.r+.05));`],
 violetsilver:[TWO,`places(p);ends(p,nv,#7b7c7f,mix(#d4c8e4,#e4e8e8,sst(.35,.85,nv)),c,me,ro);me*=mix(1.,.2,sst(.3,.7,c.g));`],
 frost:['',`c=mix(#9ebdc5,#86abb8,sst(.4,.95,nv))*flake(p,nv);me=.22;ro=.50;`],
 tcrsunset:['',`vec3 b=mix(#825391,#625f9a,sst(.42,.88,nv));c=mix(b,#5470a2,sst(.84,1.,nv)*.85)*flake(p,nv);me=.22;ro=.30;`],
 lava:['',`vec3 b=mix(#a07a30,#a02f1a,sst(.14,.42,nv));b=mix(b,#3d1520,sst(.40,.70,nv));c=mix(b,#18162a,sst(.66,.90,nv))*(flake(p,nv)*2.2-1.2);me=.3;ro=.28;`],
 dragonfly:['',`vec3 b=mix(#80558f,#5b5e80,sst(.45,.78,nv));c=mix(b,#2f616c,sst(.72,.96,nv))*flake(p,nv);me=.25;ro=.28;`],
 graphite:['',`float d;
#if FORK
 d=.40+.10*sst(330.,380.,p.y);
#else
 d=p.x<20.?1.:p.y>445.+.155*p.x?mix(1.,.44,sst(20.,230.,p.x)):mix(1.,.42,sst(165.,275.,hu));
#endif
 float cl=n3(p*.075)*.6+n3(p*.21)*.4,sp=n3(p*vec3(1.25,1.05,1.2))*.62+n3(p*2.7+9.)*.38,th=d+(cl-.5)*.85*(1.-d)*2.;
 float on=mix(sst(-.05,.05,sp-(1.-th)*.62-.19),mix(clamp((th-.42)*1.5+.24,0.,1.),1.,sst(.8,1.,d)),sst(.9,2.4,px));on=mix(on,1.,sst(.9,1.,d));
 float g=h3(floor(p*1.1)+3.);vec3 m=#8f939d*mix(1.,.80+.95*g*g,(1.-sst(.8,1.,d))*gone(1.));c=mix(#090a0b,m*flake(p,nv),on);me=mix(.05,.42,on);ro=.34;`],
 purple:['',`vec3 si=#b7babd,mg=#8f1263,vi=#26095a,bl=#2a1cab,bk=#08070c;float ms=.85;
#if FORK
 float e=p.y+.55*(p.x-490.);c=mix(vi,bl,sst(300.,372.,p.y));c=mix(c,mg,sst(212.,250.,e)*sst(312.,284.,e)*.95);c=mix(c,mix(mg,bl,.7),step(284.,e)*step(e,296.)*.5);c=mix(bk,c,sst(70.,190.,p.y));
#else
 if(ho<-30.&&p.y<395.&&p.x<-60.){if(p.y>92.+(p.x+385.)*.35)c=si;else{c=mix(si,mix(#c56aa2,mg,.4),sst(-305.,-262.,p.x));c=mix(c,mg,sst(-262.,-225.,p.x));c=mix(c,bk,sst(-215.,-120.,p.x));ms=mix(.85,.5,sst(-300.,-260.,p.x));}}
 else if(p.y>444.+.155*p.x&&p.x<352.&&ho>-60.&&p.x>-95.||p.y>425.&&p.x<100.){float q=p.x-(p.y-444.-.155*p.x)*.9;c=mix(si,#c06aa0,sst(118.,158.,q));c=mix(c,mg,sst(150.,185.,q));c=mix(c,vi,sst(180.,235.,q));
  float ln=max(max(aa(2.2-abs(q-222.)),aa(1.3-abs(q-262.))),max(aa(3.-abs(q-280.))*.6,aa(1.2-abs(q-296.))));c=mix(c,mg*1.3,ln*.75);ms=mix(.85,.5,sst(120.,190.,q));}
 else if(p.x<62.&&p.y>98.&&ho<45.){c=mix(si,mix(si,mg,.55),sst(338.,305.,p.y));c=mix(c,mg,sst(315.,282.,p.y));c=mix(c,vi,sst(262.,232.,p.y));c=mix(c,bl*.75,sst(225.,190.,p.y)*.6);c=mix(c,bk,sst(185.,120.,p.y));ms=mix(.85,.5,sst(335.,290.,p.y));}
 else{ms=.5;float b=p.y*.6595-p.x*.7517;c=mix(bk,vi,sst(225.,285.,hu));c=mix(c,mg*.75,sst(318.,352.,hu)*sst(412.,385.,hu)*.9);c=mix(c,bl*.55,sst(415.,450.,hu)*sst(505.,470.,hu));c=mix(c,mg*.8,sst(470.,520.,hu)*sst(22.,40.,b+(hu-500.)*.02)*sst(600.,560.,hu)*.8);
  if(p.x>352.){float h=p.y-472.-(p.x-400.)*.25;c=mix(vi*.9,mg*.62,exp(-h*h/900.));c=mix(c,bl*.7,sst(520.,545.,p.y)*.7);}}
#endif
 me=ms;ro=mix(.24,.30,sst(.8,.5,ms));c*=mix(1.,flake(p,nv),.6);`],
 tcrmiami:['',`p.y-=sst(100.,440.,p.y)*mix(18.,10.,(p.x+110.)/510.)*float(1-FORK);places(p);float a=0.,m=0.,s=0.,col,w,o=ho,u=hu;
#if FORK
 a=1.-sst(262.,292.,p.y);m=sst(158.,205.,p.y);w=p.x+(p.y-240.)*.42;col=floor(w/9.);s=sq(p.y/11.+mod(col,2.)*.5,p.y/11.)*sst(200.,212.,p.y)*sst(268.,254.,p.y)*.55;
#else
 float b=p.y*.6595-p.x*.7517;
 if(o<-30.&&p.y<392.&&p.x<-48.){
  if(p.y>92.+(p.x+385.)*.35){m=sst(-335.,-300.,p.x);a=p.x>-180.?sst(-165.,-125.,p.x):1.-sst(-262.,-215.,p.x);w=p.y*.735-p.x*.678;s=sq(w/6.+floor((p.x*.735+p.y*.678)/21.)*.37,w/6.)*sst(-315.,-290.,p.x)*sst(-222.,-238.,p.x)*.5;}
  else{a=1.-sst(-215.,-165.,p.x);m=sst(-322.,-294.,p.x);}
 }else if(p.x<62.&&p.y>98.&&o<45.&&p.y<405.){
  if(p.y>322.){a=sst(338.,378.,p.y);m=1.;}else{a=(1.-sst(-6.,20.,o))*sst(306.,278.,p.y+o*.6)*sst(100.,132.,p.y);float g=p.y+o*mix(.1,.9,sst(200.,290.,p.y));col=floor((o+40.)/8.5);s=sq(g/12.+mod(col,2.)*.5,g/12.)*sst(158.,172.,p.y)*sst(290.,276.,p.y)*.6;}
 }else if(p.y>425.+.152*p.x&&p.x<348.||p.x<0.){
  if(p.x<150.){a=sst(562.,535.,p.y)*(1.-sst(18.,92.,p.x));m=1.;w=p.x+(p.y-440.)*.75;s=sq(w/9.5,w/9.5)*sst(-42.,-30.,p.x)*sst(66.,50.,p.x)*sst(8.,4.,abs(p.y-437.-.15*p.x))*.7;}
  else{a=sst(288.,318.,p.x);m=0.;}
 }else{
  float line=u-b*.10,h=sst(498.,540.,line-b*.30+6.*n3(p*.05)),d=p.x-.45*(p.y-430.);
  float ad=sst(78.,128.,u)*(1.-sst(476.,512.,line+b*.55)*sst(16.,-4.,b)),md=sst(290.,362.,u),ah=sst(372.,398.,p.y+(p.x-345.)*.10+8.),mh=sst(372.,432.,d);
  a=mix(ad,ah,h);m=mix(md,mh,h);
  float n=step(398.,p.x)+step(422.-(470.-p.y)*.08,p.x)+step(441.,p.x),sl=mix(.62,.22,sst(420.,535.,p.y)),hw=(p.y-sl*(p.x-385.))/13.5,k=sq(hw+n*.5,hw)*sst(372.,384.,p.x)*.62;
  float cu=floor((u+b*.35)/27.),dir=mod(cu,2.),dw=(u*.5+b*(dir>.5?1.:-.55))/8.6,ds=sq(dw+dir*.5,(u*.6+b)/8.6)*sst(100.,118.,u)*sst(330.,290.,u)*.55,streak=sst(.62,.8,n3(vec3(u*.012,b*.35,3.)))*sst(320.,350.,u)*.28;
  s=mix(max(ds,streak),k,h);
 }
#endif
 c=mix(#e6e7e7,mix(m<.5?mix(#089eee,#8470cc,sst(0.,1.,m*2.)):mix(#8470cc,#f45577,sst(0.,1.,m*2.-1.)),#cfcee0,s),a);me=0.;ro=.40;`],
 turboteal:['',`vec3 b=mix(#86bccb,#5796b2,sst(.45,.97,nv)),g=mix(#52b8ae,#1f938c,sst(.45,.97,nv)),d=#086a94;
#if FORK
 c=mix(b,g,sst(345.,395.,p.y));c=mix(c,d,sst(372.,325.,p.y)*sst(215.,262.,p.y)*.8);c=mix(c,mix(#c0c884,#98a25a,sst(.35,.95,nv)),sst(245.,205.,p.y));
#else
 float low=p.x<-60.&&ho<-30.?(p.y>92.+(p.x+385.)*.35?sst(230.,140.,p.y):1.):sst(230.,110.,p.y);c=mix(b,g,low);
 if(p.x>300.&&p.y>400.){float h=p.y-.16*(p.x-400.);c=mix(c,d,sst(385.,418.,p.x-.3*(p.y-470.)*0.)*exp(-pow((h-482.)/34.,2.))*.85);c=mix(c,g,max(sst(515.,540.,h),sst(400.,440.,p.x)*sst(452.,425.,h))*.85*sst(330.,380.,p.x));}
#endif
 c*=flake(p,nv);me=.18;ro=.44;`],
 kom:['',`vec2 q=around(p,N,FORK==1?18.:22.);if(FORK==0&&p.y>440.)q.y-=4.5*sst(345.,300.,p.x);float v=texture2D(uPat,vec2((q.x-40.)/560.,(q.y-60.)/500.)).r*outer(p,N)*step(40.,q.x)*step(60.,q.y);c=mix(#e6e9e6,#3a3d3f,clamp(v*1.25,0.,1.));me=0.;ro=.34;`]};
export const LOOKS=Object.fromEntries(Object.entries(L).map(([k,[need,body]])=>[k,glsl(`${HELP}${need}\nvoid look(vec3 p,vec3 N,float nv,out vec3 c,out float me,out float ro){places(p);\n${body}\n}`)]));
export const DRAWN=new Set(['chameleon','plasma','kom']);   // these also need a drawn pattern, see patterns.js
// How the word mark is made. foil: 3 mirror foil, 4 rainbow foil, 5 cracked blue lacquer, 6 brushed metal with fine slanted lines. a = its ground, b = what tints the glow, p = [width of the colours, drift along the word, streaks, strength], at = where in the rainbow it starts, top = the small word on the top tube. For mirror foil p = [width of the dark strip, how bright it is away from the side view]
export const MARKS={
 aurared:{foil:3,a:'#ded28d',b:'#2a240d',p:[.40,.95,0,0],top:'#f5f2ee'},aurablue:{foil:3,a:'#e4e7ea',b:'#171b26',p:[.44,.42,0,0],top:'#f4f6f8'},quartz:{foil:5,a:'#1b3668',b:'#7f97bb',p:[0,0,0,0],top:'#8397bb'},sunset:{foil:6,a:'#d39a4c',b:'#f3dcae',p:[0,0,0,0]},
 goldsilver:{foil:4,a:'#b3adb3',b:'#ffffff',p:[1.25,.12,.12,1],top:'#cfb09b'},graphite:{foil:4,a:'#a3a5b8',b:'#ffffff',p:[1.0,.35,.55,.50],at:.86},tcrsunset:{foil:4,a:'#c98a9f',b:'#ffd9c8',p:[.9,.40,.45,.45],at:.05},
 turboteal:{foil:4,a:'#566a7c',b:'#ffe9b0',p:[1.0,.62,.70,.90],at:.50},lava:{foil:4,a:'#5aa6ac',b:'#40c8ff',p:[.55,.30,.45,1],at:.70},dragonfly:{foil:4,a:'#4a5362',b:'#ffd6c8',p:[1.1,.60,.75,.72],at:.78}};
