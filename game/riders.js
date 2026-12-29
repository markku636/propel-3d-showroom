// Bikes and riders: loads the light models, and poses every moving part each frame. The player gets the detailed bike with the real paint, the rivals share simpler ones.
import * as THREE from 'three';
import {patch,ZONE,FACTORY} from './paint.js?v=12292200';
import {MARKS,DRAWN} from './looks.js?v=12292200';
import {read,colours,inks} from './finish.js?v=12292200';
import {MeshoptDecoder as MD} from './vendor/libs/meshopt_decoder.js';
const RX=-Math.sqrt(405**2-69.5**2),FX=RX+980,AY=69.5,FLOOR=AY-339,MID=(RX+FX)/2;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function geom(o){const g=new THREE.BufferGeometry(),n=o.n,dec=(b,s)=>{const t=new Uint8Array(n*s);MD.decodeVertexBuffer(t,n,s,bytes(b));return t},p=new Int16Array(dec(o.p,8).buffer),f=new Float32Array(n*3),q=dec(o.o,4),nr=new Int8Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){f[i*3+k]=p[i*4+k]/20;nr[i*3+k]=q[i*4+k]}
 g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,3,true));const ix=new Uint8Array(o.m*4);MD.decodeIndexBuffer(ix,o.m,4,bytes(o.i));let I=new Uint32Array(ix.buffer);if(n<65536)I=new Uint16Array(I);g.setIndex(new THREE.BufferAttribute(I,1));
 if(o.a){const a=dec(o.a,8),c=new Uint8Array(n*3),m=new Uint8Array(n*2),t=new Uint8Array(n*2);for(let i=0;i<n;i++){c.set(a.subarray(i*8,i*8+3),i*3);m[i*2]=a[i*8+3];m[i*2+1]=a[i*8+4];t[i*2]=a[i*8+5];t[i*2+1]=a[i*8+6]}g.setAttribute('aCol',new THREE.BufferAttribute(c,3,true));g.setAttribute('aMr',new THREE.BufferAttribute(m,2,true));g.setAttribute('aTint',new THREE.BufferAttribute(t,2,true))}
 if(o.u)g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(dec(o.u,4).buffer),2,true));if(o.s)g.userData.size=o.s;return g}
