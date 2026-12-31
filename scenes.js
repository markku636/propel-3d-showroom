// Places the bike can stand in. Loaded only when a scene other than the studio is picked.
// Far background: a picture we rendered ourselves from noise functions (source: scenes/*.cpp). Near ground, plants and railings: real 3D, so they move correctly as you turn the bike.
import * as THREE from 'three';
import {pull} from './load.js?v=12311350';
const GLSL=`float sst(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float hh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*37.);}
float nn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float ff(vec2 p){return nn(p)*.55+nn(p*2.3+7.)*.29+nn(p*5.1+3.)*.16;}`;
const hash=(i,j=0,k=0)=>{let h=(i*374761393+j*668265263+k*974634777)|0;h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519|0);return((h^h>>>13)>>>0)/4294967296};
const nz=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=hash(i,j,s),b=hash(i+1,j,s),c=hash(i,j+1,s),d=hash(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fb=(x,y,s=0)=>nz(x,y,s)*.55+nz(x*2.1+5,y*2.1,s+1)*.28+nz(x*4.3,y*4.3+9,s+2)*.17;
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const LO=-34*Math.PI/180,HI=36*Math.PI/180;

// ---- the road runs along x and bends into the hillside at both ends
const roadZ=x=>{const a=Math.max(0,Math.abs(x)-16),k=.0042,m=62;return 4.3+(a<m?k*a*a:k*m*m+2*k*m*(a-m))};
const DEF={
 mountain:{sun:[-.70,.80,.62],sunC:0xfff4e4,sunI:3.6,env:.98,haze:[.70,.79,.88],hazeK:520,shadow:5,sky:1,box:1.2,bounce:0x5b5d52,
  h(x,z){const L=z-roadZ(x);if(L<-6.1){const d=-6.1-L;return-.04*Math.min(d,1)-Math.max(0,d-.7)*.60-ss(1,14,d)*3.2*(fb(x/11,z/11,3)-.35)-ss(8,60,d)*14*(fb(x/45,z/45,8)-.4)}
   if(L>5.7){const d=L-5.7;return-.10*ss(0,.5,d)*(1-ss(.6,1.3,d))+Math.max(0,d-.9)*(d<7?.72:.72*7/d+.40*(1-7/d))*(.78+.5*fb(x/16,z/16,5))+ss(1,5,d)*.8*(fb(x/2.6,z/2.6,6)-.5)}return 0},
  ground:`float zc;{float a=max(0.,abs(p.x)-16.);zc=4.3+(a<62.?.0042*a*a:.0042*3844.+.5208*(a-62.));}float L=p.y-zc;
   vec3 as=tile(tA,p/.95,p*.31);as=mix(as,vec3(.078,.078,.080),.45)*(.86+.30*ff(p*.35));float wear=sst(.9,.2,abs(abs(L)-1.75+.0)*1.1-.1)*.16;as*=1.+wear;
   float w=fwidth(L)*.75+.004,e=min(abs(L-3.5),abs(L+3.45)),paint=sst(.055+w,.055-w,e);float dash=sst(.055+w,.055-w,abs(L))*step(fract(p.x/9.+.17),.44);
   float chip=sst(.34,.52,ff(p*9.)+.25*ff(p*1.3));as=mix(as,vec3(.60,.59,.56)*(.86+.2*ff(p*22.)),max(paint,dash)*(.35+.6*chip));
   vec3 gr=tile(tB,p/2.1,p*.23)*(.60+.75*ff(p*.17))*1.05;float steep=1.-vN.y;vec3 rock=mix(vec3(.12,.105,.085),vec3(.26,.235,.20),ff(vec2(p.x*.9,vW.y*2.6)))*(.42+.55*ff(p*3.1)+.55*ff(vec2(p.x*9.,vW.y*13.)));
   gr=mix(gr,rock,sst(.13,.24,steep+.16*(ff(p*.45)-.5))*step(0.,L));vec3 dirt=mix(vec3(.17,.145,.11),vec3(.30,.27,.22),ff(p*7.))*(.7+.6*hh(floor(p*38.)));
   float n=ff(p*2.2)-.5,off=max(-5.75-L,L-5.35)+n*.35;col=mix(as,dirt,sst(-.05,.10,off));col=mix(col,gr,sst(.25,.85,off+n*.9));ro=mix(.88,1.,sst(0.,.3,off));bump=mix(.55,2.6,sst(0.,.6,off));`,
  tiles:['a','g']},
 coast:{sea:`if(n.y<-.006){float w=sst(.02,.12,c.b-c.r)*min(1.,t);vec2 q=n.xz/-n.y*2.6;vec2 q1=q*vec2(.34,.62)+vec2(t*.10,t*.42),q2=q*vec2(.9,1.5)+vec2(-t*.22,t*.62);float g=-n.y,h1=ff(q1)-.5,h2=ff(q2)-.5;
    vec3 e=far(u+(h2*.022+h1*.010)*g*w,v+(h1*.17+h2*.085)*g*w);if(e.b-e.r>.02)c=mix(c,e,w);c*=1.+w*(h2*.30+h1*.22)*sst(.006,.10,g);float gl=sst(.80,.93,nn(q*vec2(3.1,5.2)+vec2(t*.9,-t*1.3)))*sst(.45,.75,dot(c,vec3(.33)));c+=gl*w*.22*sst(.02,.10,g);}
    else{float m=sst(.155,.34,el)*.0085*sin(t*.045);if(m!=0.)c=far(u+m,v);}`,sun:[-.82,.72,.50],sunC:0xffeedb,sunI:3.3,env:1.0,haze:[.80,.85,.90],hazeK:900,shadow:5,sky:1,box:1.2,bounce:0xa89a82,clear:1,
  h(x,z){if(z<-2){const d=-2-z+3.2*(fb(x/26+4,.5,3)-.5)*ss(2,16,-2-z);return-.10*ss(0,.12,-2-z)-Math.max(0,d)*.118-ss(.5,4,d)*.22*(fb(x/3.2,z/3.2,5)-.5)*(1-ss(16,24,d))}
   if(z>6.2){const d=z-6.2;return ss(0,3,d)*.35+ss(2,24,d)*(1.5+3.0*fb(x/13,z/13,7))+ss(20,150,d)*(8+22*fb(x/60,z/60,9))+ss(.4,2,d)*.35*(fb(x/1.9,z/1.9,6)-.5)}return 0},
  ground:`vec3 pv=tile(tA,p.yx/3.2,p*.21)*(.88+.22*ff(p*.5));float sandOn=sst(.52,.80,ff(p*1.1)*.75+ff(p*7.)*.25+sst(-.5,-1.9,p.y)*.22+sst(5.,6.2,p.y)*.24-.05);
   vec3 sa=tile(tB,p/2.6,p*.27)*(.90+.20*ff(p*.3));float wet=sst(-1.9,-2.9,vW.y+.25*(ff(p*.25)-.5));sa=mix(sa,sa*vec3(.42,.44,.47),wet);
   vec3 gr=tile(tC,p/2.1,p*.23)*vec3(1.10,1.02,.80)*(.75+.55*ff(p*.17));float gm=sst(.40,.60,ff(p*.33)*.6+ff(p*1.7)*.4+sst(7.,16.,p.y)*.30-.06);
   col=mix(pv,sa,sandOn*.85);float side=max(sst(-1.97,-2.03,p.y),sst(6.1,6.3,p.y));col=mix(col,p.y>0.?mix(sa,gr,gm):sa,side);ro=mix(.90,mix(1.,.22,wet),side);bump=mix(1.1,2.2,side)*(1.-wet*.8);
   {float sea=vW.y+3.2+.16*(ff(vec2(p.x*.16,p.y*.1))-.5)*4.-.045*sin(uT*.75+ff(p*.07)*7.)*min(1.,uT);float fo=sst(.34,.0,abs(sea-.10)-.10*ff(p*.9))*sst(.30,.62,ff(p*2.6+vec2(uT*.05,uT*.16))+.25*ff(p*9.-uT*.12));col=mix(col,vec3(.93),fo*.9);al=sst(-.34,-.02,sea);}`,
  tiles:['c','s','g']},
 city:{sea:`if(n.z<0.&&n.y<-.012){float w=min(1.,t),g=-n.y;vec2 q=n.xz/g*2.6;float h1=ff(q*vec2(.30,.8)+vec2(t*.06,t*.34))-.5,h2=ff(q*vec2(.8,2.2)+vec2(-t*.12,t*.55))-.5,f=sst(.012,.05,g)*sst(0.,-.12,n.z);
    c=far(u+(h1*.0052+h2*.0042)*w*f,v-(h1*.014+h2*.012)*w*f);c*=1.+(h1+h2)*.42*w*f;}`,sun:[-.42,.95,.62],sunC:0xfff6ec,sunI:2.1,env:.95,haze:[.33,.29,.36],hazeK:260,shadow:7,sky:.55,box:2.6,bounce:0x2b2a30,night:1,
  h:()=>0,
  ground:`col=tile(tA,p/2.4,p*.19)*(.62+.42*ff(p*.23));float pud=sst(.50,.66,ff(p*.42+3.)*.8+ff(p*1.9)*.2);wetK=mix(.35,1.,pud);col*=mix(1.,.55,wetK);ro=mix(.42,.07,wetK);bump=mix(1.2,.12,pud);
   vec2 q0=p;q0.x=mod(q0.x+9.,18.)-9.;vec3 lp=vec3(1.,.70,.40);glow=lp*(exp(-dot(q0-vec2(0.,13.),q0-vec2(0.,13.))/26.)*.75+exp(-dot(q0-vec2(9.*sign(q0.x),-2.1),q0-vec2(9.*sign(q0.x),-2.1))/16.)*.55)*step(abs(p.x),95.);
   float ed=sst(-2.28,-2.32,p.y)*(1.-uBack);col=mix(col,vec3(.14,.14,.15)*(.8+.4*ff(p*6.)),ed);`,
  tiles:['p']}};

export async function buildScene(name,{renderer,floor,contacts,url,onto,step=()=>{}}){
 const D=DEF[name],P=await pull(url,onto),group=new THREE.Group(),trash=[];const keep=o=>(trash.push(o),o);
 const load=async(b,o={})=>{const im=new Image();im.src='data:image/webp;base64,'+b;await im.decode();const t=keep(new THREE.Texture(im));Object.assign(t,o);t.needsUpdate=true;return t};
 const far={generateMipmaps:false,minFilter:THREE.LinearFilter,colorSpace:THREE.NoColorSpace},rep={wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy()),colorSpace:THREE.SRGBColorSpace};
 const [pa,pb,plants,...tiles]=await Promise.all([load(P.pano[0],far),load(P.pano[1],far),load(P.plants,{anisotropy:4,colorSpace:THREE.NoColorSpace,premultiplyAlpha:false}),...D.tiles.map(k=>load(P[k],rep))]);
 step();await new Promise(r=>setTimeout(r));
 // ---- background: always centred on the camera, so it never gets nearer
 const time={value:0},domeU={t:time,fa:{value:pa},fb:{value:pb},fk:{value:0},a:{value:pa},b:{value:pb},env:{value:0},k:{value:D.sky}};
 const dome=(env)=>new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:!!env,depthWrite:!!env,toneMapped:false,uniforms:{...domeU,env:{value:env?1:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform sampler2D a,b,fa,fb;uniform float env,k,t,fk;${GLSL}
vec3 far(float u,float v){u=fract(u);v=clamp(v,.002,.998);vec3 c=u<.5?texture2D(a,vec2(u*2.,v)).rgb:texture2D(b,vec2(u*2.-1.,v)).rgb;float e=min(u-.25,.75-u);if(fk>0.&&e>0.)c=mix(c,u<.5?texture2D(fa,vec2(u*4.-1.,v)).rgb:texture2D(fb,vec2(u*4.-2.,v)).rgb,min(1.,e*80.)*fk);return c;}
void main(){vec3 n=normalize(d);float el=asin(n.y),u=atan(n.x,n.z)/6.2831853,v=(el-(${LO.toFixed(5)}))/${(HI-LO).toFixed(5)};vec3 c=far(u,v);
   if(env<.5&&t>0.){${D.sea||''}}
   if(env>.5){c=pow(c,vec3(2.2));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.45)*k;}gl_FragColor=vec4(c,1.);}`});
 const ball=keep(new THREE.SphereGeometry(6000,48,32)),sky=new THREE.Mesh(ball,keep(dome(0)));sky.renderOrder=-100;sky.frustumCulled=false;group.add(sky);
 // ---- light on the bike: the same surroundings with less colour, plus two soft white panels like a photographer would bring, so the paint keeps its own colour
 const es=new THREE.Scene(),em=dome(1),eb=new THREE.SphereGeometry(40,48,32);es.add(new THREE.Mesh(eb,em));
 const fl=new THREE.Mesh(new THREE.CircleGeometry(39,40),new THREE.MeshBasicMaterial({color:D.bounce}));fl.rotation.x=-Math.PI/2;fl.position.y=-2.4;es.add(fl);
 const panel=(w,h,p,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);es.add(m)};
 panel(13,3,[0,8,1.5],D.box*3);panel(11,2.2,[-2,3.6,9],D.box*1.5);panel(11,2,[2,3.4,-9],D.box*1.2);{const s=new THREE.Vector3(...D.sun).normalize().multiplyScalar(20);panel(2.6,2.6,s.toArray(),D.night?6:26)}
 const pm=new THREE.PMREMGenerator(renderer),envRT=pm.fromScene(es,.02,.1,100);pm.dispose();es.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});trash.push(envRT);
 // ---- ground, in metres
 const M=new THREE.Group();M.scale.setScalar(1000);M.position.y=floor;group.add(M);
 const spread=(n,a,b,p)=>Array.from({length:n+1},(_,i)=>{const t=i/n*2-1,s=Math.sign(t)*Math.pow(Math.abs(t),p);return s<0?-s*a:s*b});
 const flat=name==='city',xs=flat?[-110,-30,0,30,110]:spread(170,-210,210,2.1),zs=flat?[-2.7,0,20,90]:name==='coast'?[...Array.from({length:60},(_,i)=>-42+i*39.87/59),-2.12,-2.001,-1.999,2,6.2,...Array.from({length:60},(_,i)=>6.2+190*Math.pow((i+1)/60,2))]:null;
 let geo;{const pos=[],idx=[];const nx=xs.length;let nzs;
  if(zs){nzs=zs.length;for(const z of zs)for(const x of xs)pos.push(x,D.h(x,z),z)}
  else{const Ls=[];for(let i=60;i>0;i--)Ls.push(-6.1-150*Math.pow(i/60,2));Ls.push(-6.1,-3,0,3,5.7);for(let i=1;i<=66;i++)Ls.push(5.7+190*Math.pow(i/66,2));nzs=Ls.length;for(const L of Ls)for(const x of xs){const z=roadZ(x)+L;pos.push(x,D.h(x,z),z)}}
  for(let j=0;j<nzs-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+nx;idx.push(a,b,a+1,b,b+1,a+1)}
  geo=keep(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()}
 const U={uT:time,tA:{value:tiles[0]},tB:{value:tiles[1]||tiles[0]},tC:{value:tiles[2]||tiles[0]},uHaze:{value:new THREE.Vector3(...D.haze)},uHK:{value:D.hazeK},uC:{value:new THREE.Vector2(contacts[0]/1000,contacts[1]/1000)},uRef:{value:null},uRes:{value:new THREE.Vector2(1,1)},uHasRef:{value:0},uBack:{value:0}};
 const mat=keep(new THREE.MeshStandardMaterial({roughness:.9,metalness:0,transparent:!!D.clear}));mat.customProgramCacheKey=()=>'ground-'+name;
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW,vN;uniform sampler2D tA,tB,tC,uRef;uniform vec3 uHaze;uniform float uHK,uHasRef,uBack,uT;uniform vec2 uC,uRes;vec3 gGlow;float gBump,gRo,gH,gWet,gAO;
${GLSL}
vec3 tile(sampler2D t,vec2 a,vec2 b){vec3 c=texture2D(t,a).rgb;float m=dot(texture2D(t,b*.37+.31).rgb,vec3(.33)),n=dot(textureLod(t,a,10.).rgb,vec3(.33));return c*mix(1.,clamp(m/max(n,.001),.6,1.5),.45);}`)
  .replace('#include <map_fragment>',`{vec2 p=vW.xz;vec3 col=vec3(.5),glow=vec3(0.);float ro=.9,bump=1.,al=1.,wetK=0.;${D.ground}
   vec2 q=vec2((p.x-uC.x)/.12,p.y/.034),r=vec2((p.x-uC.y)/.12,p.y/.034),b=vec2((p.x-(uC.x+uC.y)*.5)/.62,p.y/.17);gAO=(1.-.88*exp(-dot(q,q)))*(1.-.88*exp(-dot(r,r)))*(1.-.42*exp(-dot(b,b)));
   diffuseColor=vec4(col*gAO,al);gGlow=glow*col;gBump=bump;gRo=ro;gWet=wetK;gH=dot(col,vec3(.33));}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
  .replace('#include <normal_fragment_maps>',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float fade=clamp(1.6-length(vViewPosition)/9000.,0.,1.);vec2 dh=vec2(dFdx(gH),dFdy(gH))*gBump*9.*fade;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-g);}`)
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gGlow;')
  .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*mix(.35,.62,gWet);')
  .replace('#include <dithering_fragment>',`{
#ifdef WET
   vec2 uv=gl_FragCoord.xy/uRes;vec2 wob=(vec2(ff(vW.xz*7.),ff(vW.xz*7.+31.))-.5)*mix(.030,.004,gWet)+normal.xz*0.;uv.y=1.-uv.y;vec4 rf=texture2D(uRef,uv+wob);float gz=1.-abs(dot(normalize(vViewPosition),normal));float F=(.10+.75*pow(gz,3.))*mix(.30,1.,gWet)*uHasRef;gl_FragColor.rgb=mix(gl_FragColor.rgb,min(rf.rgb/max(rf.a,.02),vec3(1.)),F*rf.a);
#endif
   float f=1.-exp(-pow(length(vViewPosition)*.001/uHK,1.3));gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,f);}`)};
 if(D.night)mat.defines={...mat.defines,WET:1};
 const ground=new THREE.Mesh(geo,mat);ground.receiveShadow=true;ground.renderOrder=-50;M.add(ground);
 // the pavement goes on past the railing only while the camera floats out there
 let apron=null;if(flat){const g=keep(new THREE.PlaneGeometry(220,14));g.rotateX(-Math.PI/2);g.translate(0,0,-9.7);apron=new THREE.Mesh(g,mat);apron.receiveShadow=true;apron.renderOrder=-50;M.add(apron)}
 // ---- plants: flat pictures that turn towards the camera; the ones standing between the camera and the bike step aside
 const PL=[];const plant=(x,z,s,c,lift=0,dim=1)=>PL.push([x,D.h(x,z)+lift,z,s,c,hash(PL.length,1)<.5?-1:1,dim]);const R=(i,k)=>hash(i,k,99);
 if(name==='mountain'){for(let i=0;i<520;i++){const x=(R(i,1)-.5)*320,L=15+150*Math.pow(R(i,2),1.5),z=roadZ(x)+L;if(fb(x/22,z/22,40)<.40)continue;plant(x,z,(8+7*R(i,3)),R(i,4)<.55?2:R(i,4)<.8?0:1,-.35,.8+.25*R(i,5))}
  for(let i=0;i<260;i++){const e=i%2?1:-1,x=e*(26+150*R(i,51)),z=roadZ(x)+9.5+34*Math.pow(R(i,52),1.3);plant(x,z,6+7*R(i,53),R(i,54)<.5?2:R(i,54)<.8?0:1,-.35,.8+.25*R(i,55))}
  for(let i=0;i<120;i++){const x=(R(i,11)-.5)*190,z=roadZ(x)+8.4+10*R(i,12);plant(x,z,1.6+1.7*R(i,13),3,-.25,.9)}
  for(let i=0;i<260;i++){const x=(R(i,21)-.5)*260,z=roadZ(x)-22-110*Math.pow(R(i,22),1.2),y=D.h(x,z),s=Math.min(6+6*R(i,23),-y-3.5);if(s>4)plant(x,z,s,R(i,24)<.6?2:1,-.3,.78+.2*R(i,25))}
  for(let i=0;i<520;i++){const x=(R(i,31)-.5)*(i<260?26:110),z=roadZ(x)+(i%2?-6.45-1.5*R(i,32):6.7+2.2*R(i,32));plant(x,z,.26+.30*R(i,33),4+(R(i,34)*4|0),-.03,.85+.2*R(i,35))}}
 if(name==='coast'){for(let i=0;i<900;i++){const x=(R(i,1)-.5)*(i<450?50:170),z=i%5?6.9+34*Math.pow(R(i,2),1.4):-2.6-3.6*R(i,2);if(fb(x/5,z/5,41)<.44)continue;plant(x,z,.38+.50*R(i,3),R(i,4)<.6?6:7,-.04,1.02+.15*R(i,5))}
  for(let i=0;i<170;i++){const x=(R(i,11)-.5)*230,z=17+90*Math.pow(R(i,12),1.3);if(fb(x/18,z/18,43)<.45)continue;const t=R(i,14)<.72||z<26;plant(x,z,t?2+2*R(i,13):5+3*R(i,13),t?3:1,-.4,1)}}
 if(name==='city')for(let i=0;i<26;i++){const x=(i%13-6)*9+3*(R(i,1)-.5)+4.5,z=17+(i>12?11:0)+2*R(i,2);plant(x,z,7+2.4*R(i,3),i%3?0:1,-.05,.30)}
 let near=null;if(PL.length){const g=keep(new THREE.InstancedBufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(PL.flatMap(p=>[p[0],p[1],p[2],p[3]])),4));g.setAttribute('kind',new THREE.InstancedBufferAttribute(new Float32Array(PL.flatMap(p=>[p[4],p[5],p[6]])),3));g.instanceCount=PL.length;
  const m=keep(new THREE.ShaderMaterial({uniforms:{t:time,map:{value:plants},uHaze:U.uHaze,uHK:{value:D.hazeK*.55},cam:{value:new THREE.Vector3()},night:{value:D.night?1:0}},alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide,toneMapped:false,
   vertexShader:`attribute vec4 at;attribute vec3 kind;uniform vec3 cam;uniform float t;varying vec2 u;varying float dist,dim;varying vec3 w;void main(){float tuft=step(3.5,kind.x);vec2 to=cam.xz-at.xz;float d=length(to);vec2 f=to/max(d,.001),r=vec2(f.y,-f.x);float wd=at.w*(tuft>.5?2.:1.);vec3 p=at.xyz;p.xz+=r*position.x*wd*kind.y;{float ph=dot(at.xz,vec2(.55,.32)),gust=.55+.45*sin(t*.42-ph*.35),am=tuft>.5?.115:.013;p.xz+=vec2(.92,.30)*position.y*position.y*at.w*am*min(1.,t)*gust*(sin(t*1.7-ph)+.45*sin(t*3.9-ph*2.3+position.x*2.));}p.y+=position.y*at.w;
     vec2 c=cam.xz,cd=normalize(-c);float along=dot(at.xz-c,cd),side=abs(dot(at.xz-c,vec2(cd.y,-cd.x)));float inWay=step(along,length(c)-.9)*step(-1.5,along)*step(side,1.35+along*.18+wd*.42);inWay=max(inWay,step(d,1.2+wd*.5));p=mix(p,vec3(at.x,-900.,at.z),inWay);
     float cx=tuft>.5?kind.x-4.:kind.x;u=vec2((cx+.5+position.x*.985)*.25,tuft>.5?mix(.003,.331,position.y):mix(.338,.998,position.y));dim=kind.z;dist=d;w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`uniform sampler2D map;uniform vec3 uHaze;uniform float uHK,night;varying vec2 u;varying float dist,dim;varying vec3 w;void main(){vec4 c=texture2D(map,u);float a=(c.a-.42)/max(fwidth(c.a),.0001)+.5;if(a<.02)discard;vec3 k=c.rgb*dim*mix(.86,1.,step(1.,dim));if(night>.5){k=c.rgb*vec3(.30,.31,.36)+c.rgb*vec3(.85,.55,.28)*exp(-abs(w.y-4.)/2.4)*.55;}k=mix(k,uHaze,1.-exp(-pow(dist/uHK,1.3)));gl_FragColor=vec4(k,clamp(a,0.,1.));}`}));
  // soft shade on the ground under each plant, so it stands on the grass instead of floating
  {const S=PL.filter(p=>p[4]>3||Math.abs(p[2])<75),so=new THREE.Vector3(...D.sun).normalize(),N=S.length,pos=[],uv=[],idx=[];S.forEach(p=>{const tuft=p[4]>3,G=tuft?1:9,rx=p[3]*(tuft?.62:p[4]===3?.52:p[4]===2?.30:.40),off=tuft?.10:.16,cx=p[0]-so.x*p[3]*off,cz=p[2]-so.z*p[3]*off,at=pos.length/3;for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const a=i/G*2-1,b=j/G*2-1,x=cx+a*rx,z=cz+b*rx*(tuft?.55:.8);pos.push(x,D.h(x,z)+(tuft?.012:.10),z);uv.push(a,b,tuft?.42:.55)}for(let j=0;j<G;j++)for(let i=0;i<G;i++){const a=at+j*(G+1)+i,b=a+G+1;idx.push(a,b,a+1,b,b+1,a+1)}});
   const sg=keep(new THREE.BufferGeometry());sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sg.setAttribute('e',new THREE.Float32BufferAttribute(uv,3));sg.setIndex(idx);const sm=keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-60,toneMapped:false,vertexShader:'attribute vec3 e;varying vec3 q;varying float l;void main(){q=e;vec4 v=modelViewMatrix*vec4(position,1.);l=-v.z*.001;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec3 q;varying float l;void main(){float r=dot(q.xy,q.xy);float a=q.z*pow(max(0.,1.-r),1.6)*exp(-l/90.);gl_FragColor=vec4(.02,.03,.02,a);}'}));
   const o=new THREE.Mesh(sg,sm);o.frustumCulled=false;o.renderOrder=-45;if(N)M.add(o)}
  near=new THREE.Mesh(g,m);near.frustumCulled=false;near.renderOrder=-40;M.add(near)}
 // ---- railings, posts and lamps. Everything on the view side is taken away while the camera stands behind it.
 const rail=new THREE.Group();M.add(rail);const std=o=>keep(new THREE.MeshStandardMaterial(o)),box=keep(new THREE.BoxGeometry(1,1,1)),mtx=new THREE.Matrix4(),qt=new THREE.Quaternion(),v3=(x,y,z)=>new THREE.Vector3(x,y,z);
 const many=(g,m,list,to=rail)=>{const o=new THREE.InstancedMesh(g,m,list.length);list.forEach(([p,s,r],i)=>o.setMatrixAt(i,mtx.compose(p,qt.setFromEuler(new THREE.Euler(...(r||[0,0,0]))),s)));o.frustumCulled=false;to.add(o);return o};
 const sweep=(prof,path,m)=>{const pos=[],idx=[],n=prof.length;path.forEach(([x,y,z],i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,nx=-(b[2]-a[2])/l,nzv=(b[0]-a[0])/l;for(const[d,h]of prof)pos.push(x+nx*d,y+h,z+nzv*d)});for(let i=0;i<path.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;idx.push(a,b,a+1,b,b+1,a+1)}const g=keep(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.frustumCulled=false;rail.add(o);return o};
 let hideZ=-1e9;
 if(name==='mountain'){hideZ=-1.6;const steel=std({color:0xaeb3b5,metalness:.55,roughness:.5,side:THREE.DoubleSide}),post=std({color:0x8f9496,metalness:.5,roughness:.6}),zr=x=>roadZ(x)-6.55,path=[];for(let x=-120;x<=120;x+=Math.abs(x)<20?1:2)path.push([x,.42,zr(x)]);
  sweep([[0,0],[.028,.012],[.070,.050],[.076,.075],[.070,.100],[.018,.140],[.010,.155],[.018,.170],[.070,.210],[.076,.235],[.070,.260],[.028,.298],[0,.31]],path,steel);const ps=[];for(let x=-118;x<=118;x+=4)ps.push([v3(x,.22,zr(x)-.075),v3(.11,1.0,.09)]);many(box,post,ps);
  const ref=std({color:0xf4f1e8,roughness:.4,emissive:0x332f28});many(box,ref,ps.filter((_,i)=>i%3===0).map(([p])=>[v3(p.x,.80,p.z+.085),v3(.09,.13,.02)]))}
 if(name==='coast'){hideZ=-1.7;const wood=std({color:0x9a7f60,roughness:.92}),rope=std({color:0xcbb68e,roughness:1}),cyl=keep(new THREE.CylinderGeometry(.052,.060,1.0,14)),ps=[];for(let x=-80;x<=80;x+=2.5)ps.push([v3(x+.05*(R(x+90,1)-.5),D.h(x,-2.35)+.36,-2.35),v3(1,1,1),[.05*(R(x+90,2)-.5),x,.05*(R(x+90,3)-.5)]]);many(cyl,wood,ps);
  for(const y of[.62,.30]){const pts=[];for(let x=-80;x<80;x+=2.5)for(let k=0;k<6;k++){const t=k/6;pts.push(v3(x+2.5*t,-.12+y+.04-.11*4*t*(1-t),-2.35+.062))}const o=new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*1,.013,6)),rope);o.frustumCulled=false;rail.add(o)}}
 let glows=null;if(name==='city'){hideZ=-1.7;const steel=std({color:0x7b808a,metalness:.85,roughness:.34}),dark=std({color:0x23252b,metalness:.6,roughness:.5}),cyl=keep(new THREE.CylinderGeometry(1,1,1,14)),L=200;
  many(cyl,steel,[[v3(0,1.10,-2.42),v3(.030,L,.030),[0,0,Math.PI/2]],...[.20,.38,.56,.74,.92].map(y=>[v3(0,y,-2.42),v3(.009,L,.009),[0,0,Math.PI/2]])]);const ps=[];for(let x=-99;x<=99;x+=1.8)ps.push([v3(x,.55,-2.42),v3(.055,1.1,.022)]);many(box,dark,ps);many(box,std({color:0x4a4a50,roughness:.7}),[[v3(0,.05,-2.46),v3(L,.12,.34)]]);
  const lamps=[];for(let i=-5;i<5;i++)lamps.push([i*18+9,-2.1,0]);for(let i=-5;i<=5;i++)lamps.push([i*18,13,1]);const back=new THREE.Group();M.add(back);
  for(const s of[0,1]){const l=lamps.filter(q=>q[2]===s),to=s?back:rail;many(cyl,dark,l.flatMap(([x,z])=>[[v3(x,2.2,z),v3(.045,4.4,.045)],[v3(x,.10,z),v3(.10,.20,.10)],[v3(x,4.42,z),v3(.13,.05,.13)]]),to);many(keep(new THREE.CylinderGeometry(.115,.085,.34,16)),keep(new THREE.MeshBasicMaterial({color:0xfff0d2,toneMapped:false})),l.map(([x,z])=>[v3(x,4.62,z),v3(1,1,1)]),to);
   const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),gr=c.createRadialGradient(64,64,2,64,64,64);gr.addColorStop(0,'rgba(255,214,150,.85)');gr.addColorStop(.15,'rgba(255,196,120,.32)');gr.addColorStop(.5,'rgba(255,180,100,.07)');gr.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=gr;c.fillRect(0,0,128,128);const t=keep(new THREE.CanvasTexture(cv)),sm=keep(new THREE.SpriteMaterial({map:t,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));for(const[x,z]of l){const sp=new THREE.Sprite(sm);sp.position.set(x,4.62,z);sp.scale.setScalar(2.6);to.add(sp)}}}
 // ---- wet ground: the bike drawn upside down into a small picture
 let mirror=null;if(D.night){const rt=keep(new THREE.WebGLRenderTarget(16,16,{samples:0,type:THREE.HalfFloatType})),mc=new THREE.PerspectiveCamera(),S=new THREE.Matrix4().makeScale(1,-1,1),cc=new THREE.Color();U.uRef.value=rt.texture;
  mirror=(r,scene,cam)=>{const s=r.getDrawingBufferSize(new THREE.Vector2());U.uRes.value.copy(s);const w=Math.min(1024,s.x>>1),h=Math.round(w*s.y/s.x);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
   mc.matrixAutoUpdate=false;S.makeTranslation(0,2*floor,0).multiply(new THREE.Matrix4().makeScale(1,-1,1));mc.matrixWorld.multiplyMatrices(S,cam.matrixWorld);mc.matrixWorldInverse.copy(mc.matrixWorld).invert();mc.projectionMatrix.makeScale(1,-1,1).multiply(cam.projectionMatrix);mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();mc.matrixWorldAutoUpdate=false;
   group.visible=false;const a=r.getClearAlpha();r.getClearColor(cc);r.setClearColor(0,0);r.setRenderTarget(rt);r.clear();r.render(scene,mc);r.setRenderTarget(null);r.setClearColor(cc,a);group.visible=true;U.uHasRef.value=1}}
 let gone=false;
 return{group,env:envRT.texture,envI:D.env,sun:D.sun,sunC:D.sunC,sunI:D.sunI,shadow:D.shadow,maxDist:9000,mirror,time,get sharp(){return domeU.fk.value},
  // a picture twice as sharp of the side people mostly look at; fetched afterwards, and only on big screens
  async sharpen(url,done){const q=await fetch(url);if(!q.ok)throw q.status;const J=await q.json(),[x,y]=await Promise.all(J.far.map(b=>load(b,far)));if(gone){x.dispose();y.dispose();return}for(const t of[x,y])renderer.initTexture(t);domeU.fa.value=x;domeU.fb.value=y;const t0=performance.now(),up=()=>{if(gone)return;domeU.fk.value=Math.min(1,(performance.now()-t0)/500);done();if(domeU.fk.value<1)requestAnimationFrame(up)};up()},
  // called before every frame: keeps the camera above the ground and the view free
  tick(cam){const x=cam.position.x/1000,z=cam.position.z/1000,low=floor+(Math.max(D.h(x,z),z<-1.8?-9:0)+.16)*1000;let moved=false;if(cam.position.y<low){cam.position.y=low;moved=true}sky.position.copy(cam.position);rail.visible=z>hideZ;U.uBack.value=rail.visible?0:1;if(apron)apron.visible=!rail.visible;if(near){near.material.uniforms.cam.value.set(x,(cam.position.y-floor)/1000,z)}return moved},
  dispose(){gone=true;for(const o of trash)o.dispose?.();group.removeFromParent()}};
}
