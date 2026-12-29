// Bikes and riders: loads the light models, and poses every moving part each frame. The player gets the detailed bike with the real paint, the rivals share simpler ones.
import * as THREE from 'three';
import {patch} from './paint.js?v=12290344';
import {MeshoptDecoder as MD} from './vendor/libs/meshopt_decoder.js';
const RX=-Math.sqrt(405**2-69.5**2),FX=RX+980,AY=69.5,FLOOR=AY-339,MID=(RX+FX)/2;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function geom(o){const g=new THREE.BufferGeometry(),n=o.n,dec=(b,s)=>{const t=new Uint8Array(n*s);MD.decodeVertexBuffer(t,n,s,bytes(b));return t},p=new Int16Array(dec(o.p,8).buffer),f=new Float32Array(n*3),q=dec(o.o,4),nr=new Int8Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){f[i*3+k]=p[i*4+k]/20;nr[i*3+k]=q[i*4+k]}
 g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,3,true));const ix=new Uint8Array(o.m*4);MD.decodeIndexBuffer(ix,o.m,4,bytes(o.i));let I=new Uint32Array(ix.buffer);if(n<65536)I=new Uint16Array(I);g.setIndex(new THREE.BufferAttribute(I,1));
 if(o.a){const a=dec(o.a,8),c=new Uint8Array(n*3),m=new Uint8Array(n*2),t=new Uint8Array(n*2);for(let i=0;i<n;i++){c.set(a.subarray(i*8,i*8+3),i*3);m[i*2]=a[i*8+3];m[i*2+1]=a[i*8+4];t[i*2]=a[i*8+5];t[i*2+1]=a[i*8+6]}g.setAttribute('aCol',new THREE.BufferAttribute(c,3,true));g.setAttribute('aMr',new THREE.BufferAttribute(m,2,true));g.setAttribute('aTint',new THREE.BufferAttribute(t,2,true))}
 if(o.u)g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(dec(o.u,4).buffer),2,true));if(o.s)g.userData.size=o.s;return g}
// one side (sign of z) of a shape that holds both
function half(g,side){const p=g.attributes.position,ix=g.index.array,o=[];for(let i=0;i<ix.length;i+=3)if(p.getZ(ix[i])*side>0)o.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(o);return g}
// one material for everything that is not frame paint: colour, metal and roughness come with the points, team colours with the rider
const CLOTH=`
varying vec3 vP,vIA,vIB;varying float vSkin,vCode;
float ln(float w,float d){float a=max(fwidth(d),.001);return clamp((w-abs(d))/a+.5,0.,1.);}      // a line of half width w around d = 0
float up(float d){float a=max(fwidth(d),.001);return clamp(d/a+.5,0.,1.);}
void cloth(inout vec3 c,inout float me,inout float ro){vec3 p=vP,A=vIA,B=vIB,skin=mix(vec3(.60,.365,.245),vec3(.165,.085,.052),vSkin),bib=vec3(.013,.014,.018);float k=floor(vCode+.5),z=abs(p.z);
 if(k<1.5){float t=(p.x+225.)*.86+(p.y-880.)*.5,h=p.x*.87+(p.y-1150.)*.5,u=p.y-(960.+(p.x+120.)*.5);
  c=A;c=mix(c,B,up(z-118.+p.x*.05)*up(95.-u));                                   // side panels
  float ch=t-z*.42;c=mix(c,B,max(ln(27.,ch-262.),ln(7.,ch-306.)));              // chevrons across the shoulders and chest
  float back=up(u-40.);c=mix(c,A*.55,back*up(112.-t)*up(118.-z)*max(max(ln(1.6,z-38.),ln(2.4,t-108.)),ln(1.6,t-60.)));   // rear pockets
  c=mix(c,bib,up(26.-t-10.*cos(z*.016)));c=mix(c,B,up(h-336.));c=mix(c,skin,up(h-358.));ro=mix(.72,.55,up(26.-t));}
 else if(k<2.5){c=skin;c=mix(c,vec3(.03,.022,.018),up(449.-p.x)*up(p.y-1232.));float jaw=(p.x-470.)*.55+(1262.-p.y)*.18;c=mix(c,vec3(.012),up(z-46.)*up(1290.-p.y)*ln(4.,p.x-470.-(1262.-p.y)*.22));ro=.56;}
 else if(k<3.5){if(ro<.5){c=A;c=mix(c,B,max(ln(13.,p.z),ln(5.,z-34.-(p.x-450.)*.06)));c=mix(c,vec3(.02),up(1262.-p.y+(p.x-452.)*.1));}}
 else if(k<4.5){}
 else if(k<5.5){c=mix(bib,skin,up(p.y-322.));c=mix(c,B,ln(8.,p.y-314.));}
 else if(k<6.5){vec3 s=vec3(.78);s=mix(s,B,ln(7.,p.y-352.));c=mix(skin,s,up(p.y-336.));ro=mix(.55,.85,up(p.y-336.));}
 else if(k<7.5){if(p.y>-12.){c=vec3(.78);ro=.85;}else if(p.y>-84.)c=mix(c,A,ln(9.,p.x-18.+p.y*.2)*.9);}
 else if(k<8.5){c=mix(A,skin,up(p.y-206.));c=mix(c,B,ln(9.,p.y-196.));ro=mix(.72,.55,up(p.y-206.));}
 else if(k<9.5){c=mix(skin,vec3(.02),up(p.y-272.));}
 else if(k<10.5){c=mix(vec3(.02),skin,max(up(p.x-611.),0.));c=mix(c,B,up(514.-p.x));ro=.65;}
 else{float s=p.x*.6595+p.y*.7517;if(k>11.5)s=700.-p.y*1.15;c=mix(A,B,up(s-250.)*up(412.-s));c=mix(c,vec3(.02),ln(5.,s-250.)+ln(5.,s-412.));me=.1;ro=.34;}}`;
