// Bikes and riders: loads the light models and puts every moving part in place each frame; what the riders look like and how they move is in human.js. The player gets the detailed bike with the real paint, the rivals share simpler ones.
import * as THREE from 'three';
import {patch,ZONE,FACTORY} from './paint.js?v=01021437';
import {MARKS,DRAWN} from './looks.js?v=12292400';
import {read,colours,inks} from './finish.js?v=01021437';
import {table,visible,wear,people,trim,capped,cloth as clothes,pose,still,TIME} from './human.js?v=01021437';
import {GIFT} from './hats.js?v=01021437';
import {seals,settle as seat,pose as flop,bends,hat,FIT} from './seal.js?v=01021437';
import {BUNCH,GUESTS,FIRST,safe,frameOf,read as kitOf} from './kits.js?v=01021437';
import {fetchModels} from './mesh.js?v=12311358';
import {MeshoptDecoder as MD} from './vendor/libs/meshopt_decoder.js';
import {RimMark} from './rimmark.js?v=01020640';
const RX=-Math.sqrt(405**2-69.5**2),FX=RX+980,AY=69.5,FLOOR=AY-339,MID=(RX+FX)/2;
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return u};
// unpacks the shapes of a figure one by one, with a pause whenever it has taken a while, so that the page does not stand still. geom() then finds them ready
export async function open(o,turn){if(o?.p&&o.i){o.ready=geom(o);await turn()}else if(o&&typeof o==='object')for(const k in o)await open(o[k],turn)}
export function geom(o){if(o.ready){const g=o.ready;o.ready=null;return g}if(o.pos)return shape(o);const g=new THREE.BufferGeometry(),n=o.n,dec=(b,s)=>{const t=new Uint8Array(n*s);MD.decodeVertexBuffer(t,n,s,bytes(b));return t},p=new Int16Array(dec(o.p,8).buffer),f=new Float32Array(n*3),q=dec(o.o,4),nr=new Int8Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){f[i*3+k]=p[i*4+k]/20;nr[i*3+k]=q[i*4+k]}
 g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,3,true));const ix=new Uint8Array(o.m*4);MD.decodeIndexBuffer(ix,o.m,4,bytes(o.i));let I=new Uint32Array(ix.buffer);if(n<65536)I=new Uint16Array(I);g.setIndex(new THREE.BufferAttribute(I,1));
 if(o.a){const a=dec(o.a,8),c=new Uint8Array(n*3),m=new Uint8Array(n*2),t=new Uint8Array(n*2);for(let i=0;i<n;i++){c.set(a.subarray(i*8,i*8+3),i*3);m[i*2]=a[i*8+3];m[i*2+1]=a[i*8+4];t[i*2]=a[i*8+5];t[i*2+1]=a[i*8+6]}g.setAttribute('aCol',new THREE.BufferAttribute(c,3,true));g.setAttribute('aMr',new THREE.BufferAttribute(m,2,true));g.setAttribute('aTint',new THREE.BufferAttribute(t,2,true))}
 if(o.u)g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(dec(o.u,4).buffer),2,true));if(o.s)g.userData.size=o.s;return g}
// the same from a packed file, where the numbers are ready to use. Two bikes made of the same model share one copy
function shape(o){if(o.made)return o.made;const g=o.made=new THREE.BufferGeometry(),set=(k,a,n,unit)=>a&&g.setAttribute(k,new THREE.BufferAttribute(a,n,unit));set('position',o.pos,3,false);set('normal',o.nrm,3,true);set('aCol',o.col,3,true);set('aMr',o.mr,2,true);set('aTint',o.tint,2,true);set('uv',o.uv,2,true);g.setIndex(new THREE.BufferAttribute(o.ix,1));if(o.size)g.userData.size=o.size;return g}
// The models of the three bikes in one degree of detail (light or fine). Each bike is fetched when it is first wanted.
export class Models{
 constructor(kind){this.kind=kind;this.parts={};this.files={};this.done=new Set}
 has(grade){return this.done.has(grade)}
 // onto(n) hears how many bytes have come
 async get(grade,onto){await Promise.all([this.kind+'-all',...(grade==='tcr'?[]:[this.kind+'-propel']),this.kind+'-'+grade].map(f=>this.files[f]??=this.file(f,onto).catch(e=>{delete this.files[f];throw e})));this.done.add(grade)}
 async file(f,onto){const url=`./bikes/${f}.bin?v=12302200`,got=await fetchModels(url,onto);for(const k in got){const[a,b]=k.split('/');if(b)(this.parts[a]??={})[b]=got[k];else this.parts[a]=got[k]}return this.parts}}
