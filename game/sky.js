// Roads after real ones: for each its light, the land beside it and a sky of its own, made from numbers (the three made-up places use painted skies instead). The sky is GLSL for world.js: vec3 pano(vec3 n) gives the colour seen in direction n, eye is where one stands.
// x points east. What lies far below is drawn where the view meets it, so that it moves as it should while the road climbs
// fb, ss: the noise and the smooth step of world.js
export const LAMP=23,BLUEC='vec3(.16,.44,1.)';   // the blue road: metres between two lamps, and their colour
// The blue road. Night: stars, a glow over the towns, hills to the east, and below the lights of the plain, street by street, with the harbour and the dark sea behind it. Evening: the sun goes down over the sea
const night=(dusk,sun)=>`uniform vec3 eye;uniform float time;
// one field of lamps on the plain: p place, S size of a cell, k how many cells have one. Each is a round point, whatever the distance
float dots(vec2 p,float S,float k,vec3 n,float seed,vec2 line,out float h){vec2 c=floor(p/S);h=hh(c+seed);vec2 j=.5+(vec2(hh(c+seed+11.),hh(c+seed+23.))-.5)*line;vec3 q=normalize(vec3((c.x+j.x)*S,0.,(c.y+j.y)*S)-eye);float a=length(q-n);return step(h,k)*(smoothstep(.0024,.0006,a)+.16*smoothstep(.0075,.0,a));}
vec3 plain(vec3 n,vec3 far_){float H=max(eye.y,12.),d=H/max(-n.y,1e-4);vec2 p=eye.xz+n.xz*d,c=p-vec2(1000.,200.);float shore=-2750.+520.*(ff(vec2(p.y*.0005,3.))-.5)*2.,sea=smoothstep(60.,-60.,p.x-shore);
 float R=length(c),town=smoothstep(.40,.62,ff(p*.00085+5.));town=(town*.95+.07)*(.35+.65*smoothstep(.30,.55,ff(p*.0042+1.)));town*=1.-sea;float port=exp(-pow(length((p-vec2(shore+260.,-500.))/vec2(420.,900.)),2.))*(1.-sea);
 vec3 l=vec3(0.);float S=R<2600.?64.:R<5200.?118.:210.,h,a=dots(p,S,.60*town+.02,n,1.,vec2(.8),h);l+=a*mix(vec3(1.,.72,.42),mix(vec3(1.,.90,.74),vec3(.62,.84,1.),step(.72,fract(h*91.))),step(.45,fract(h*37.)))*(.35+.9*fract(h*53.));
 // main streets: closer together and in rows, orange
 {const float T_=.42;vec2 q=mat2(cos(T_),sin(T_),-sin(T_),cos(T_))*p;float G=S*5.5,row=abs(fract(q.y/G)-.5)*G,col_=abs(fract(q.x/G+.3)-.5)*G;vec2 m=row<S*.5?vec2(floor(q.x/(S*.42))+.5,(floor(q.y/G)+.5)/(S*.42)*G):vec2(0.);if(row<S*.5||col_<S*.5){vec2 w=row<S*.5?vec2((floor(q.x/(S*.45))+.5)*S*.45,(floor(q.y/G)+.5)*G):vec2((floor(q.x/G+.3)+.2)*G,(floor(q.y/(S*.45))+.5)*S*.45);vec2 b=transpose(mat2(cos(T_),sin(T_),-sin(T_),cos(T_)))*w;vec3 g=normalize(vec3(b.x,0.,b.y)-eye);float e=length(g-n);l+=vec3(1.,.60,.26)*(smoothstep(.0021,.0005,e)+.14*smoothstep(.007,0.,e))*(.25+.75*town)*(1.-sea);}}
 {float h2,b=dots(p,46.,.8*port,n,61.,vec2(.7),h2);l+=vec3(1.,.82,.52)*b*1.3;b=dots(p,900.,.12*sea,n,71.,vec2(.8),h2);l+=vec3(1.,.93,.80)*b;}
 float haze=1.-exp(-d/${dusk?'5200.':'9500.'});
 ${dusk?`vec3 g=mix(vec3(.245,.235,.235),vec3(.33,.30,.28),ff(p*.0031))*(.8+.35*ff(p*.02)),w=mix(vec3(.30,.33,.42),vec3(1.,.66,.42),pow(max(0.,dot(normalize(n.xz),normalize(vec2(${sun[0]},${sun[2]})))),14.));g=mix(g,w*(.92+.16*ff(p*vec2(.004,.0012))),sea);return mix(g,far_,min(1.,haze*mix(1.05,.45,sea)))+l*.42*exp(-d/9000.);`
 :`vec3 g=vec3(.046,.054,.080)*(.7+.6*ff(p*.004))+vec3(.150,.098,.055)*town*(.4+.8*ff(p*.0016+9.));g=mix(g,vec3(.045,.060,.098),sea);return mix(g,far_*.72,haze*.85)+l*exp(-d/13000.)*1.15;`}}
vec3 pano(vec3 n){float e=n.y;vec2 a=normalize(n.xz+1e-5);float west=.5-.5*a.x;
 ${dusk?`vec3 S=normalize(vec3(${sun.join()}));float s=max(0.,dot(n,S)),w=pow(west,2.);vec3 hor=mix(vec3(.60,.53,.60),vec3(1.,.66,.42),w),c=mix(hor,mix(vec3(.46,.48,.62),vec3(.60,.50,.55),w),smoothstep(0.,.22,e));c=mix(c,vec3(.24,.34,.55),smoothstep(.10,.75,e));
 if(e>.0){vec2 q=n.xz/(e+.10);float k=smoothstep(.50,.80,ff(q*vec2(.55,1.5)+2.)*.7+ff(q*2.1)*.3)*smoothstep(.0,.07,e);c=mix(c,mix(vec3(.52,.44,.52),vec3(1.,.62,.44),w*.8+.2*s),k*.72);}
 c+=vec3(1.,.55,.22)*(pow(s,10.)*.20+pow(s,90.)*.28);c=mix(c,vec3(1.,.95,.80),smoothstep(.99925,.99955,s));`
 :`vec3 glow_=mix(vec3(.42,.285,.20),vec3(.17,.15,.17),west*west),hor=vec3(.115,.130,.190)+glow_*.66,c=mix(hor,vec3(.105,.130,.220),smoothstep(0.,.20,e));c=mix(c,vec3(.050,.070,.150),smoothstep(.10,.70,e));
 if(e>.02){vec2 q=n.xz/(e+.16);float k=smoothstep(.48,.82,ff(q*vec2(.45,1.1)+4.)*.7+ff(q*1.9)*.3);vec3 o=n*170.,i=floor(o),f=fract(o)-.5;float h=hh(i.xy+i.z*17.),b=fract(h*57.);vec3 j=(vec3(hh(i.yz+3.),hh(i.zx+5.),hh(i.xy+7.))-.5)*.5;c+=vec3(.80,.88,1.)*step(h,.050)*smoothstep(.20,.03,length(f-j))*(.30+.9*b*b)*smoothstep(.03,.22,e)*(1.-k);c=mix(c,vec3(.145,.145,.185)+glow_*.34*exp(-e*3.5),k*.62);}`}
 // the central mountains, far away in the east, and low hills all round
 {float u=atan(a.y,a.x),m=.016+.060*smoothstep(.25,1.,a.x)*(.55+.9*ff(vec2(u*3.1+20.,1.)))+.010*ff(vec2(u*9.+40.,5.));m*=smoothstep(-.35,.15,a.x);float r=smoothstep(m+.0016,m-.0016,e);c=mix(c,${dusk?'mix(hor*.72,vec3(.40,.38,.47),.6)':'vec3(.066,.076,.115)+glow_*.12'},r*step(0.,e)*step(.001,m));}
 if(e<.0008)c=mix(plain(vec3(n.x,min(n.y,-.0004),n.z),hor),c,smoothstep(-.0012,.0008,e));
 // wind turbines along the shore: only their red lamps can be seen
 if(abs(e+.01)<.05&&a.x<-.1)for(int i=0;i<9;i++){vec3 q=normalize(vec3(-2700.-120.*hh(vec2(float(i),3.)),96.,-1900.+float(i)*430.)-eye);float k=length(q-n);c+=vec3(1.,.10,.06)*smoothstep(.0022,.0004,k)*(.15+.85*step(.5,fract(time*.42)));}
 return min(c,vec3(1.));}`;