// Close-up surface detail for the choosing screen: small relief pictures from the showroom's detailed version (fibre, weave, tape, rubber, leather, brushed metal, satin), laid on from the three main directions, plus the shading worked out in advance.
export const SURF={value:null};
const AO=`{float nv=saturate(dot(geometryNormal,geometryViewDir));float so=clamp(pow(nv+gAo,exp2(-16.*material.roughness-1.))-1.+gAo,0.,1.);reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=so;float dk=mix(1.,gAo,.45);reflectedLight.directDiffuse*=dk;reflectedLight.directSpecular*=dk;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=so;clearcoatSpecularDirect*=dk;
#endif
}`;
const HD=`
uniform highp sampler2DArray tM;uniform mat3 normalMatrix;varying vec3 vN;varying float vAo;float gAo=1.,gCc=0.,gCr=.2;vec3 gD=vec3(0.);
vec3 tap(vec2 uv,float l){return texture(tM,vec3(uv,l)).rgb;}
void surface(inout vec3 c,inout float me,inout float ro){float k=floor(vCode+.5);if(k<12.5)return;float lu=dot(c,vec3(.3,.6,.1));vec3 p=vP,n=normalize(vN);float L=6.,tile=40.,nk=.75,tk=.6,rk=.3;
 vec2 ax=p.x>90.?vec2(${(-Math.sqrt(405**2-69.5**2)+980).toFixed(2)},69.5):vec2(${(-Math.sqrt(405**2-69.5**2)).toFixed(2)},69.5),q=p.xy-ax;float r=length(q);
 if(k<13.5){float a=atan(q.y,q.x)*330.,z=p.z,aw=max(fwidth(z),.05);float g=abs(fract((a+abs(z)*1.1)/(6.2832*330./190.))-.5)*2.,band=smoothstep(3.,4.,abs(z))*smoothstep(11.5,10.5,abs(z))*step(330.,r);float w=clamp(1.4-aw*1.2,0.,1.);
  c=mix(vec3(.030,.030,.031),vec3(.021,.021,.022),smoothstep(334.,326.,r));c*=1.-.62*band*smoothstep(.80,.90,g)*w;ro=mix(.62,.80,smoothstep(326.,334.,r));c*=1.+.35*w*(fract(sin(dot(floor(vec2(a*2.,z*2.+r)),vec2(12.9,78.2)))*43758.5)-.5);return;}
 if(k<16.5){c=vec3(.0215,.0220,.0232);me=0.;}else if(k<17.5||k>20.5)c=vec3(lu);else if(k>19.5)c=vec3(lu)*vec3(1.02,1.,.985)*1.25+.02;
 if(k<14.5){L=0.;tile=102.;nk=.35;tk=.30;ro=.40;gCc=.55;gCr=.24;}else if(k<15.5){L=0.;tile=60.;nk=.3;tk=.34;ro=.34;gCc=1.;gCr=.08;}else if(k<16.5){L=1.;tile=52.;nk=.6;tk=.75;ro=.36;gCc=.9;gCr=.10;}else if(k<17.5){L=2.;tile=64.;nk=1.2;tk=.8;rk=-.35;}else if(k<18.5){L=3.;tile=26.;nk=1.1;tk=.6;rk=-.3;}else if(k<19.5){L=4.;tile=60.;nk=1.5;tk=.9;}else if(k<20.5){L=5.;tile=100.;nk=.6;tk=.7;rk=.35;}
 vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 X=tap(p.zy/tile,L),Y=tap(p.xz/tile,L),Z;bool ring=k<14.5?r>250.:k>19.5&&k<20.5&&(r<98.||length(p.xy)<118.);
 if(ring){if(k>19.5&&length(p.xy)<118.)q=p.xy;float R=max(length(q),2.);vec2 e=q/R,t=vec2(-e.y,e.x),dx=dFdx(q),dy=dFdy(q);Z=textureGrad(tM,vec3(atan(q.y,q.x)*R/tile,R/tile,L),vec2(dot(dx,t),dot(dx,e))/tile,vec2(dot(dy,t),dot(dy,e))/tile).rgb;vec2 v=Z.xy*2.-1.;gD+=w.z*vec3(t*v.x+e*v.y,0.);}
 else{Z=tap(p.xy/tile,L);gD+=w.z*vec3(Z.xy*2.-1.,0.);}
 vec2 a=X.xy*2.-1.,b=Y.xy*2.-1.;gD+=w.x*vec3(0.,a.y,a.x)+w.y*vec3(b.x,0.,b.y);gD*=nk;float t=(X.z*w.x+Y.z*w.y+Z.z*w.z)*2.-1.;c*=max(0.,1.+t*tk*1.4);ro=clamp(ro+t*rk*.6,.08,1.);if(k>20.5)c=max(c,vec3(.012));}`;