// a mark laid on one side of a tube: the tube's own triangles under it, with the picture wrapped round. c = middle, d = direction of the words, size = length and height, r = how round the tube is across the words and m where its middle lies
function wrap(g,{c,d,size:[w,h],r=0,m=0,s0=0},side){const p=g.attributes.position,q=g.attributes.normal,ix=g.index.array,at=new Map(),P=[],N=[],U=[],I=[],n=[-d[1],d[0]];
 const uv=i=>{const x=p.getX(i)-c[0],y=p.getY(i)-c[1],a=x*d[0]+y*d[1],b=x*n[0]+y*n[1];return[a/w*side+.5,(r?r*Math.asin(Math.max(-1,Math.min(1,(b-m)/r)))-s0:b)/h+.5]};
 for(let i=0;i<ix.length;i+=3){const t=[ix[i],ix[i+1],ix[i+2]];if(t.some(k=>p.getZ(k)*side<1||q.getZ(k)*side<.12))continue;const k=t.map(uv);if([0,1].some(e=>k.every(v=>v[e]<0)||k.every(v=>v[e]>1)))continue;t.forEach((v,j)=>{if(!at.has(v)){at.set(v,P.length/3);for(const[A,B]of[[P,p],[N,q]])A.push(B.getX(v),B.getY(v),B.getZ(v));U.push(...k[j])}I.push(at.get(v))})}
 const o=new THREE.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',N,3],['uv',U,2]])o.setAttribute(k,new THREE.Float32BufferAttribute(a,s));o.setIndex(I);o.userData.size=[w,h];return o}
// word marks at the places and sizes of the production bikes, where the showroom's own differ: down tube and fork of the TCR, fork and top tube of the Propel
const LAID={tbig:{on:'body',of:'tcr',c:[224.3,248],d:[.671,.7415],size:[357,49],r:24.5,m:3,s0:-5},tfork:{on:'steer',of:'tcr',c:[549.7,149.2],d:[.4,-.9165],size:[122,18]},pfork:{on:'steer',c:[554,140],d:[.4103,-.912],size:[131,19]},ptop:{on:'body',c:[291.5,506],d:[.9975,.07],size:[65,10]}};
// one side (sign of z) of a shape that holds both
function half(g,side){const p=g.attributes.position,ix=g.index.array,o=[];for(let i=0;i<ix.length;i+=3)if(p.getZ(ix[i])*side>0)o.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(o);return g}
// one material for everything that is not frame paint: colour, metal and roughness come with the points, team colours with the rider
const CLOTH=`
varying vec3 vP,vIA,vIB;varying float vSkin,vCode;
${ZONE}
float ln(float w,float d){float a=max(fwidth(d),.001);return clamp((w-abs(d))/a+.5,0.,1.);}      // a line of half width w around d = 0
float up(float d){float a=max(fwidth(d),.001);return clamp(d/a+.5,0.,1.);}
float hv(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hv(i),hv(i+vec3(1,0,0)),f.x),mix(hv(i+vec3(0,1,0)),hv(i+vec3(1,1,0)),f.x),f.y),mix(mix(hv(i+vec3(0,0,1)),hv(i+vec3(1,0,1)),f.x),mix(hv(i+vec3(0,1,1)),hv(i+vec3(1,1,1)),f.x),f.y),f.z);}
float shell(vec3 p){float C=cos(.17),S=sin(.17);vec2 a=p.xy-vec2(446.,1310.);vec3 q=vec3((a.x*C+a.y*S)/155.,(-a.x*S+a.y*C)/94.,p.z/95.);float k=length(q);return k*(k-1.)/length(q/vec3(155.,94.,95.));}
void cloth(inout vec3 c,inout float me,inout float ro){vec3 p=vP,A=vIA,B=vIB,skin=mix(vec3(.585,.335,.225),vec3(.150,.074,.044),vSkin),bib=vec3(.0135,.0142,.0165);float k=floor(vCode+.5),z=abs(p.z);
 if(k<1.5){float t=(p.x+225.)*.86+(p.y-880.)*.5,h=p.x*.87+(p.y-1150.)*.5,u=p.y-(960.+(p.x+120.)*.5);
  c=A;c=mix(c,B,up(z-128.+p.x*.05+t*.03)*up(88.-u)*up(t-20.));                     // side panels
  c=mix(c,B,ln(9.,t-268.-z*.20)*up(u-20.));c=mix(c,B,ln(2.6,t-290.-z*.20)*up(u-20.)); // two bands across the back
  c=mix(c,B,(1.-up(u+40.))*ln(3.,p.z));                                          // zip
  c=mix(c,bib,up(27.-t-9.*cos(z*.016)));c=mix(c,B,ln(3.5,t-34.-9.*cos(z*.016)));c=mix(c,B,up(h-345.));c=mix(c,skin,up(h-355.));ro=mix(.74,.66,up(26.-t));}
 else if(k<2.5){c=skin;float hair=up(452.-p.x+(vn(p*.12)-.5)*10.)*up(p.y-1236.+(vn(p*.15)-.5)*12.);c=mix(c,c*vec3(1.10,.80,.74),smoothstep(34.,8.,length((p-vec3(566.,1256.,sign(p.z)*36.))*vec3(.6,1.,1.)))*.55+smoothstep(20.,6.,length(p-vec3(606.,1254.,0.)))*.35);
  c*=1.-.20*(1.-vSkin)*smoothstep(1228.,1206.,p.y+(p.x-560.)*.12)*smoothstep(470.,500.,p.x);                     // shaved chin
  float lp=length((vec2(p.y,p.z)-vec2(1224.5,0.))*vec2(1.,.50));c=mix(c,c*vec3(.86,.58,.56),(1.-smoothstep(6.5,9.5,lp))*up(p.x-572.));c=mix(c,vec3(.09,.03,.025),ln(1.,p.y-1224.6)*up(p.x-575.)*up(18.5-z)*.85);
  c=mix(c,vec3(.035,.022,.016),ln(4.,p.y-1303.-(z-28.)*-.10)*up(z-11.)*up(47.-z)*up(p.x-545.)*(.6+.4*vn(p*.6)));c=mix(c,vec3(.028,.020,.016),hair);
  float st=(1290.-p.y);c=mix(c,vec3(.012),up(z-44.)*up(st)*max(ln(3.6,p.x-478.-st*.20),ln(3.6,p.x-430.-st*.86)*up(74.-st)));ro=mix(.52,.8,hair);}
 else if(k<3.5){float d=shell(p);if(p.x>360.||p.y>1290.){c=A;c=mix(c,B,ln(4.5,z-20.-(p.x-450.)*.03)*up(p.x-400.));c=mix(c,vec3(.02),max(up(-7.5-d),ln(1.4,p.y-1312.-(p.x-452.)*.10+30.*smoothstep(40.,95.,z)*smoothstep(410.,455.,p.x)*smoothstep(560.,505.,p.x))*up(d+4.)));ro=mix(.26,.9,up(-7.5-d));}else{c=vec3(.02);ro=.6;}}
 else if(k<4.5){c=mix(vec3(.02,.025,.04),B*.6+vec3(.02,.03,.05),smoothstep(1262.,1302.,p.y)*.5);me=.55;ro=.07;c=mix(c,vec3(.02),max(up(p.y-1297.5-(p.x-540.)*.10),up(500.-p.x)));if(p.x<500.){me=0.;ro=.45;}}
 else if(k<6.5){c=mix(skin*(1.+.10*(vn(p*.02)-.5)),bib,up(337.-p.y));c=mix(c,B,ln(3.,p.y-300.));c=mix(c,skin*.86,smoothstep(26.,10.,length((p-vec3(64.,474.,0.))*vec3(.4,1.,.9)))*.35*up(p.y-340.));vec3 s=vec3(.76,.76,.74);s=mix(s,B,ln(6.,p.y-828.));c=mix(c,s,up(p.y-803.));ro=p.y<337.?.66:p.y>803.?.88:.50;}
 else if(k<7.5){if(p.y>-10.){c=vec3(.76,.76,.74);ro=.88;}else if(p.y>-88.){c=mix(vec3(.80,.80,.79),A*.9+.05,.0);float d1=length(vec2(p.x-44.,p.z)),d2=length(vec2(p.x-98.,p.z));c=mix(c,vec3(.03),max(up(13.5-d1)*up(p.y+30.),up(13.5-d2)*up(p.y+48.)));c=mix(c,B,ln(4.,p.x+6.+p.y*.25));vec2 g=fract(p.xz/11.)-.5;c=mix(c,vec3(.12),up(.20-length(g))*up(p.x-120.)*up(28.-z)*.8);}}
 else if(k<9.5){c=mix(skin*(1.+.10*(vn(p*.02)-.5)),A,up(216.-p.y));c=mix(c,B,ln(7.,p.y-203.));ro=mix(.50,.74,up(212.-p.y));c=mix(c,vec3(.022),up(p.y-592.));if(p.y>592.)ro=.7;}
 else if(k<10.5){float sk=max(max(up(627.-p.y)*up(z-197.),up(603.-p.y)),max(up(159.-z)*up(p.x-572.),up(p.x-625.)));c=mix(vec3(.022),skin*vec3(1.04,.94,.92),sk);c=mix(c,B,up(p.y-650.)*ln(5.,p.x-540.));ro=mix(.72,.5,sk);}
 // frame of a simple bike: a band in the second colour, or that rider's own TYPE 2 or 3, which travels as 2 or 4 added to the red of the second colour
 else{float ty=floor(B.r*.5+.01);B.r-=ty*2.;if(ty>.5)c=mix(A,B,zone(p,ty+1.,k>11.5,false));else{float s=p.x*.6595+p.y*.7517;if(k>11.5)s=700.-p.y*1.15;c=mix(A,B,up(s-250.)*up(412.-s));c=mix(c,vec3(.02),ln(5.,s-250.)+ln(5.,s-412.));}me=.1;ro=.34;}}
#ifdef FOLD
// height of folds, seams and ribs in mm
float fr(vec3 q){float a=1.-abs(2.*vn(q)-1.);return a*a*a;}
float hgt(vec3 p){float k=floor(vCode+.5),z=abs(p.z),h=0.;
 if(k<1.5){float t=(p.x+225.)*.86+(p.y-880.)*.5,u=p.y-(960.+(p.x+120.)*.5),g=p.x*.87+(p.y-1150.)*.5;if(g>345.)return 0.;if(t<24.)return u>0.?-1.1*smoothstep(3.,0.,z)-.8*smoothstep(3.,0.,abs(z-62.-t*.10)):0.;float side=smoothstep(120.,10.,u),low=smoothstep(190.,40.,t);h+=(2.0*fr(vec3((t+u*.35)*.030,u*.008,p.z*.008))+.7*fr(vec3(t*.050+7.,u*.012,p.z*.011)))*(.16+.84*max(side,low*.8));
  h+=3.6*fr(vec3((t-u*.9)*.024,z*.010,3.))*smoothstep(110.,20.,abs(t-430.))*smoothstep(90.,140.,z);                       // round the armpit
  float back=smoothstep(30.,50.,u);h-=1.1*back*smoothstep(4.,0.,abs(z-128.+p.x*.05+t*.03));h+=1.6*back*smoothstep(3.,0.,abs(t-112.))*step(z,112.);h-=1.*back*smoothstep(3.,0.,abs(z-37.))*step(t,112.);h+=.9*smoothstep(3.,0.,abs(t-40.));h+=(1.-smoothstep(-60.,-30.,u))*smoothstep(3.,0.,z)*1.4;}
 else if(k>4.5&&k<6.5){if(p.y<332.){h+=1.9*fr(vec3(p.y*.030+p.x*.006,atan(p.z,p.x)*1.3,1.))*smoothstep(190.,20.,p.y);h-=1.*smoothstep(3.,0.,abs(z-52.-p.y*.02));h+=.8*smoothstep(290.,296.,p.y);}else if(p.y>808.){float a=atan(p.z,p.x+3.);h+=.55*sin(a*46.)*smoothstep(832.,840.,p.y)+1.6*fr(vec3(p.y*.05,a*1.2,5.))*smoothstep(890.,950.,p.y);}}
 else if(k>7.5&&k<9.5){if(p.y<212.){h+=2.1*fr(vec3(p.y*.020+p.x*.010,atan(p.z,p.x)*.8,9.))*smoothstep(205.,110.,p.y);h+=.9*smoothstep(192.,190.,p.y);}}
 else if(k>9.5&&k<10.5){if(p.y>628.&&p.z*sign(p.z)>160.)h+=.9*fr(p*vec3(.10,.05,.05));}
 else if(k>6.5&&k<7.5){if(p.y>-88.&&p.y<-10.)h-=.9*smoothstep(1.6,0.,abs(p.y+66.+p.x*.03));}
 return h;}
vec3 relief(vec3 N){vec3 dx=dFdx(vP),dy=dFdy(vP);float w=max(length(dx),length(dy)),m=clamp(1.7-w*.30,0.,1.);if(m<=0.)return N;float h=hgt(vP),a=hgt(vP+dx)-h,b=hgt(vP+dy)-h;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);return normalize(abs(d)*N-sign(d)*(a*r1+b*r2)*.001*m*(gl_FrontFacing?1.:-1.));}
#endif`;
// legs and arms are one piece each: everything below the joint turns about it, with a soft stretch around the joint
const BEND='{float kj=floor(aTint.x*25.5+.5);if(kj==5.||kj==8.){float J=kj==5.?475.:325.,S=kj==5.?78.:50.;float w=iK*smoothstep(J-S,J+S,position.y),cw=cos(w),sw=sin(w);';
const BENDP=BEND+'vec2 q=vec2(position.x,position.y-J);transformed.xy=vec2(q.x*cw-q.y*sw,q.x*sw+q.y*cw+J);}}',BENDN=BEND+'objectNormal.xy=vec2(objectNormal.x*cw-objectNormal.y*sw,objectNormal.x*sw+objectNormal.y*cw);}}';
function bendDepth(){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.customProgramCacheKey=()=>'bendd';m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float iK;attribute vec2 aTint;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+BENDP)};return m}
// Close-up surface detail for the choosing screen: small relief pictures from the showroom's detailed version (fibre, weave, tape, rubber, leather, brushed metal, satin), laid on from the three main directions, plus the shading worked out in advance.
export const SURF={value:null};
const AO=`{float nv=saturate(dot(geometryNormal,geometryViewDir));float so=clamp(pow(nv+gAo,exp2(-16.*material.roughness-1.))-1.+gAo,0.,1.);reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=so;float dk=mix(1.,gAo,.45);reflectedLight.directDiffuse*=dk;reflectedLight.directSpecular*=dk;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=so;clearcoatSpecularDirect*=dk;
#endif
}`;
const HD=`
uniform highp sampler2DArray tM;uniform mat3 normalMatrix;varying vec3 vN;float gCc=0.,gCr=.2;vec3 gD=vec3(0.);
vec3 tap(vec2 uv,float l){return texture(tM,vec3(uv,l)).rgb;}
void surface(inout vec3 c,inout float me,inout float ro){float k=floor(vCode+.5);if(k<12.5)return;float lu=dot(c,vec3(.3,.6,.1));vec3 p=vP,n=normalize(vN);float L=6.,tile=40.,nk=.75,tk=.6,rk=.3;
 vec2 ax=p.x>90.?vec2(${(-Math.sqrt(405**2-69.5**2)+980).toFixed(2)},69.5):vec2(${(-Math.sqrt(405**2-69.5**2)).toFixed(2)},69.5),q=p.xy-ax;float r=length(q);
 if(k<13.5){float a=atan(q.y,q.x)*330.,z=p.z,aw=max(fwidth(z),.05);float g=abs(fract((a+abs(z)*1.1)/(6.2832*330./190.))-.5)*2.,band=smoothstep(3.,4.,abs(z))*smoothstep(11.5,10.5,abs(z))*step(330.,r);float w=clamp(1.4-aw*1.2,0.,1.);
  c=mix(vec3(.030,.030,.031),vec3(.021,.021,.022),smoothstep(334.,326.,r));c*=1.-.62*band*smoothstep(.80,.90,g)*w;ro=mix(.62,.80,smoothstep(326.,334.,r));c*=1.+.35*w*(fract(sin(dot(floor(vec2(a*2.,z*2.+r)),vec2(12.9,78.2)))*43758.5)-.5);return;}
 if(k<16.5){c=vec3(.0215,.0220,.0232);me=0.;}else if(k<17.5||k>20.5)c=vec3(lu);else if(k>19.5)c=vec3(lu)*vec3(1.02,1.,.985)*1.25+.02;
 if(k<14.5){L=0.;tile=102.;nk=.35;tk=.30;ro=.40;gCc=.55;gCr=.24;}else if(k<15.5){L=0.;tile=60.;nk=.3;tk=.34;ro=.34;gCc=1.;gCr=.08;}else if(k<16.5){L=1.;tile=52.;nk=.6;tk=.75;ro=.36;gCc=.9;gCr=.10;}else if(k<17.5){L=2.;tile=64.;nk=1.2;tk=.8;rk=-.35;}else if(k<18.5){L=3.;tile=26.;nk=1.1;tk=.6;rk=-.3;}else if(k<19.5){L=4.;tile=60.;nk=1.5;tk=.9;}else if(k<20.5){L=5.;tile=100.;nk=.14;tk=.22;rk=.12;}
 vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 X=tap(p.zy/tile,L),Y=tap(p.xz/tile,L),Z;bool ring=k<14.5?r>250.:k>19.5&&k<20.5&&(r<98.||length(p.xy)<118.);
 if(ring){if(k>19.5&&length(p.xy)<118.)q=p.xy;float R=max(length(q),2.);vec2 e=q/R,t=vec2(-e.y,e.x),dx=dFdx(q),dy=dFdy(q);Z=textureGrad(tM,vec3(atan(q.y,q.x)*R/tile,R/tile,L),vec2(dot(dx,t),dot(dx,e))/tile,vec2(dot(dy,t),dot(dy,e))/tile).rgb;vec2 v=Z.xy*2.-1.;gD+=w.z*vec3(t*v.x+e*v.y,0.);}
 else{Z=tap(p.xy/tile,L);gD+=w.z*vec3(Z.xy*2.-1.,0.);}
 vec2 a=X.xy*2.-1.,b=Y.xy*2.-1.;gD+=w.x*vec3(0.,a.y,a.x)+w.y*vec3(b.x,0.,b.y);gD*=nk;float t=(X.z*w.x+Y.z*w.y+Z.z*w.z)*2.-1.;c*=max(0.,1.+t*tk*1.4);ro=clamp(ro+t*rk*.6,.08,1.);if(k>20.5)c=max(c,vec3(.012));}`;