export const rivals=onto=>fetchModels('./bikes/rivals.bin?v=12302200',onto);
// a mark laid on one side of a tube: the tube's own triangles under it, with the picture wrapped round. c = middle, d = direction of the words, size = length and height, r = how round the tube is across the words and m where its middle lies
function wrap(g,{c,d,size:[w,h],r=0,m=0,s0=0},side){const p=g.attributes.position,q=g.attributes.normal,ix=g.index.array,at=new Map(),P=[],N=[],U=[],I=[],n=[-d[1],d[0]];
 const uv=i=>{const x=p.getX(i)-c[0],y=p.getY(i)-c[1],a=x*d[0]+y*d[1],b=x*n[0]+y*n[1];return[a/w*side+.5,(r?r*Math.asin(Math.max(-1,Math.min(1,(b-m)/r)))-s0:b)/h+.5]};
 for(let i=0;i<ix.length;i+=3){const t=[ix[i],ix[i+1],ix[i+2]];if(t.some(k=>p.getZ(k)*side<1||q.getZ(k)*side<.12))continue;const k=t.map(uv);if([0,1].some(e=>k.every(v=>v[e]<0)||k.every(v=>v[e]>1)))continue;t.forEach((v,j)=>{if(!at.has(v)){at.set(v,P.length/3);for(const[A,B]of[[P,p],[N,q]])A.push(B.getX(v),B.getY(v),B.getZ(v));U.push(...k[j])}I.push(at.get(v))})}
 const o=new THREE.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',N,3],['uv',U,2]])o.setAttribute(k,new THREE.Float32BufferAttribute(a,s));o.setIndex(I);o.userData.size=[w,h];return o}
// word marks at the places and sizes of the production bikes, where the showroom's own differ: down tube and fork of the TCR, fork and top tube of the Propel
const LAID={tbig:{on:'body',of:'tcr',c:[224.3,248],d:[.671,.7415],size:[357,49],r:24.5,m:3,s0:-5},tfork:{on:'steer',of:'tcr',c:[549.7,149.2],d:[.4,-.9165],size:[122,18]},pfork:{on:'steer',c:[554,140],d:[.4103,-.912],size:[131,19]},ptop:{on:'body',c:[291.5,506],d:[.9975,.07],size:[65,10]}};
// one material for everything on a bike that is not frame paint: colour, metal and roughness come with the points, the frame colours of the others with the rider
const CLOTH=`
varying vec3 vP,vIA,vIB;varying float vCode;
${ZONE}
float ln(float w,float d){float a=max(fwidth(d),.001);return clamp((w-abs(d))/a+.5,0.,1.);}      // a line of half width w around d = 0
float up(float d){float a=max(fwidth(d),.001);return clamp(d/a+.5,0.,1.);}
void cloth(inout vec3 c,inout float me,inout float ro){vec3 p=vP,A=vIA,B=vIB;float k=floor(vCode+.5);
 // frame of a simple bike: a band in the second colour, or that rider's own TYPE 2 or 3, which travels as 2 or 4 added to the red of the second colour
 {float ty=floor(B.r*.5+.01);B.r-=ty*2.;if(ty>.5)c=mix(A,B,zone(p,ty+1.,k>11.5,false));else{float s=p.x*.6595+p.y*.7517;if(k>11.5)s=700.-p.y*1.15;c=mix(A,B,up(s-250.)*up(412.-s));c=mix(c,vec3(.02),ln(5.,s-250.)+ln(5.,s-412.));}me=.1;ro=.34;}}`;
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
// On thin plates and small teeth some points carry the direction of the far side. Seen from here such a face turns away from the eye, which the light takes for a grazing look and answers with a full mirror: white sparks. It gets the direction it really has
const FACING='{vec3 eye=normalize(vViewPosition);if(dot(normal,eye)<.03){normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(normal,eye)<0.)normal=-normal;nonPerturbedNormal=normal;}}';
// Chain and cassette (bare steel in the models) are oiled, dull metal and not chrome: darker, with a wide soft shine instead of small bright sparks. The bare alloy of rings, cages and bolts keeps a little more of its shine. The black rings and the black rear derailleur lose the white patches they took from the lamps
const DULL='if(aMr.x>.98&&aTint.x>.5){if(aMr.y>.305&&aMr.y<.335){vCol=vCol*.42+.01;vMr=vec2(.85,.54);}else if(aMr.y<.3){vCol*=.5;vMr=vec2(.9,.48);}}else if(abs(aTint.x*25.5-21.)<.3&&aMr.x<.5&&aMr.y<.45&&(length(position.xy)<122.||position.x<-330.&&position.x>-530.&&position.y<75.&&position.z>10.)){vCol*=.8;vMr=vec2(.25,.68);}';
// Riders and bikes write 0 into the alpha of the picture: the motion blur leaves them sharp
const SHADE=[.10,.75,.25,.95,.45];   // tells the shader which of the others it is drawing
const FADE={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
function partMaterial(near,hd,seal){const m=hd?new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.2}):new THREE.MeshStandardMaterial();m.customProgramCacheKey=()=>'part8'+(near?'n':'')+(hd?'h':'')+(seal?'s':'');if(near)Object.assign(m,FADE,{transparent:true});m.onBeforeCompile=s=>{s.uniforms.uSeen={value:near||[1,1,1,1,1]};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aCol,iB;attribute vec4 iA;attribute vec2 aMr,aTint;varying vec3 vCol,vP,vIA,vIB;varying vec2 vMr;varying float vCode,vAo,vSeen;uniform float uSeen[5];').replace('#include <begin_vertex>','#include <begin_vertex>\nvCol=aCol*aCol;vMr=aMr;'+DULL+'vP=position;vIA=iA.rgb;vIB=iB;vCode=aTint.x*25.5;vAo=aTint.y;vSeen=1.;'+(seal?'if(abs(vCode-1.)<.2)vCol=iA.rgb;if(abs(vCode-2.)<.2)vCol=iB;':'')+(near?SHADE.map((v,i)=>`if(abs(iA.a-${v.toFixed(2)})<.02)vSeen=uSeen[${i}];`).join(''):''));
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol;varying vec2 vMr;varying float vAo,vSeen;float gAo=1.;'+CLOTH).replace('#include <map_fragment>','if(vSeen<.05)discard;gAo=vAo;vec3 pc=vCol;float pMe=vMr.x,pRo=vMr.y;'+(seal?'':'if(vCode>.5&&vCode<12.6)cloth(pc,pMe,pRo);')+'diffuseColor.rgb=pc;').replace('#include <dithering_fragment>','gl_FragColor.a='+(near?'vSeen':'0.')+';').replace('#include <roughnessmap_fragment>','float roughnessFactor=pRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=pMe;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+FACING).replace('#include <aomap_fragment>',AO);
 if(seal)bends(s);if(hd){s.uniforms.tM=SURF;s.vertexShader=s.vertexShader.replace('varying vec3 vCol,','varying vec3 vN;varying vec3 vCol,').replace('vCol=aCol*aCol;','vCol=aCol*aCol;vN=normal;');
  s.fragmentShader=s.fragmentShader.replace('void main() {',HD+'\nvoid main() {').replace('diffuseColor.rgb=pc;','surface(pc,pMe,pRo);diffuseColor.rgb=pc;').replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\nnormal=normalize(normal+normalMatrix*gD*.001);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=gCc*mix(.4,1.,gAo);material.clearcoatRoughness=gCr;')}};return m}
// the strip of grey tiles becomes a stack of small textures: relief x, relief y, tint
export async function surfaces(j,renderer,turn=async()=>{}){await turn();const im=await createImageBitmap(new Blob([bytes(j.img)],{type:'image/webp'}),{colorSpaceConversion:'none'}),S=im.width/3,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const out=new Uint8Array(S*S*4*j.n);for(let l=0;l<j.n;l++){const d=x.getImageData(0,l*S,S*3,S).data;for(let i=0;i<S;i++)for(let k=0;k<S;k++){const o=(l*S*S+i*S+k)*4;for(let q=0;q<3;q++)out[o+q]=d[(i*S*3+k+q*S)*4];out[o+3]=255}await turn()}
 const t=new THREE.DataArrayTexture(out,S,S,j.n);Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy()),needsUpdate:true});SURF.value=t}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4();