function partMaterial(near,hd){const m=hd?new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.2}):new THREE.MeshStandardMaterial();m.customProgramCacheKey=()=>'part3'+(hd?'h':'');m.onBeforeCompile=s=>{s.uniforms.uNear={value:near};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aCol,iB;attribute vec4 iA;attribute vec2 aMr,aTint;varying vec3 vCol,vP,vIA,vIB;varying vec2 vMr;varying float vSkin,vCode;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCol=aCol*aCol;vMr=aMr;vP=position;vIA=iA.rgb;vIB=iB;vSkin=iA.a;vCode=aTint.x*25.5;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol;varying vec2 vMr;uniform float uNear;'+CLOTH).replace('#include <map_fragment>','if(uNear>0.&&length(vViewPosition)<uNear*(.6+.4*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)))discard;vec3 pc=vCol;float pMe=vMr.x,pRo=vMr.y;if(vCode>.5&&vCode<12.6)cloth(pc,pMe,pRo);diffuseColor.rgb=pc;').replace('#include <roughnessmap_fragment>','float roughnessFactor=pRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=pMe;');
 if(hd){s.uniforms.tM=SURF;s.vertexShader=s.vertexShader.replace('varying vec3 vCol,','varying vec3 vN;varying float vAo;varying vec3 vCol,').replace('vCol=aCol*aCol;','vCol=aCol*aCol;vN=normal;vAo=aTint.y;');
  s.fragmentShader=s.fragmentShader.replace('void main() {',HD+'\nvoid main() {').replace('diffuseColor.rgb=pc;','gAo=vAo;surface(pc,pMe,pRo);diffuseColor.rgb=pc;').replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\nnormal=normalize(normal+normalMatrix*gD*.001);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=gCc*mix(.4,1.,gAo);material.clearcoatRoughness=gCr;').replace('#include <aomap_fragment>',AO)}};return m}
// the strip of grey tiles becomes a stack of small textures: relief x, relief y, tint
export async function surfaces(j,renderer){const im=await createImageBitmap(new Blob([bytes(j.img)],{type:'image/webp'}),{colorSpaceConversion:'none'}),S=im.width/3,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const out=new Uint8Array(S*S*4*j.n);for(let l=0;l<j.n;l++){const d=x.getImageData(0,l*S,S*3,S).data;for(let i=0;i<S;i++)for(let k=0;k<S;k++){const o=(l*S*S+i*S+k)*4;for(let q=0;q<3;q++)out[o+q]=d[(i*S*3+k+q*S)*4];out[o+3]=255}}
 const t=new THREE.DataArrayTexture(out,S,S,j.n);Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy()),needsUpdate:true});SURF.value=t}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4();