// Riders and bikes write 0 into the alpha of the picture: the motion blur leaves them sharp
const SHADE=[.10,.75,.25,.95,.45];   // skin shade of each rival, which also tells the shader whom it is drawing
const FADE={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
function partMaterial(near,hd,fold){const m=hd?new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.2}):new THREE.MeshStandardMaterial();m.customProgramCacheKey=()=>'part6'+(near?'n':'')+(hd?'h':'')+(fold?'f':'');if(fold)m.defines={...m.defines,FOLD:1};if(near)Object.assign(m,FADE,{transparent:true});m.onBeforeCompile=s=>{s.uniforms.uSeen={value:near||[1,1,1,1,1]};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aCol,iB;attribute vec4 iA;attribute float iK;attribute vec2 aMr,aTint;varying vec3 vCol,vP,vIA,vIB;varying vec2 vMr;varying float vSkin,vCode,vAo,vSeen;uniform float uSeen[5];').replace('#include <begin_vertex>','#include <begin_vertex>\nvCol=aCol*aCol;vMr=aMr;vP=position;vIA=iA.rgb;vIB=iB;vSkin=iA.a;vCode=aTint.x*25.5;vAo=aTint.y;vSeen=1.;'+(near?SHADE.map((v,i)=>`if(abs(iA.a-${v.toFixed(2)})<.02)vSeen=uSeen[${i}];`).join(''):'')+BENDP).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+BENDN);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol;varying vec2 vMr;varying float vAo,vSeen;float gAo=1.;'+CLOTH).replace('#include <map_fragment>','if(vSeen<.05)discard;gAo=vAo;vec3 pc=vCol;float pMe=vMr.x,pRo=vMr.y;if(vCode>.5&&vCode<12.6)cloth(pc,pMe,pRo);diffuseColor.rgb=pc;').replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\n#ifdef FOLD\nif(vCode>.5&&vCode<10.6)normal=relief(normal);\n#endif').replace('#include <dithering_fragment>','gl_FragColor.a='+(near?'vSeen':'0.')+';').replace('#include <roughnessmap_fragment>','float roughnessFactor=pRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=pMe;').replace('#include <aomap_fragment>',AO);
 if(hd){s.uniforms.tM=SURF;s.vertexShader=s.vertexShader.replace('varying vec3 vCol,','varying vec3 vN;varying vec3 vCol,').replace('vCol=aCol*aCol;','vCol=aCol*aCol;vN=normal;');
  s.fragmentShader=s.fragmentShader.replace('void main() {',HD+'\nvoid main() {').replace('diffuseColor.rgb=pc;','surface(pc,pMe,pRo);diffuseColor.rgb=pc;').replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\nnormal=normalize(normal+normalMatrix*gD*.001);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=gCc*mix(.4,1.,gAo);material.clearcoatRoughness=gCr;')}};return m}
// the strip of grey tiles becomes a stack of small textures: relief x, relief y, tint
export async function surfaces(j,renderer){const im=await createImageBitmap(new Blob([bytes(j.img)],{type:'image/webp'}),{colorSpaceConversion:'none'}),S=im.width/3,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const out=new Uint8Array(S*S*4*j.n);for(let l=0;l<j.n;l++){const d=x.getImageData(0,l*S,S*3,S).data;for(let i=0;i<S;i++)for(let k=0;k<S;k++){const o=(l*S*S+i*S+k)*4;for(let q=0;q<3;q++)out[o+q]=d[(i*S*3+k+q*S)*4];out[o+3]=255}}
 const t=new THREE.DataArrayTexture(out,S,S,j.n);Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy()),needsUpdate:true});SURF.value=t}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4();