const AX=V(-Math.cos(73*Math.PI/180),Math.sin(73*Math.PI/180),0),HEAD=V(388,546,0);

// One bike of either grade, with the showroom's paint and word marks. Used by the player in the race and on the choosing screen.
const SILVERY=[['#a4a8ae',0],['#c3c6ca',.45],['#8f9399',1]];
const BLANK=new THREE.DataTexture(new Uint8Array(4),1,1);BLANK.needsUpdate=true;
export class Bike{
 // models = where the parts come from, words = where the word marks come from. Parts of a bike that has not been fetched yet are added by paint
 constructor(scene,models,words,svg,hd=false){this.scene=scene;this.models=models;this.words=words;this.svg=svg;this.scheme={value:0};this.foil={value:1};this.mark={value:new THREE.Vector4()};this.at={value:0};this.markA={value:new THREE.Color()};this.markB={value:new THREE.Color()};this.hd=hd;this.mat=partMaterial(0,hd);this.all=[];this.logos=[];this.made=new Set;const U=this.own={uScheme:this.scheme,uA:{value:[0,1,2,3,4,5].map(()=>new THREE.Color())},uKind:{value:new THREE.Vector3()},uOwn:{value:new THREE.Vector3()},uPat:{value:BLANK}};
  const paint=fork=>patch(new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.08}),fork,U,!hd);this.coats=[paint(false),paint(true)];this.shown=true;this.grade='sl';this.grow()}
 // puts up everything that has arrived and is not there yet
 grow(){const parts=this.models.parts,[pf,pk]=this.coats,was=this.all.length,once=(k,f)=>{if(this.made.has(k))return;this.made.add(k);f()},add=(g,m,on,grade)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.frustumCulled=false;o.visible=false;o.userData={on,grade};this.scene.add(o);this.all.push(o);return o},not=o=>o.userData.not='tcr';
  if(parts.coat)once('coat',()=>{not(add(geom(parts.coat),pf,'body'));not(add(geom(parts.coatf),pk,'steer'))});if(parts.steer)once('steer',()=>{add(geom(parts.steer),this.mat,'steer');add(pedal(1,this.hd),this.mat,'pedalR');add(pedal(-1,this.hd),this.mat,'pedalL')});
  for(const g of['sl','pro','tcr'])if(this.models.has(g))once(g,()=>{for(const k in parts[g]){const c=k==='coat'||k==='coat2';add(geom(parts[g][k]),c?pf:k==='coatf'?pk:this.mat,c?'body':k==='coatf'||k==='steer2'?'steer':k,g)}});
  const mark=(n,g)=>{const m=add(g,new THREE.MeshStandardMaterial({...FADE,roughness:.42,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),/^(fork|.fork)/.test(n)?'steer':'body');m.name=n;m.castShadow=false;m.renderOrder=2;if(n[0]==='t')m.userData.grade='tcr';else m.userData.not='tcr';if(/^t?(giant|symbol|big)/.test(n))this.foilOn(m.material);this.logos.push(m)};
  once('words',()=>{const l=this.words.parts.logo;for(const n in l)mark(n,geom(l[n]))});for(const k in LAID){const l=LAID[k],src=(l.of?this.models.has(l.of)&&parts[l.of]:parts)?.[l.on==='steer'?'coatf':'coat'];if(src)once(k,()=>{for(const s of[0,1])mark(k+'_'+s,wrap(geom(src),l,s?-1:1))})}
  if(this.all.length>was){if(this.rim||this.word)this.rims();if(this.gear)this.mech();if(this.P)this.place(this.P)}}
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
 async paint(code){this.prod=code;const f=read(code)??read('day');if(!this.models.has(f.bike)){await this.models.get(f.bike);if(this.prod!==code)return}this.grow();const prod=f.prod,O=prod&&FACTORY[prod],own=!prod||!!O,U=this.own;   // own = drawn from paints: a chart design, or a production colour from the list in paint.js
  this.grade=f.bike;this.scheme.value=own?5:['day','miami','silver','black','prism'].indexOf(prod);const mk=O&&MARKS[prod];this.foil.value=prod==='day'?1:prod==='prism'?2:mk?.foil||0;if(mk){this.mark.value.set(...mk.p);this.at.value=mk.at||0;this.markA.value.set(mk.a);this.markB.value.set(mk.b)}
  if(own){const l=O?[...O.paints,...O.paints].slice(0,3):[...inks(f).slice(0,2),inks(f)[0]];l.forEach((p,i)=>{U.uA.value[i*2].set(p.c);U.uA.value[i*2+1].set(p.c2)});U.uKind.value.set(...l.map(p=>p.kind));U.uOwn.value.set(f.type,f.matte?1:0,f.bike==='tcr'?1:0)}
  if(DRAWN.has(prod)){const{pattern}=await import('./patterns.js?v=12292400');if(this.prod!==code)return;U.uPat.value=pattern(prod,!this.hd)}
  const look=O?prod:'';for(const m of this.coats){if((m.userData.look||'')!==look){m.userData.look=look;m.needsUpdate=true}m.clearcoat=f.matte?1e-4:1}   // never quite 0, which would build the shader anew
  this.img??={};for(const k of['giant','symbol','propel'])if(!this.img[k]){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(this.svg[k]);await im.decode();this.img[k]=im}
  if(this.prod!==code)return;const ink=own?inks(f)[2]:null;for(const m of this.logos){const[slot,n]=m.name.split('_'),im=this.img[/fork|big|giant/.test(slot)?'giant':/symbol/.test(slot)?'symbol':'propel'],silver=prod==='silver'||prod==='black';m.userData.off=slot==='fork'&&f.type!==2||slot==='forklow'&&prod!=='miami'||slot==='pfork'&&prod!=='nitro'||slot==='tfork'&&prod!=='tcrmiami'&&prod!=='purple'||slot==='tbig'&&!O||slot==='tgiant'&&!!O||slot==='ptop'&&!O?.words||slot==='propel'&&(O?!O.words||n==='2':+n<2&&!own&&prod!=='day');if(m.userData.off)continue;
   // TYPE 2 changes colour part way up the down tube, so the name is smaller there and sits below the border; the TCR's shorter one already does
   const[aw,ah]=m.geometry.userData.size,W=aw>150?2048:512,H=Math.round(W*ah/aw),cv=document.createElement('canvas'),x=cv.getContext('2d');cv.width=W;cv.height=H;const w0=slot==='giant'&&f.type===2&&!O?W*.76:W,x0=n==='1'?W-w0:0,iw=im.naturalWidth||1000,ih=im.naturalHeight||300,s=Math.min(w0*.96/iw,H*.9/ih);x.drawImage(im,x0+(w0-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);x.globalCompositeOperation='source-in';
   if(ink){const top=slot==='ptop'&&mk?.top;let c=top||ink.c;if(!top&&ink.kind>1&&ink.kind<4){c=x.createLinearGradient(0,0,W,H);for(let i=0;i<9;i++)c.addColorStop(i/8,i%2?ink.c2:ink.c)}x.fillStyle=c;x.fillRect(0,0,W,H)}
   else if(prod==='miami'){x.fillStyle='#e9e9ea';x.fillRect(0,0,W,H)}else if(silver){const f=x.createLinearGradient(0,0,0,H);SILVERY.forEach(([c,t])=>f.addColorStop(t,c));x.fillStyle=f;x.fillRect(0,0,W,H)}else if(slot==='propel'){x.fillStyle=+n<2?'#6b5f57':'#7f776f';x.fillRect(0,0,W,H)}
   const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;m.material.map?.dispose();m.material.map=t;m.material.metalness=slot==='ptop'?0:ink?[0,.4,.1,.5,1][ink.kind]:silver?.45:0;m.material.roughness=ink?.kind===4?(f.matte?.36:.14):f.matte?.62:.42;m.material.needsUpdate=true}this.rims()}
 // the depth of the rims in mm, 0 for the wheels that came with the bike. The rim is drawn out or in between its two edges, and the spokes follow
 rims(d=this.rim||0,word=this.word){this.rim=d;this.word=word;for(const m of this.all){const on=m.userData.on;if(on!=='wf'&&on!=='wr')continue;const p=m.geometry.attributes.position,w=m.geometry.userData,cx=on==='wf'?FX:RX,was=m.userData.grade==='tcr'?272:264,now=d?312-d:was;if(w.at===undefined){if(now===was)continue;w.old=p.array.slice();w.at=was}if(w.at===now)continue;w.at=now;   // kept with the shape, which two bikes may share
  for(let i=0;i<p.count;i++){const x=w.old[i*3]-cx,y=w.old[i*3+1]-AY,r=Math.hypot(x,y);if(r<92||r>311.9)continue;const k=(r<was?92+(r-92)*(now-92)/(was-92):now+(r-was)*(312-now)/(312-was))/r;p.setXY(i,cx+x*k,AY+y*k)}p.needsUpdate=true}
  // word: which marks stand on the rims, a name from rimmark.js, or nothing
  if(word&&this.svg.cadex){const mk=this.marked??=new RimMark(this.scene,this.svg,FADE,this.hd?8192:4096),now2=d?312-d:this.grade==='tcr'?272:264;mk.look(word,now2);for(const[i,on]of['wf','wr'].entries()){const w=this.all.find(m=>m.userData.on===on&&(!m.userData.grade||m.userData.grade===this.grade)&&m.userData.not!==this.grade);if(w)mk.lay(i,on,w,i?RX:FX,now2)}if(this.P)mk.place(this.P)}this.vis()}
 // the derailleur: a name from derail.js, or nothing for the one that the bike came with
 async mech(k=this.gear||''){this.gear=k;if(!k&&!this.rd)return;const D=this.rd??=await import('./derail.js?v=01020640');if(this.gear!==k)return;for(const m of this.all)if(m.userData.on==='body'&&m.material===this.mat&&m.userData.grade&&!m.userData.rd)D.dress(m.geometry,k);
  for(const m of this.all)if(m.userData.rd)m.userData.off=m.userData.rd!==k;if(D.own(k)&&!this.all.some(m=>m.userData.rd===k)){const o=new THREE.Mesh(D.build(k,this.hd),this.mat);o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.frustumCulled=false;o.userData={on:'body',rd:k};this.scene.add(o);this.all.push(o);if(this.P)this.place(this.P)}this.vis()}
 // how far the wheels turn while the picture is open, in radians: the word on the rims smears by that much
 turning(v){if(this.marked)this.marked.spin.value=Math.min(3,Math.max(0,v-.6)*.032)}
 vis(on=this.shown){this.shown=on;for(const m of this.all){const u=m.userData;m.visible=on&&!u.off&&u.not!==this.grade&&(!u.grade||u.grade===this.grade)}this.marked?.show(on&&!!this.word)}
 place(P){this.P=P;this.marked?.place(P);for(const m of this.all){m.matrix.copy(P[m.userData.on]);m.matrixWorldNeedsUpdate=true}}
}
// matrices for a bike that stands still; turn = handlebar angle, crank = pedal angle
export function standing(P,turn=0,crank=0,spin=0){const root=M().makeScale(.001,.001,.001).multiply(M().makeTranslation(-MID,-FLOOR,0)),about=(x,y,r)=>M().makeTranslation(x,y,0).multiply(r).multiply(M().makeTranslation(-x,-y,0));P.body=root;P.steer=root.clone().multiply(about(HEAD.x,HEAD.y,M().makeRotationAxis(AX,-turn)));P.wf=P.steer.clone().multiply(about(FX,AY,M().makeRotationZ(-spin)));P.wr=root.clone().multiply(about(RX,AY,M().makeRotationZ(-spin)));P.crank=root.clone().multiply(M().makeRotationZ(-crank));for(const[s,n]of[[1,'R'],[-1,'L']])P['pedal'+n]=root.clone().multiply(M().makeTranslation(170*Math.cos(crank)*s,-170*Math.sin(crank)*s,0));return P}
const GONE=M().makeScale(0,0,0),HM=M();
// a road pedal of the kind that shoes click into: a black body, narrow in front and wide behind, a steel plate, the clip at the back and a silver axle to the crank. Drawn here from a few outlines, so there is nothing to fetch. s: 1 right, -1 left; the axle is at 0, 0
export function pedal(s,fine=true){const P=[],N=[],C=[],R=[],T=[],put=(g,c,me,ro)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,q=new THREE.Color(c);for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(...[q.r,q.g,q.b].map(v=>Math.sqrt(v)*255));R.push(me*255,ro*255);T.push(0,235)}};
 const slab=(l,y0,y1,b)=>{const o=new THREE.Shape(l.map(([x,z])=>new THREE.Vector2(x,-z)));return new THREE.ExtrudeGeometry(o,{depth:y1-y0-2*b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:fine?2:1,curveSegments:1}).rotateX(-Math.PI/2).translate(0,y0+b,0)},Z=119,at=l=>l.map(([x,z])=>[x,Z+z]),both=l=>[...l,...l.slice().reverse().map(([x,z])=>[x,-z])];
 put(slab(at(both([[52,-9],[46,-17],[14,-27],[-12,-35],[-40,-35],[-46,-28]])),-19,1,4),'#1b1d21',.1,.36);put(slab(at(both([[8,-20],[-14,-27],[-22,-27]])),0,2.6,.8),'#b9bec5',.9,.28);
 put(slab(at(both([[-34,-22],[-40,-24],[-52,-20]])),-13,5,2.5),'#30343a',.2,.4);put(slab(at(both([[50,-8],[42,-13],[34,-13]])),0,5,1.5),'#30343a',.2,.4);
 put(new THREE.CylinderGeometry(7,8.5,24,fine?16:8).rotateX(Math.PI/2).translate(0,-8,80),'#c9ced5',.95,.22);put(new THREE.CylinderGeometry(11,11,9,fine?18:8).rotateX(Math.PI/2).translate(0,-8,Z+31),'#8d949d',.9,.3);
 const g=new THREE.BufferGeometry(),n=P.length/3;if(s<0)for(let i=0;i<n;i++){P[i*3+2]*=-1;N[i*3+2]*=-1}if(s<0)for(let i=0;i<n;i+=3)for(const[a,k]of[[P,3],[N,3],[C,3],[R,2]])for(let q=0;q<k;q++){const t=a[(i+1)*k+q];a[(i+1)*k+q]=a[(i+2)*k+q];a[(i+2)*k+q]=t}
 for(let i=0;i<n;i++)P[i*3+1]+=8;   // the axle runs through the body, not along its top
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));for(const[k,a,m]of[['aCol',C,3],['aMr',R,2],['aTint',T,2]])g.setAttribute(k,new THREE.BufferAttribute(new Uint8Array(a),m,true));return g}
export class Peloton{
 constructor(scene,data,count,logos){this.n=count;this.scene=scene;this.sets=[];this.seen=[1,1,1,1,1];this.matFar=partMaterial(this.seen);this.table=table();this.fits=[];   // rivals melt away when they come between the camera and the player
  const B=data.rivals,R=data.rider,N=count-1;
  const set=(geos,ids,mat)=>{const s={ids,mesh:{}};for(const[k,g,per,as]of geos){const c=ids.length*(per||1);g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(c*4),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(c*3),3));const m=new THREE.InstancedMesh(g,mat,c);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData={per:per||1,as:as||k,own:mat};scene.add(m);s.mesh[k]=m}this.sets.push(s);return s};
  this.bike=new Bike(scene,data.light,data.light,logos);this.me={ids:[0],mesh:people(scene,geom,R.hi,[0],this.table,false)};this.sets.push(this.me);this.wear(0,FIRST);
  // rivals: one team colour with a band across the frame, painted by the same shader as the cloth
  const coat=(o,code)=>{const g=geom(o),n=g.attributes.position.count,t=new Uint8Array(n*2),was=g.attributes.aTint;for(let i=0;i<n;i++){t[i*2]=code;t[i*2+1]=was?was.array[i*2+1]:215}   // the second number is how open to the sky a point is; at 0 the frames were nearly black in the shade
   g.setAttribute('aCol',new THREE.BufferAttribute(new Uint8Array(n*3).fill(228),3,true));g.setAttribute('aMr',new THREE.BufferAttribute(new Uint8Array(n*2).fill(80),2,true));g.setAttribute('aTint',new THREE.BufferAttribute(t,2,true));return g};
  if(N>0){const b=B;this.others=set([['body',geom(b.body)],['steer',geom(b.steer)],['wf',geom(b.wf)],['wr',geom(b.wr)],['crank',geom(b.crank)],['pedalR',pedal(1,false)],['pedalL',pedal(-1,false)],['coat',coat(b.coat,110),1,'body'],['coat2',coat(b.coat2,110),1,'body'],['coatf',coat(b.coatf,120),1,'steer']],Array.from({length:N},(_,i)=>i+1),this.matFar);Object.assign(this.others.mesh,people(scene,geom,R.lo,this.others.ids,this.table,true));
   for(let i=0;i<N;i++)this.dress(i)}
  // a see-through rider for the time trial: only the outline glows
  this.ghost={bike:partMaterial(0),cloth:[false,true].map(bends=>clothes(this.table,{bends,ghost:true}))};{const m=this.ghost.bike,f=m.onBeforeCompile;m.customProgramCacheKey=()=>'ghost2';Object.assign(m,{transparent:true,depthWrite:false});m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float gr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.5);gl_FragColor=vec4(vec3(.30,.55,.68)*(.7+1.3*gr),(.24+.5*gr)*smoothstep(1.2,3.2,length(vViewPosition)));')}}
  this.show(count-1);this.geom=geom;this.poses=Array.from({length:count},still)}
 // the seal's shapes arrive only once somebody in the group is one. They are drawn when `flying` is set, after their shaders are ready
 flock(d){if(this.me.seal)return;this.me.seal=seals(this.me.mesh.torso.parent,geom,d.hi,1,partMaterial(0,false,true));if(this.others)this.others.seal=seals(this.scene,geom,d.lo,this.n-1,partMaterial(this.seen,false,true),SHADE);for(let i=0;i<this.n;i++)this.caps(i)}
 get seals(){return[...Object.values(this.me.seal||{}),...Object.values(this.others?.seal||{})]}
 caps(i){const f=this.fits[i];if(!f)return;if(f.helmet>4&&(!f.seal||f.seal===2)&&!this.table.caps)this.onhelmet?.();if(!f.seal)return;if(!this.me.seal){this.onseal?.();return}const h=f.seal===1?f.h:null,g=Math.max(0,f.seal-2);if(i)hat(this.others.seal,i-1,h,f.h,g);else hat(this.me.seal,0,h,f.h,g)}
 // the three later helmets have arrived: everyone who waits for one puts it on
 helmets(d){if(this.table.caps)return;this.table.caps=true;capped(this.me.mesh,geom,d.hi.cap);if(this.others)capped(this.others.mesh,geom,d.lo.cap);if(this.fp)this.me.mesh.cap.visible=false;this.worn.forEach((a,i)=>a&&this.wear(i,...a));this.show(this.many,this.shade)}
 isSeal(i){return!!(this.flying&&this.fits[i]?.seal&&!(i&&this.shade))}
 // everything that belongs to the player's own figure
 get mine(){return[...Object.values(this.me.mesh),...Object.values(this.me.seal||{})]}
 // colours of the frame of the i-th other rider: main and second colour, and the TYPE
 tint(i,[a,b,type=0]){const c=new THREE.Color();for(const k in this.others.mesh){const{iA,iB}=this.others.mesh[k].geometry.attributes;if(!iA)continue;c.set(a);iA.setXYZW(i,c.r,c.g,c.b,SHADE[i]);c.set(b);iB.setXYZ(i,c.r+(k.startsWith('coat')?type*2:0),c.g,c.b);iA.needsUpdate=iB.needsUpdate=true}}
 // what rider n (0 = the player) wears; bike = the code of their bike's finish
 wear(n,kit,bike=this.bike.prod||'day'){(this.worn??=[])[n]=[kit,bike];this.fits[n]=wear(this.table,n,kit,bike);for(const s of this.sets){const l=s.ids.map(i=>this.fits[i]);if(l.every(Boolean))trim(s.mesh,l)}this.caps(n)}
 // the i-th other rider (0 to 4). In a room: the code of that rider's bike, and of their outfit if their page is new enough to send one. Without a code: a rider of the game's own bunch, who changes clothes when the player already wears the same
 dress(i,code,kit){if(!this.others||!(i>=0&&i<this.n-1))return;const f=code&&colours(code);if(f){this.wear(i+1,safe(kit,GUESTS[i]),code);this.tint(i,[f.main,f.second,f.type>1?f.type-1:0]);return}
  const mine=this.kit?kitOf(this.kit).pattern:0,k=kitOf(BUNCH[i]).pattern===mine?'r12'+'203'+BUNCH[i].slice(6):BUNCH[i];this.wear(i+1,k);this.tint(i,frameOf(k))}
 async paint(code){await this.bike.paint(code);this.wear(0,this.kit||FIRST,code)}
 // the player's own outfit
 suit(kit){this.kit=kit;this.wear(0,kit);if(this.others)for(let i=0;i<this.n-1;i++)if(!this.guests)this.dress(i)}
 // riders: list of {x,y,z,h,lean,steer,crank,wheel,v,sprint,pedal,grade}; slot 0 is always the player
 update(riders,dt,time){
  TIME.value=time%600;riders.forEach((r,i)=>this.move(i,this.poses[i],r,dt,time+i*1.7));
  for(const s of this.sets)this.settle(s,s.ids.map(id=>id<riders.length?this.poses[id]:null));
  this.bike.turning(riders[0].v);this.bike.place(this.poses[0].parts)}
 move(i,p,r,dt,time){const own=this.fp&&!i;pose(p,r,dt,time,BIKE,this.fits[i],own);if(this.isSeal(i))flop(p,r,time,FLOOR,own)}
 // hands the pose of each rider of a set over to the meshes
 settle(s,poses){const flew=s.seal&&(seat(s.seal,poses,j=>this.isSeal(s.ids[j]))||s.flew);s.flew=flew;poses.forEach((p,j)=>{if(!p)return;const seal=flew&&this.isSeal(s.ids[j]);for(const k in s.mesh){const m=s.mesh[k],per=m.userData.per;if(seal&&m.userData.bends!==undefined){if((k==='head'||k==='cap')&&this.fits[s.ids[j]].seal===2){m.setMatrixAt(j,HM.multiplyMatrices(p.seal.head,FIT));continue}for(let q=0;q<per;q++)m.setMatrixAt(j*per+q,GONE);continue}if(per===1)m.setMatrixAt(j,p.parts[m.userData.as]);else{m.setMatrixAt(j*2,p.parts[k+'R']);m.setMatrixAt(j*2+1,p.parts[k+'L']);const q=m.geometry.attributes.iK;if(q){q.array[j*2]=p.bend[k+'R'];q.array[j*2+1]=p.bend[k+'L'];q.needsUpdate=true}}}});for(const k in s.mesh)s.mesh[k].instanceMatrix.needsUpdate=true;
  // a hand is either on the hoods or a fist, and most of the time nobody makes a fist
  for(const n of['R','L']){const on=q=>poses.some(p=>p&&p.parts[q+n].elements[0]**2+p.parts[q+n].elements[1]**2+p.parts[q+n].elements[2]**2>0);for(const q of['hand','fist'])if(s.mesh.head)s.mesh[q+n].visible=s.mesh.arm.visible&&on(q)}}
 // how many riders besides the player, and whether the only one is the ghost
 show(n,ghost=false){this.shade=ghost;this.many=n;if(!this.others)return;if(this.others.seal)for(const m of Object.values(this.others.seal))m.count=n*m.userData.per;for(const k in this.others.mesh){const m=this.others.mesh[k];m.count=n*m.userData.per;m.visible=n>0;m.material=!ghost?m.userData.own:m.userData.bends===undefined?this.ghost.bike:this.ghost.cloth[+m.userData.bends];m.castShadow=m.receiveShadow=!ghost;m.renderOrder=ghost?3:0}}
 // a rival who comes between the camera and the player turns see-through as a whole
 fade(cam,list,dt,lim){for(let i=0;i<5;i++){const r=list[i+1];if(!r)continue;const d=Math.hypot(cam.position.x-r.x,cam.position.y-r.y-1,cam.position.z-r.z),to=d<lim*(this.seen[i]<.5?1.12:1)?0:1;this.seen[i]+=(to-this.seen[i])*(1-Math.exp(-dt*11));visible(this.table,i+1).x=this.seen[i]}}
 firstPerson(on){if(this.fp===on)return;this.fp=on;for(const k of['torso','head','cap','face','leg','shoe'])if(this.me.mesh[k])this.me.mesh[k].visible=!on;if(this.me.seal)for(const k of['body','head','leg','foot',...GIFT])this.me.seal[k].hide=on}
 dispose(){}
}
export const BIKE={RX,FX,AY,FLOOR,MID,HEAD,AX};