const AX=V(-Math.cos(73*Math.PI/180),Math.sin(73*Math.PI/180),0),HEAD=V(388,546,0);
const JERSEY={day:['#f2f2f0','#1d2f86'],miami:['#e84f8f','#2b9fe6'],silver:['#19b8b0','#e8ecee'],black:['#30333c','#e9eaec']};
const TEAMS=[['#e8452c','#ffd23c','#c8322b'],['#2457d6','#f4f4f4','#1b3fa8'],['#f2b705','#1c1c22','#e0a200'],['#2f9e4f','#f1f1ea','#227a3c'],['#7b3fc4','#ffb03a','#5b2b98']];
const lin=c=>new THREE.Color(c);
const LEG=[475,490],ARM=[325,300];

// One bike of either grade, with the showroom's paint and word marks. Used by the player in the race and on the choosing screen.
const SILVERY=[['#a4a8ae',0],['#c3c6ca',.45],['#8f9399',1]];
export class Bike{
 constructor(scene,parts,logoParts,svg,hd=false){this.svg=svg;this.scheme={value:0};this.foil={value:1};this.mat=partMaterial(0,hd);this.all=[];this.logos=[];const U={uScheme:this.scheme};
  const add=(g,m,on,grade,k)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.frustumCulled=false;o.userData={on,grade,k};scene.add(o);this.all.push(o);return o},paint=fork=>patch(new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.08}),fork,U),pf=paint(false);
  add(geom(parts.coat),pf,'body');add(geom(parts.coatf),paint(true),'steer');add(geom(parts.steer),this.mat,'steer');for(const g of['sl','pro'])if(parts[g])for(const k in parts[g])add(geom(parts[g][k]),k==='coat2'?pf:this.mat,k==='coat2'?'body':k,g);
  for(const n in logoParts){const m=add(geom(logoParts[n]),new THREE.MeshStandardMaterial({roughness:.42,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),n.startsWith('fork')?'steer':'body');m.name=n;m.castShadow=false;m.renderOrder=2;if(/^(giant|symbol)/.test(n))this.foilOn(m.material);this.logos.push(m)}this.shown=true;this.grade='sl'}
 foilOn(m){m.onBeforeCompile=s=>{s.uniforms.uFoil=this.foil;s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uFoil;
vec3 band(float t){t=fract(t)*7.;vec3 c[8];c[0]=vec3(.115,.115,.20);c[1]=vec3(.10,.17,.34);c[2]=vec3(.27,.46,.58);c[3]=vec3(.50,.60,.56);c[4]=vec3(.46,.33,.11);c[5]=vec3(.24,.10,.06);c[6]=vec3(.125,.10,.17);c[7]=c[0];int i=int(floor(t));float f=smoothstep(0.,1.,fract(t));for(int k=0;k<7;k++)if(k==i)return mix(c[k],c[k+1],f);return c[0];}`).replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
if(uFoil>.5){vec3 V=normalize(vViewPosition);diffuseColor.rgb=band(1.80-vMapUv.y*1.05-vMapUv.x*.12+dot(normal,V)*1.2+V.x*.7);roughnessFactor=.32;metalnessFactor=.2;}`)}}
 // colours: same word mark treatment as the showroom, the shape of the official files is never touched
 async paint(prod){this.prod=prod;this.grade=prod==='black'?'pro':'sl';this.scheme.value=['day','miami','silver','black'].indexOf(prod);this.foil.value=prod==='day'?1:0;this.img??={};for(const k of['giant','symbol','propel'])if(!this.img[k]){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(this.svg[k]);await im.decode();this.img[k]=im}
  if(this.prod!==prod)return;for(const m of this.logos){const[slot,n]=m.name.split('_'),im=this.img[slot.startsWith('fork')?'giant':slot],silver=prod==='silver'||prod==='black';m.userData.off=slot==='fork'||slot==='forklow'&&prod!=='miami'||slot==='propel'&&+n<2&&prod!=='day';if(m.userData.off)continue;
   const[aw,ah]=m.geometry.userData.size,W=aw>150?2048:512,H=Math.round(W*ah/aw),cv=document.createElement('canvas'),x=cv.getContext('2d');cv.width=W;cv.height=H;const iw=im.naturalWidth||1000,ih=im.naturalHeight||300,s=Math.min(W*.96/iw,H*.9/ih);x.drawImage(im,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);x.globalCompositeOperation='source-in';
   if(prod==='miami'){x.fillStyle='#e9e9ea';x.fillRect(0,0,W,H)}else if(silver){const f=x.createLinearGradient(0,0,0,H);SILVERY.forEach(([c,t])=>f.addColorStop(t,c));x.fillStyle=f;x.fillRect(0,0,W,H)}else if(slot==='propel'){x.fillStyle=+n<2?'#6b5f57':'#7f776f';x.fillRect(0,0,W,H)}
   const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;m.material.map?.dispose();m.material.map=t;m.material.metalness=silver?.45:0;m.material.needsUpdate=true}this.vis()}
 vis(on=this.shown){this.shown=on;for(const m of this.all){const u=m.userData;m.visible=on&&!u.off&&(!u.grade||u.grade===this.grade)}}
 place(P){for(const m of this.all){m.matrix.copy(P[m.userData.on]);m.matrixWorldNeedsUpdate=true}}
}
// matrices for a bike that stands still; turn = handlebar angle, crank = pedal angle
export function standing(P,turn=0,crank=0,spin=0){const root=M().makeScale(.001,.001,.001).multiply(M().makeTranslation(-MID,-FLOOR,0)),about=(x,y,r)=>M().makeTranslation(x,y,0).multiply(r).multiply(M().makeTranslation(-x,-y,0));P.body=root;P.steer=root.clone().multiply(about(HEAD.x,HEAD.y,M().makeRotationAxis(AX,-turn)));P.wf=P.steer.clone().multiply(about(FX,AY,M().makeRotationZ(-spin)));P.wr=root.clone().multiply(about(RX,AY,M().makeRotationZ(-spin)));P.crank=root.clone().multiply(M().makeRotationZ(-crank));return P}
export class Peloton{
 constructor(scene,data,count,logos){this.n=count;this.scene=scene;this.sets=[];this.mat=partMaterial(0);this.matFar=partMaterial(1.45);   // rivals melt away when they come between the camera and the player
  const B=data.bike,R=data.rider,N=count-1;
  const set=(geos,ids,mat)=>{const s={ids,mesh:{}};for(const[k,g,per,as]of geos){const c=ids.length*(per||1);g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(c*4),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(c*3),3));const m=new THREE.InstancedMesh(g,mat,c);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData={per:per||1,as:as||k};scene.add(m);s.mesh[k]=m}this.sets.push(s);return s};
  const human=r=>[['torso',geom(r.torso)],['head',geom(r.head)],['thigh',geom(r.thigh),2],['shin',geom(r.shin),2],['shoe',geom(r.shoe),2],['uarm',geom(r.uarm),2],['farm',geom(r.farm),2],['handR',half(geom(r.hands),1)],['handL',half(geom(r.hands),-1)]];
  this.bike=new Bike(scene,B.hi,B.logo,logos);this.me=set(human(R.hi),[0],this.mat);
  // rivals: one team colour with a band across the frame, painted by the same shader as the cloth
  const coat=(o,code)=>{const g=geom(o),n=o.n,t=new Uint8Array(n*2);for(let i=0;i<n;i++)t[i*2]=code;g.setAttribute('aCol',new THREE.BufferAttribute(new Uint8Array(n*3).fill(228),3,true));g.setAttribute('aMr',new THREE.BufferAttribute(new Uint8Array(n*2).fill(80),2,true));g.setAttribute('aTint',new THREE.BufferAttribute(t,2,true));return g};
  if(N>0){const b={...B.lo,...B.lo.sl};this.others=set([['body',geom(b.body)],['steer',geom(b.steer)],['wf',geom(b.wf)],['wr',geom(b.wr)],['crank',geom(b.crank)],['coat',coat(b.coat,110),1,'body'],['coat2',coat(b.coat2,110),1,'body'],['coatf',coat(b.coatf,120),1,'steer'],...human(R.lo)],Array.from({length:N},(_,i)=>i+1),this.matFar);
   const c=new THREE.Color();TEAMS.slice(0,N).forEach((t,i)=>{for(const k in this.others.mesh){const m=this.others.mesh[k],g=m.geometry,per=m.userData.per;for(let q=i*per;q<(i+1)*per;q++){c.set(k.startsWith('coat')?t[2]:t[0]);g.attributes.iA.setXYZW(q,c.r,c.g,c.b,[.1,.75,.25,.95,.45][i]);c.set(t[1]);g.attributes.iB.setXYZ(q,c.r,c.g,c.b)}}})}
  this.poses=Array.from({length:count},()=>({stand:0,cheer:0,parts:{}}))}
 async paint(prod){const c=new THREE.Color(),J=JERSEY[prod];for(const k in this.me.mesh){const m=this.me.mesh[k],g=m.geometry;for(let q=0;q<m.userData.per;q++){c.set(J[0]);g.attributes.iA.setXYZW(q,c.r,c.g,c.b,.12);c.set(J[1]);g.attributes.iB.setXYZ(q,c.r,c.g,c.b)}g.attributes.iA.needsUpdate=g.attributes.iB.needsUpdate=true}await this.bike.paint(prod)}
 // riders: list of {x,y,z,h,lean,steer,crank,wheel,v,sprint,pedal,grade}; slot 0 is always the player
 update(riders,dt,time){
  riders.forEach((r,i)=>this.pose(this.poses[i],r,dt,time+i*1.7));
  for(const s of this.sets){s.ids.forEach((id,j)=>{const p=this.poses[id];for(const k in s.mesh){const m=s.mesh[k],per=m.userData.per;if(per===1)m.setMatrixAt(j,p.parts[m.userData.as]);else{m.setMatrixAt(j*2,p.parts[k+'R']);m.setMatrixAt(j*2+1,p.parts[k+'L'])}}});for(const k in s.mesh)s.mesh[k].instanceMatrix.needsUpdate=true}
  this.bike.place(this.poses[0].parts)}
 firstPerson(on){if(this.fp===on)return;this.fp=on;for(const k of['torso','head','thigh','uarm'])this.me.mesh[k].visible=!on}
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
   const kn=bend(hp,an,LEG[0],LEG[1],V(1,.35,side*(.06+out)));bone(P['thigh'+k]??=M(),root,hp,kn,V(1,.2,side*out));bone(P['shin'+k]??=M(),root,kn,an,V(1,.2,side*out*.5));
   (P['shoe'+k]??=M()).copy(root).multiply(A.makeTranslation(an.x,an.y,an.z)).multiply(A.makeRotationX(sway)).multiply(A.makeRotationZ(pitch));
   const sh=V(322,1128,176*side).applyMatrix4(tor),wr=V(508,672,203*side).applyMatrix4(st).applyMatrix4(rock),ch=p.cheer;if(ch>.01){const up=V(250+30*Math.sin(time*9+side),1640+40*Math.sin(time*9),430*side).applyMatrix4(BODYUP);wr.lerp(up,ch)}const el=bend(sh,wr,ARM[0],ARM[1],V(-.75*(1-ch),-.35,side*(.55+s*.5)));
   const hm=P['hand'+k]??=M();if(ch<.01)hm.copy(P.steer);else{Q0.setFromRotationMatrix(A.copy(rock).multiply(st));Q1.setFromEuler(EU.set(side*-.35,0,1.5));Q0.slerp(Q1,ch);hm.compose(wr,Q0,ONE).multiply(A.makeTranslation(-508,-672,-203*side)).premultiply(root)}bone(P['uarm'+k]??=M(),root,sh,el,V(0,0,side));bone(P['farm'+k]??=M(),root,el,wr,V(0,0,side))}}
 dispose(){}
}
const BODYUP=M(),Q0=new THREE.Quaternion(),Q1=new THREE.Quaternion(),EU=new THREE.Euler(),ONE=V(1,1,1),A=M(),R0=M(),B0=M(),S0=M(),T0=M(),tmpX=V(),tmpY=V(),tmpZ=V(),ZZ=V(0,0,1);
// middle joint of two bones of fixed length between a and b, on the side that `pole` points to
function bend(a,b,l1,l2,pole){const d=b.clone().sub(a),D=Math.min(d.length(),l1+l2-1),u=d.normalize(),x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=pole.addScaledVector(u,-pole.dot(u)).normalize();return a.clone().addScaledVector(u,x).addScaledVector(n,h)}
function bone(m,root,a,b,front){const y=b.clone().sub(a).normalize(),x=front.addScaledVector(y,-front.dot(y)).normalize(),z=new THREE.Vector3().crossVectors(x,y);m.makeBasis(x,y,z).setPosition(a);m.premultiply(root)}