// Clouds over green mountains, by day or in the evening. tops: for each mountain its height, direction and width; gap: the direction without any, and its width; below: what is seen under the horizon
const hills=(tops,gap,below,wide='.070')=>(dusk,sun)=>`uniform vec3 eye;uniform float time;
const vec3 SUN=normalize(vec3(${sun.join()}));
float bell(float u,float c,float w){float d=abs(u-c);d=min(d,6.28318-d);return exp(-d*d/(w*w));}
float top(float u){float m=0.;${tops.map(t=>`m=max(m,${t[0]}*bell(u,${t[1]},${t[2]}));`).join('')}return m+(.024*ff(vec2(u*4.+30.,2.))+.007*ff(vec2(u*21.+60.,7.)))*smoothstep(.0,.05,m+.012)-.012-.03*bell(u,${gap[0]},${gap[1]});}
vec3 pano(vec3 n){float e=n.y;vec2 a=normalize(n.xz+1e-5);float s=max(0.,dot(n,SUN));
 ${dusk?`float w=pow(.5+.5*dot(a,normalize(SUN.xz)),2.);vec3 hor=mix(vec3(.62,.56,.62),vec3(1.,.70,.46),w),c=mix(hor,mix(vec3(.46,.49,.63),vec3(.62,.52,.56),w),smoothstep(0.,.24,e));c=mix(c,vec3(.24,.35,.57),smoothstep(.10,.75,e));`
 :`float w=pow(.5+.5*dot(a,normalize(SUN.xz)),3.);vec3 hor=mix(vec3(.74,.82,.87),vec3(.90,.90,.86),w),c=mix(hor,vec3(.50,.69,.87),smoothstep(0.,.26,e));c=mix(c,vec3(.20,.42,.74),smoothstep(.12,.80,e));`}
 if(e>.0){vec2 q=n.xz/(e+.14)+time*.0016;float f=ff(q*vec2(.62,.80)+2.)*.62+ff(q*2.3+5.)*.26+ff(q*5.1)*.12,k=smoothstep(.47,.66,f)*smoothstep(.0,.10,e),l=smoothstep(-.10,.14,f-(ff((q+SUN.xz*.22)*vec2(.62,.80)+2.)*.62+ff((q+SUN.xz*.22)*2.3+5.)*.26+.06));
  c=mix(c,${dusk?'mix(mix(vec3(.44,.38,.48),vec3(.80,.52,.46),w),mix(vec3(.72,.58,.62),vec3(1.,.70,.50),w),l)':'mix(vec3(.66,.73,.81),vec3(.985,.985,.98),l)'},k*.88);}
 c+=${dusk?'vec3(1.,.55,.22)*(pow(s,10.)*.18+pow(s,90.)*.26)':'vec3(1.,.95,.84)*(pow(s,24.)*.10+pow(s,300.)*.35)'};${dusk?'c=mix(c,vec3(1.,.95,.80),smoothstep(.99925,.99955,s));':''}
 float u=atan(a.y,a.x);
 // the far side of the valley, then the near mountains, with light on the slopes that face the sun
 {float m=.030+.040*ff(vec2(u*2.3+10.,4.))-.05*bell(u,${gap[0]},${gap[1]}*1.13)-${gap[2]||'0.'},r=smoothstep(m+.0018,m-.0018,e);c=mix(c,mix(${dusk?'vec3(.40,.38,.47)':'vec3(.42,.55,.60)'},hor,.38),r*step(0.,e+.01));}
 {float m=top(u),r=smoothstep(m+.0014,m-.0014,e)*smoothstep(-.03,.0,e+.02);if(r>.0){float sl=(top(u+.02)-top(u-.02))*25.,x=ff(vec2(u*17.+e*22.,3.))-.5,rav=ff(vec2(u*44.+e*30.,e*16.+2.)),tx=ff(vec2(u*130.,e*190.));vec2 tu=vec2(-a.y,a.x);float li=clamp(.62-dot(tu,SUN.xz)*sl*.55+x*.55+(rav-.5)*.7,.22,1.12);
  vec3 g=mix(vec3(.13,.205,.075),vec3(.26,.335,.12),tx);g=mix(g,vec3(.47,.45,.33),smoothstep(.50,.72,ff(vec2(u*11.+4.,e*34.)))*.55*smoothstep(.0,.07,e));g*=li*${dusk?'mix(vec3(.62,.56,.72),vec3(1.15,.84,.62),li)':'1.12'};
  g=mix(g,hor,.26+.44*smoothstep(.085,.0,e));c=mix(c,g,r);}}
 ${below(dusk,sun)}
 return min(c,vec3(1.));}`;