const AX=V(-Math.cos(73*Math.PI/180),Math.sin(73*Math.PI/180),0),HEAD=V(388,546,0);
const TEAMS=[['#a3473a','#e3ddcf','#8a3a30'],['#33506e','#dcdcd6','#2b4560'],['#c49a45','#26272a','#b08838'],['#4f6b52','#e4e0d2','#445e48'],['#6b5168','#d9c3a0','#5a4358']];
const lin=c=>new THREE.Color(c);
const LEG=[475,490],ARM=[325,300];

// One bike of either grade, with the showroom's paint and word marks. Used by the player in the race and on the choosing screen.
const SILVERY=[['#a4a8ae',0],['#c3c6ca',.45],['#8f9399',1]];
const BLANK=new THREE.DataTexture(new Uint8Array(4),1,1);BLANK.needsUpdate=true;
export class Bike{
 constructor(scene,parts,logoParts,svg,hd=false){this.svg=svg;this.scheme={value:0};this.foil={value:1};this.mark={value:new THREE.Vector4()};this.at={value:0};this.markA={value:new THREE.Color()};this.markB={value:new THREE.Color()};this.hd=hd;this.mat=partMaterial(0,hd);this.all=[];this.logos=[];const U=this.own={uScheme:this.scheme,uA:{value:[0,1,2,3,4,5].map(()=>new THREE.Color())},uKind:{value:new THREE.Vector3()},uOwn:{value:new THREE.Vector3()},uPat:{value:BLANK}};
  const add=(g,m,on,grade,k)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.frustumCulled=false;o.userData={on,grade,k};scene.add(o);this.all.push(o);return o},paint=fork=>patch(new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.08}),fork,U,!hd),pf=paint(false);
  const pk=paint(true);this.coats=[pf,pk];const not=o=>o.userData.not='tcr';not(add(geom(parts.coat),pf,'body'));not(add(geom(parts.coatf),pk,'steer'));add(geom(parts.steer),this.mat,'steer');for(const g of['sl','pro','tcr'])if(parts[g])for(const k in parts[g]){const c=k==='coat'||k==='coat2';add(geom(parts[g][k]),c?pf:k==='coatf'?pk:this.mat,c?'body':k==='coatf'||k==='steer2'?'steer':k,g)}
  const marks=Object.keys(logoParts).map(n=>[n,geom(logoParts[n])]);for(const k in LAID){const l=LAID[k],src=(l.of?parts[l.of]:parts)[l.on==='steer'?'coatf':'coat'];if(src)for(const s of[0,1])marks.push([k+'_'+s,wrap(geom(src),l,s?-1:1)])}
  for(const[n,g]of marks){const m=add(g,new THREE.MeshStandardMaterial({...FADE,roughness:.42,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),/^(fork|.fork)/.test(n)?'steer':'body');m.name=n;m.castShadow=false;m.renderOrder=2;if(n[0]==='t')m.userData.grade='tcr';else m.userData.not='tcr';if(/^t?(giant|symbol|big)/.test(n))this.foilOn(m.material);this.logos.push(m)}this.shown=true;this.grade='sl'}
 foilOn(m){m.onBeforeCompile=s=>{s.uniforms.uFoil=this.foil;s.uniforms.uMark=this.mark;s.uniforms.uAt=this.at;s.uniforms.uMarkA=this.markA;s.uniforms.uMarkB=this.markB;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vSide;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSide=abs(normalize((modelViewMatrix*vec4(0.,0.,1.,0.)).xyz).z);');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vSide;uniform float uFoil;uniform vec4 uMark;uniform float uAt;uniform vec3 uMarkA,uMarkB;
vec3 band(float t){t=fract(t)*7.;vec3 c[8];c[0]=vec3(.115,.115,.20);c[1]=vec3(.10,.17,.34);c[2]=vec3(.27,.46,.58);c[3]=vec3(.50,.60,.56);c[4]=vec3(.46,.33,.11);c[5]=vec3(.24,.10,.06);c[6]=vec3(.125,.10,.17);c[7]=c[0];int i=int(floor(t));float f=smoothstep(0.,1.,fract(t));for(int k=0;k<7;k++)if(k==i)return mix(c[k],c[k+1],f);return c[0];}
vec3 holo(float t){t=fract(t)*7.;vec3 c[8];c[0]=vec3(.20,.17,.62);c[1]=vec3(.10,.46,.72);c[2]=vec3(.42,.78,.66);c[3]=vec3(.88,.70,.16);c[4]=vec3(.78,.20,.08);c[5]=vec3(.20,.07,.20);c[6]=vec3(.10,.28,.42);c[7]=c[0];int i=int(floor(t));float f=smoothstep(0.,1.,fract(t));for(int k=0;k<7;k++)if(k==i)return mix(c[k],c[k+1],f);return c[0];}
float mh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*37.);}
float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}`).replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
if(uFoil>2.5){vec3 V=normalize(vViewPosition);vec2 q=vMapUv,m=vec2(q.x*9.,q.y);float nv=dot(normal,V),up=(viewMatrix*vec4(0.,1.,0.,0.)).y,fw=fwidth(q.y);vec3 c=uMarkA;roughnessFactor=.30;metalnessFactor=.2;
 if(uFoil<3.5){   // a mirror: a dark strip of the surroundings lies across it and wanders off as the bike turns
  float y=q.y-.5+(1.-nv)*1.1*sign(normal.y+.001)+V.x*.9,w=uMark.x*.5;c=mix(uMarkA*(.94+.10*q.y)*mix(uMark.y,1.,smoothstep(.89,.97,vSide)),uMarkB*(1.+.9*smoothstep(-w,w,-y)),smoothstep(w+.012+fw,w-.012-fw,abs(y))*smoothstep(.89,.97,vSide));roughnessFactor=.22;}
 else if(uFoil<4.5){   // rainbow foil: the colours lie across the tube, broken by fine streaks along it
  float st=mix(.5,mn(vec2(q.x*2.2+3.,q.y*46.))*.6+mn(vec2(q.x*5.,q.y*110.))*.4,clamp(1.-fw*30.,0.,1.));float t=1.42+uAt-(q.y-.5)*uMark.x+q.x*uMark.y+V.x*.8-nv+(st-.5)*uMark.z*.45;
  float e=exp(-pow((q.y-.56+V.x*.25)/.27,2.));vec3 r=holo(t);c=mix(uMarkA*(.80+.45*st*uMark.z+.12),r*uMarkB*1.2+.02,e*uMark.w)*(1.+(st-.5)*uMark.z*.7);roughnessFactor=.26;}
 else if(uFoil<5.5){float k=mn(m*vec2(9.,11.)+mn(m*13.)*1.6),l=mn(m*vec2(26.,30.)+k*3.),f=clamp(1.-fw*14.,0.,1.);float cr=mix(.35,smoothstep(.13,.0,abs(k-.5))*.55+smoothstep(.12,.0,abs(l-.5))*.55,f);c=mix(uMarkA*(.75+.5*q.y),uMarkB,cr*(.35+.5*mn(m*3.+7.)))*(1.+.25*nv);metalnessFactor=.35;}
 else{float x=q.x*74.+q.y*4.6,g=fract(x),w=fwidth(x);float ln=mix(.22,smoothstep(.08+w,.08,abs(g-.5)),clamp(1.3-w*2.6,0.,1.));c=mix(uMarkA*(.86+.34*sin(q.y*5.+nv*4.+V.x*6.)*.6+.12),uMarkB,ln*.30);metalnessFactor=.55;roughnessFactor=.34;}
 diffuseColor.rgb=c;}else if(uFoil>.5){vec3 V=normalize(vViewPosition);float ft=1.80-vMapUv.y*1.05-vMapUv.x*.12+dot(normal,V)*1.2+V.x*.7;if(uFoil>1.5){float q=sin(vMapUv.y*6.+vMapUv.x*9.+dot(normal,V)*5.+V.x*4.);diffuseColor.rgb=mix(mix(vec3(.050,.030,.23),vec3(.035,.085,.34),smoothstep(-.5,.6,q)),vec3(.24,.075,.29),smoothstep(.55,1.,-q));}else diffuseColor.rgb=band(ft);roughnessFactor=.32;metalnessFactor=.2;}`)}}
 // colours: same word mark treatment as the showroom, the shape of the official files is never touched. code = a factory colour or an own design, see finish.js
 async paint(code){this.prod=code;const f=read(code)??read('day'),prod=f.prod,O=prod&&FACTORY[prod],own=!prod||!!O,U=this.own;   // own = drawn from paints: a chart design, or a production colour from the list in paint.js
  this.grade=f.bike;this.scheme.value=own?5:['day','miami','silver','black','prism'].indexOf(prod);const mk=O&&MARKS[prod];this.foil.value=prod==='day'?1:prod==='prism'?2:mk?.foil||0;if(mk){this.mark.value.set(...mk.p);this.at.value=mk.at||0;this.markA.value.set(mk.a);this.markB.value.set(mk.b)}
  if(own){const l=O?[...O.paints,...O.paints].slice(0,3):[...inks(f).slice(0,2),inks(f)[0]];l.forEach((p,i)=>{U.uA.value[i*2].set(p.c);U.uA.value[i*2+1].set(p.c2)});U.uKind.value.set(...l.map(p=>p.kind));U.uOwn.value.set(f.type,f.matte?1:0,f.bike==='tcr'?1:0)}
  if(DRAWN.has(prod)){const{pattern}=await import('./patterns.js?v=12292200');if(this.prod!==code)return;U.uPat.value=pattern(prod,!this.hd)}
  const look=O?prod:'';for(const m of this.coats){if((m.userData.look||'')!==look){m.userData.look=look;m.needsUpdate=true}m.clearcoat=f.matte?1e-4:1}   // never quite 0, which would build the shader anew
  this.img??={};for(const k of['giant','symbol','propel'])if(!this.img[k]){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(this.svg[k]);await im.decode();this.img[k]=im}
  if(this.prod!==code)return;const ink=own?inks(f)[2]:null;for(const m of this.logos){const[slot,n]=m.name.split('_'),im=this.img[/fork|big|giant/.test(slot)?'giant':/symbol/.test(slot)?'symbol':'propel'],silver=prod==='silver'||prod==='black';m.userData.off=slot==='fork'&&f.type!==2||slot==='forklow'&&prod!=='miami'||slot==='pfork'&&prod!=='nitro'||slot==='tfork'&&prod!=='tcrmiami'&&prod!=='purple'||slot==='tbig'&&!O||slot==='tgiant'&&!!O||slot==='ptop'&&!O?.words||slot==='propel'&&(O?!O.words||n==='2':+n<2&&!own&&prod!=='day');if(m.userData.off)continue;
   // TYPE 2 changes colour part way up the down tube, so the name is smaller there and sits below the border; the TCR's shorter one already does
   const[aw,ah]=m.geometry.userData.size,W=aw>150?2048:512,H=Math.round(W*ah/aw),cv=document.createElement('canvas'),x=cv.getContext('2d');cv.width=W;cv.height=H;const w0=slot==='giant'&&f.type===2&&!O?W*.76:W,x0=n==='1'?W-w0:0,iw=im.naturalWidth||1000,ih=im.naturalHeight||300,s=Math.min(w0*.96/iw,H*.9/ih);x.drawImage(im,x0+(w0-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);x.globalCompositeOperation='source-in';
   if(ink){const top=slot==='ptop'&&mk?.top;let c=top||ink.c;if(!top&&ink.kind>1&&ink.kind<4){c=x.createLinearGradient(0,0,W,H);for(let i=0;i<9;i++)c.addColorStop(i/8,i%2?ink.c2:ink.c)}x.fillStyle=c;x.fillRect(0,0,W,H)}
   else if(prod==='miami'){x.fillStyle='#e9e9ea';x.fillRect(0,0,W,H)}else if(silver){const f=x.createLinearGradient(0,0,0,H);SILVERY.forEach(([c,t])=>f.addColorStop(t,c));x.fillStyle=f;x.fillRect(0,0,W,H)}else if(slot==='propel'){x.fillStyle=+n<2?'#6b5f57':'#7f776f';x.fillRect(0,0,W,H)}
   const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;m.material.map?.dispose();m.material.map=t;m.material.metalness=slot==='ptop'?0:ink?[0,.4,.1,.5,1][ink.kind]:silver?.45:0;m.material.roughness=ink?.kind===4?(f.matte?.36:.14):f.matte?.62:.42;m.material.needsUpdate=true}this.vis()}
 vis(on=this.shown){this.shown=on;for(const m of this.all){const u=m.userData;m.visible=on&&!u.off&&u.not!==this.grade&&(!u.grade||u.grade===this.grade)}}
 place(P){for(const m of this.all){m.matrix.copy(P[m.userData.on]);m.matrixWorldNeedsUpdate=true}}
}
// matrices for a bike that stands still; turn = handlebar angle, crank = pedal angle
export function standing(P,turn=0,crank=0,spin=0){const root=M().makeScale(.001,.001,.001).multiply(M().makeTranslation(-MID,-FLOOR,0)),about=(x,y,r)=>M().makeTranslation(x,y,0).multiply(r).multiply(M().makeTranslation(-x,-y,0));P.body=root;P.steer=root.clone().multiply(about(HEAD.x,HEAD.y,M().makeRotationAxis(AX,-turn)));P.wf=P.steer.clone().multiply(about(FX,AY,M().makeRotationZ(-spin)));P.wr=root.clone().multiply(about(RX,AY,M().makeRotationZ(-spin)));P.crank=root.clone().multiply(M().makeRotationZ(-crank));return P}
export class Peloton{
 constructor(scene,data,count,logos){this.n=count;this.scene=scene;this.sets=[];this.mat=partMaterial(0,false,true);this.seen=[1,1,1,1,1];this.matFar=partMaterial(this.seen,false,true);this.depth=bendDepth();   // rivals melt away when they come between the camera and the player
  const B=data.bike,R=data.rider,N=count-1;
  const set=(geos,ids,mat)=>{const s={ids,mesh:{}};for(const[k,g,per,as]of geos){const c=ids.length*(per||1);g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(c*4),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(c*3),3));if(k==='leg'||k==='arm')g.setAttribute('iK',new THREE.InstancedBufferAttribute(new Float32Array(c),1));const m=new THREE.InstancedMesh(g,mat,c);if(g.attributes.iK)m.customDepthMaterial=this.depth;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData={per:per||1,as:as||k};scene.add(m);s.mesh[k]=m}this.sets.push(s);return s};
  const human=r=>[['torso',geom(r.torso)],['head',geom(r.head)],['leg',geom(r.leg),2],['shoe',geom(r.shoe),2],['arm',geom(r.arm),2],['handR',half(geom(r.hands),1)],['handL',half(geom(r.hands),-1)]];
  this.bike=new Bike(scene,B.hi,B.logo,logos);this.me=set(human(R.hi),[0],this.mat);
  // rivals: one team colour with a band across the frame, painted by the same shader as the cloth
  const coat=(o,code)=>{const g=geom(o),n=o.n,t=new Uint8Array(n*2),was=g.attributes.aTint;for(let i=0;i<n;i++){t[i*2]=code;t[i*2+1]=was?was.array[i*2+1]:215}   // the second number is how open to the sky a point is; at 0 the frames were nearly black in the shade
   g.setAttribute('aCol',new THREE.BufferAttribute(new Uint8Array(n*3).fill(228),3,true));g.setAttribute('aMr',new THREE.BufferAttribute(new Uint8Array(n*2).fill(80),2,true));g.setAttribute('aTint',new THREE.BufferAttribute(t,2,true));return g};
  if(N>0){const b={...B.lo,...B.lo.sl};this.others=set([['body',geom(b.body)],['steer',geom(b.steer)],['wf',geom(b.wf)],['wr',geom(b.wr)],['crank',geom(b.crank)],['coat',coat(b.coat,110),1,'body'],['coat2',coat(b.coat2,110),1,'body'],['coatf',coat(b.coatf,120),1,'steer'],...human(R.lo)],Array.from({length:N},(_,i)=>i+1),this.matFar);
   for(let i=0;i<N;i++)this.dress(i)}
  // a see-through rider for the time trial: only the outline glows
  this.ghost=partMaterial(0,false,true);{const f=this.ghost.onBeforeCompile;this.ghost.customProgramCacheKey=()=>'ghost2';Object.assign(this.ghost,{transparent:true,depthWrite:false});this.ghost.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float gr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.5);gl_FragColor=vec4(vec3(.30,.55,.68)*(.7+1.3*gr),(.24+.5*gr)*smoothstep(1.2,3.2,length(vViewPosition)));')}}
  this.show(count-1);this.poses=Array.from({length:count},()=>({stand:0,cheer:0,parts:{},bend:{}}))}
 // clothes and frame of one group of riders: tops = main and second colour, frame = the same for the bike with the type added
 tint(set,i,tops,frame,shade){const c=new THREE.Color();for(const k in set.mesh){const m=set.mesh[k],{iA,iB}=m.geometry.attributes,per=m.userData.per,coat=k.startsWith('coat'),[a,b]=coat?frame:tops;for(let q=i*per;q<(i+1)*per;q++){c.set(a);iA.setXYZW(q,c.r,c.g,c.b,shade);c.set(b);iB.setXYZ(q,c.r+(coat?(frame[2]||0)*2:0),c.g,c.b)}iA.needsUpdate=iB.needsUpdate=true}}
 // the i-th other rider (0 to 4): with a code, that rider's own bike colours and matching clothes; without one, the colours of the game's own teams
 dress(i,code){if(!this.others||!(i>=0&&i<this.n-1))return;const f=code&&colours(code),t=TEAMS[i%TEAMS.length];this.tint(this.others,i,f?f.tops:t,f?[f.main,f.second,f.type>1?f.type-1:0]:[t[2],t[1]],SHADE[i])}
 async paint(code){this.tint(this.me,0,colours(code).tops,[],.12);await this.bike.paint(code)}
 // riders: list of {x,y,z,h,lean,steer,crank,wheel,v,sprint,pedal,grade}; slot 0 is always the player
 update(riders,dt,time){
  riders.forEach((r,i)=>this.pose(this.poses[i],r,dt,time+i*1.7));
  for(const s of this.sets){s.ids.forEach((id,j)=>{if(id>=riders.length)return;const p=this.poses[id];for(const k in s.mesh){const m=s.mesh[k],per=m.userData.per;if(per===1)m.setMatrixAt(j,p.parts[m.userData.as]);else{m.setMatrixAt(j*2,p.parts[k+'R']);m.setMatrixAt(j*2+1,p.parts[k+'L']);const q=m.geometry.attributes.iK;if(q){q.array[j*2]=p.bend[k+'R'];q.array[j*2+1]=p.bend[k+'L'];q.needsUpdate=true}}}});for(const k in s.mesh)s.mesh[k].instanceMatrix.needsUpdate=true}
  this.bike.place(this.poses[0].parts)}
 // how many riders besides the player, and whether the only one is the ghost
 show(n,ghost=false){if(!this.others)return;for(const k in this.others.mesh){const m=this.others.mesh[k];m.count=n*m.userData.per;m.visible=n>0;m.material=ghost?this.ghost:this.matFar;m.castShadow=m.receiveShadow=!ghost;m.renderOrder=ghost?3:0}}
 // a rival who comes between the camera and the player turns see-through as a whole
 fade(cam,list,dt,lim){for(let i=0;i<5;i++){const r=list[i+1];if(!r)continue;const d=Math.hypot(cam.position.x-r.x,cam.position.y-r.y-1,cam.position.z-r.z),to=d<lim*(this.seen[i]<.5?1.12:1)?0:1;this.seen[i]+=(to-this.seen[i])*(1-Math.exp(-dt*11))}}
 firstPerson(on){if(this.fp===on)return;this.fp=on;for(const k of['torso','head','leg','shoe'])this.me.mesh[k].visible=!on}
 pose(p,r,dt,time){const P=p.parts,ease=(k,to,rate)=>p[k]+=(to-p[k])*(1-Math.exp(-dt*rate)),TAU=Math.PI*2;
  ease('stand',r.sprint>.5&&r.v>3&&!r.cheer?1:0,5);ease('cheer',r.cheer?1:0,3.2);const c=r.crank,right=V(170*Math.cos(c),-170*Math.sin(c),0),sway=p.stand*.115*Math.sin(c);p.sway=sway;
  // rider space: on the road, turned to the heading, leaning into the bend; the bike also rocks under a standing rider
  const root=R0.makeBasis(tmpX.set(Math.cos(r.h),0,Math.sin(r.h)),tmpY.set(0,1,0),tmpZ.set(-Math.sin(r.h),0,Math.cos(r.h)));root.setPosition(r.x,r.y,r.z);root.multiply(A.makeRotationZ(Math.atan(r.grade||0))).multiply(A.makeRotationX(r.lean)).multiply(A.makeScale(.001,.001,.001)).multiply(A.makeTranslation(-MID,-FLOOR,0));
  const rock=B0.makeTranslation(0,FLOOR,0).multiply(A.makeRotationX(sway)).multiply(A.makeTranslation(0,-FLOOR,0));
  const body=(P.body??=M()).multiplyMatrices(root,rock);const turn=-(r.barAngle??0);const st=S0.makeTranslation(HEAD.x,HEAD.y,0).multiply(A.makeRotationAxis(AX,turn)).multiply(A.makeTranslation(-HEAD.x,-HEAD.y,0));
  (P.steer??=M()).multiplyMatrices(body,st);const spin=-(r.wheel%TAU);(P.wf??=M()).copy(P.steer).multiply(A.makeTranslation(FX,AY,0)).multiply(A.makeRotationZ(spin)).multiply(A.makeTranslation(-FX,-AY,0));
  (P.wr??=M()).copy(body).multiply(A.makeTranslation(RX,AY,0)).multiply(A.makeRotationZ(spin)).multiply(A.makeTranslation(-RX,-AY,0));(P.crank??=M()).copy(body).multiply(A.makeRotationZ(-c));
  // body: seated and low, or up and forward when sprinting; breathes and rolls a little with the pedals
  const s=p.stand,bob=r.pedal?Math.sin(c*2)*(4+s*14):Math.sin(time*1.6)*2,tuck=(r.tuck||0),hip=V(-215,870,0),tor=T0.makeTranslation(hip.x+s*150,hip.y+s*62+bob,s*14*Math.sin(c)).multiply(A.makeRotationZ(-.04+s*.03-tuck*.10+p.cheer*.62)).multiply(A.makeRotationX(-.03*Math.sin(c)*(r.pedal?1:0))).multiply(A.makeTranslation(-hip.x,-hip.y,0));
  (P.torso??=M()).multiplyMatrices(root,tor);(P.head??=M()).copy(P.torso).multiply(A.makeTranslation(420,1205,0)).multiply(A.makeRotationY(-(r.look||0))).multiply(A.makeRotationZ(.10-s*.03+tuck*.12-p.cheer*.52)).multiply(A.makeRotationX(-r.lean*.55)).multiply(A.makeTranslation(-420,-1205,0));
  // legs and arms: two straight bones each, bent so that they reach the pedal or the hood
  for(const[side,k]of[[1,'R'],[-1,'L']]){const pe=V(right.x*side,right.y*side,128*side),phase=c+(side>0?0:Math.PI),pitch=-.16-.20*Math.sin(phase-.5);
   const an=V(-118,112,0).applyAxisAngle(ZZ,pitch).add(pe).applyMatrix4(rock),hp=V(-205,865,88*side).applyMatrix4(tor);const out=Math.max(0,(side>0?r.lean:-r.lean)-.28)*(r.pedal?0:1.9);
   p.bend['leg'+k]=limb(P['leg'+k]??=M(),root,hp,an,LEG[0],LEG[1],V(1,.35,side*(.06+out)));
   (P['shoe'+k]??=M()).copy(root).multiply(A.makeTranslation(an.x,an.y,an.z)).multiply(A.makeRotationX(sway)).multiply(A.makeRotationZ(pitch));
   const own=this.fp&&p===this.poses[0],sh=(own?V(70,905,236*side).applyMatrix4(rock):V(322,1128,176*side).applyMatrix4(tor)),wr=V(486,652,197*side).applyMatrix4(st).applyMatrix4(rock),ch=p.cheer;if(ch>.01){const up=V(250+30*Math.sin(time*9+side),1640+40*Math.sin(time*9),430*side).applyMatrix4(BODYUP);wr.lerp(up,ch)}p.bend['arm'+k]=limb(P['arm'+k]??=M(),root,sh,wr,ARM[0],ARM[1],own?V(-.2,-.5,side*.9):V(-.75*(1-ch),-.35,side*(.55+s*.5)));
   const hm=P['hand'+k]??=M();if(ch<.01)hm.copy(P.steer);else{Q0.setFromRotationMatrix(A.copy(rock).multiply(st));Q1.setFromEuler(EU.set(side*-.35,0,1.5));Q0.slerp(Q1,ch);hm.compose(wr,Q0,ONE).multiply(A.makeTranslation(-486,-652,-197*side)).premultiply(root)}}}
 dispose(){}
}
const BODYUP=M(),Q0=new THREE.Quaternion(),Q1=new THREE.Quaternion(),EU=new THREE.Euler(),ONE=V(1,1,1),A=M(),R0=M(),B0=M(),S0=M(),T0=M(),tmpX=V(),tmpY=V(),tmpZ=V(),ZZ=V(0,0,1);
// a limb of two straight bones from a to b: sets the matrix of the upper one (x points to the outside of the bend) and gives back how far the joint is bent
function limb(m,root,a,b,l1,l2,pole){const d=b.clone().sub(a),D=Math.min(d.length(),l1+l2-1),u=d.normalize(),x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=pole.addScaledVector(u,-pole.dot(u)).normalize(),y=u.clone().multiplyScalar(x).addScaledVector(n,h).normalize(),e=n.clone().addScaledVector(y,-n.dot(y)).normalize();
 m.makeBasis(e,y,V().crossVectors(e,y)).setPosition(a);m.premultiply(root);return Math.acos(Math.max(-1,Math.min(1,(D*D-l1*l1-l2*l2)/(2*l1*l2))))}