// the Yangjin road: volcanoes all round, and a valley that opens towards the coast
const volcanoes=hills([['.165','.15','.50'],['.150','1.12','.40'],['.195','-.88','.44'],['.100','2.02','.42'],['.095','-1.80','.36']],['-2.80','.55'],(dusk,sun)=>`if(e<.0008){vec3 v=vec3(n.x,min(e,-.0004),n.z);float H=max(eye.y-190.,40.),d=H/-v.y;vec2 p=eye.xz+v.xz*d;float t=dot(p,normalize(vec2(-1.,-.36)))+500.*(ff(vec2(dot(p,vec2(-.36,1.))*.0007,5.))-.5),sea=smoothstep(4150.,4260.,t),f=ff(p*.0042),x=ff(p*.021);
  vec3 g=mix(vec3(.105,.165,.060),vec3(.235,.300,.115),f)*(.62+.75*x);g=mix(g,vec3(.36,.40,.20),smoothstep(.56,.66,ff(p*.0023+8.))*smoothstep(1500.,2600.,t)*.8);
  // the houses of the town by the sea
  {vec2 q=floor(p/26.);float h=hh(q);g=mix(g,mix(vec3(.55,.53,.50),vec3(.78,.75,.70),fract(h*31.)),step(h,.42)*smoothstep(2900.,3600.,t)*smoothstep(.40,.56,ff(p*.0019+2.))*(1.-smoothstep(3000.,9000.,d)*.6));}
  g*=${dusk?'vec3(.92,.72,.64)':'1.'};vec3 wa=${dusk?'mix(vec3(.34,.37,.47),vec3(1.,.72,.50),pow(max(0.,dot(a,normalize(SUN.xz))),10.))':'mix(vec3(.16,.33,.45),vec3(.34,.52,.62),smoothstep(4200.,9000.,t))'};g=mix(g,mix(wa,vec3(.88),smoothstep(36.,6.,abs(t-4215.))*.7),sea);
  float mist=smoothstep(.50,.74,ff(p*.0011+vec2(time*.003,1.)))*.55*(1.-sea);g=mix(g,hor*1.02,clamp(1.-exp(-d/${dusk?'4600.':'6200.'})+mist*.5,0.,1.));c=mix(g,c,smoothstep(-.0012,.0008,e));}`);
// the north coast: the open sea nearly all round, the volcanoes behind the land, and a small steep island far out
const coast=hills([['.120','1.15','.36'],['.150','1.72','.34'],['.085','2.35','.40'],['.060','.55','.30'],['.040','-1.02','.050']],['-1.9','1.5','.055'],(dusk,sun)=>`if(e<.0008){float d=max(eye.y+3.,2.)/max(-e,.0004);vec2 p=eye.xz+a*d;
  vec3 wa=${dusk?'mix(vec3(.33,.36,.47),vec3(1.,.70,.48),pow(max(0.,dot(a,normalize(SUN.xz))),8.))':'mix(vec3(.12,.30,.42),vec3(.36,.55,.66),smoothstep(700.,7000.,d))'}*(.93+.14*ff(p*vec2(.004,.011)));c=mix(mix(wa,hor,.75*(1.-exp(-d/9000.))),c,smoothstep(-.0012,.0008,e));}`);
// where the road crosses a gully on the red bridge: its middle, its direction, half its length
export const BRIDGE={x:430,z:-15,dx:.9995,dz:-.03,half:66};
export const gully=(x,z,ss)=>{const u=(x-BRIDGE.x)*BRIDGE.dx+(z-BRIDGE.z)*BRIDGE.dz;return 30*Math.exp(-((u/40)**2))*ss(250,140,Math.abs(z-BRIDGE.z))};
// the north coast: where its sights are, in metres from the start when ridden forwards
export const SIGHT={light:1030,reef:1860,gate:2185,boulders:[2990,3670],rocks:5120,shed:6150};
export const LOOKS=({fb,ss})=>({
blue:{day:{sun:[-.35,.72,-.60],sunC:0xb4c8ff,sunI:1.25,env:1.05,fog:[0x141c31,.00095],bounce:0x20262f,exposure:1.16,margin:190,plant:1,night:1},
 dusk:{sun:[-.94,.19,-.20],sunC:0xffa96e,sunI:3.0,env:.82,fog:[0xa8929a,.00085],bounce:0x4d423f,exposure:1.05,margin:190,plant:1},
 // a road on a ridge: the ground falls away on the outside and hardly rises on the inside
 land(e,side,x,z){if(e<0)return-.38;const f=fb(x/24,z/24,3);if(side<0)return-.38-e*.10-Math.max(0,e-9)*.20-Math.max(0,e-40)*.16-ss(2,22,e)*5*(f-.34);return-.40-ss(0,4,e)*.25+ss(2,26,e)*(6*(f-.46)+e*.012)+ss(50,120,e)*9*(fb(x/90,z/90,9)-.5)},sky:night},
yangjin:{day:{sun:[-.50,.60,-.62],sunC:0xfff1dc,sunI:3.4,env:.95,fog:[0xb7c6cf,.00100],bounce:0x5d6249,exposure:1.0,margin:190,plant:1},
 dusk:{sun:[-.90,.22,.37],sunC:0xffac72,sunI:3.1,env:.84,fog:[0xa9959b,.00090],bounce:0x50453e,exposure:1.05,margin:190,plant:1},
 // a road along the side of a mountain: up on the inside, down on the outside, and a gully under the bridge
 land(e,side,x,z){const dip=gully(x,z,ss);if(e<0)return-.38-dip;const f=fb(x/24,z/24,3);if(side<0)return-.38-e*.16-Math.max(0,e-7)*.26-ss(2,22,e)*6*(f-.34)-dip;if(e<1.9)return-.58-dip;e-=1.9;return-.45+ss(0,3.5,e)*1.5+e*.05+Math.max(0,e-22)*.16*(.4+1.1*fb(x/62,z/62,5))+ss(2,16,e)*6*(f-.42)-dip},sky:volcanoes},
north:{day:{sun:[-.62,.58,.20],sunC:0xfff0d8,sunI:3.4,env:.95,fog:[0xbccfdb,.00070],bounce:0x8d8a72,exposure:1.0,margin:210,plant:1,sea:-3.2},
 dusk:{sun:[-.90,.21,-.30],sunC:0xffb074,sunI:3.2,env:.85,fog:[0xbd9f98,.00080],bounce:0x7a6252,exposure:1.04,margin:210,plant:1,sea:-3.2},
 // low road: a beach. High road: a cliff down to the water. Two capes reach out into the sea
 make(T){const side=-T.inside,at=(s,d)=>{const o=T.at(T.rev?T.L-s:s,side*(T.wall+d));return[o.x,o.z]},C=[[...at(SIGHT.light,62),118,95],[...at(SIGHT.rocks,44),64,120]];
  return(e,sd,x,z,b)=>{if(e<0)return-.34;if(sd<0){let out=0;for(const[cx,cz,a,w]of C)out=Math.max(out,a*Math.exp(-((x-cx)**2+(z-cz)**2)/(w*w)));e-=Math.min(out,Math.max(0,e-4));const h=Math.max(0,b-2),y=-.34-e*.085-ss(1.5,9,e)*.55*(fb(x/5,z/5,3)-.3)-ss(9,30,e)*3.2-(out>1?ss(.5,4,out)*(fb(x/7,z/7,5)-.5)*1.1:0),t=ss(3,14+h*1.5,e+5*(fb(x/9,z/9,8)-.5));return h>.5?y+(Math.min(y,-6.7-e*.05-b)-y)*t*Math.min(1,h/2):y}
   if(e<1.9)return-.6;e-=1.9;return-.42+ss(0,5,e)*1.1+e*.10*(.3+1.4*fb(x/34,z/34,5))+Math.max(0,e-16)*.17*fb(x/70,z/70,9)+ss(1,8,e)*2.2*(fb(x/9,z/9,6)-.4)}},sky:coast}});

