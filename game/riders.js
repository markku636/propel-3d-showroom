// Bikes and riders: loads the light models, and poses every moving part each frame. The player gets the detailed bike with the real paint, the rivals share simpler ones.
import * as THREE from 'three';
import {patch} from './paint.js?v=12290305';
const RX=-Math.sqrt(405**2-69.5**2),FX=RX+980,AY=69.5,FLOOR=AY-339,MID=(RX+FX)/2;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function geom(o){const g=new THREE.BufferGeometry(),p=new Int16Array(bytes(o.p).buffer),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/20;g.setAttribute('position',new THREE.BufferAttribute(f,3));
 g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(bytes(o.o).buffer),3,true));const ix=bytes(o.i).buffer;g.setIndex(new THREE.BufferAttribute(o.b?new Uint32Array(ix):new Uint16Array(ix),1));
 if(o.c){g.setAttribute('aCol',new THREE.BufferAttribute(bytes(o.c),3,true));g.setAttribute('aMr',new THREE.BufferAttribute(bytes(o.m),2,true));g.setAttribute('aTint',new THREE.BufferAttribute(o.t?bytes(o.t):new Uint8Array(o.n*2),2,true))}
 if(o.u)g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(bytes(o.u).buffer),2,true));if(o.s)g.userData.size=o.s;return g}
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
function partMaterial(){const m=new THREE.MeshStandardMaterial();m.customProgramCacheKey=()=>'part2';m.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aCol,iB;attribute vec4 iA;attribute vec2 aMr,aTint;varying vec3 vCol,vP,vIA,vIB;varying vec2 vMr;varying float vSkin,vCode;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCol=aCol*aCol;vMr=aMr;vP=position;vIA=iA.rgb;vIB=iB;vSkin=iA.a;vCode=aTint.x*25.5;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol;varying vec2 vMr;'+CLOTH).replace('#include <map_fragment>','vec3 pc=vCol;float pMe=vMr.x,pRo=vMr.y;if(vCode>.5)cloth(pc,pMe,pRo);diffuseColor.rgb=pc;').replace('#include <roughnessmap_fragment>','float roughnessFactor=pRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=pMe;')};return m}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4();
const AX=V(-Math.cos(73*Math.PI/180),Math.sin(73*Math.PI/180),0),HEAD=V(388,546,0);
const JERSEY={day:['#f2f2f0','#1d2f86'],miami:['#e84f8f','#2b9fe6'],silver:['#19b8b0','#e8ecee']};
const TEAMS=[['#e8452c','#ffd23c','#c8322b'],['#2457d6','#f4f4f4','#1b3fa8'],['#f2b705','#1c1c22','#e0a200'],['#2f9e4f','#f1f1ea','#227a3c'],['#7b3fc4','#ffb03a','#5b2b98']];
const lin=c=>new THREE.Color(c);
const LEG=[475,490],ARM=[325,300];

export class Peloton{
 constructor(scene,data,count,logos,renderer){this.n=count;this.scene=scene;this.mat=partMaterial();this.sets=[];const B=data.bike,R=data.rider;this.renderer=renderer;
  const set=(geos,ids)=>{const s={ids,mesh:{}};for(const[k,g,per]of geos){const c=ids.length*(per||1),a=new Float32Array(c*4),b=new Float32Array(c*3);g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(b,3));const m=new THREE.InstancedMesh(g,this.mat,c);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);s.mesh[k]=m;m.userData.per=per||1}this.sets.push(s);return s};
  const human=r=>[['torso',geom(r.torso)],['head',geom(r.head)],['thigh',geom(r.thigh),2],['shin',geom(r.shin),2],['shoe',geom(r.shoe),2],['uarm',geom(r.uarm),2],['farm',geom(r.farm),2],['hands',geom(r.hands)]];
  const machine=b=>[['body',geom(b.body)],['steer',geom(b.steer)],['wf',geom(b.wf)],['wr',geom(b.wr)],['crank',geom(b.crank)]];
  this.me=set([...machine(B.hi),...human(R.hi)],[0]);if(count>1)this.others=set([...machine(B.lo),...human(R.lo)],Array.from({length:count-1},(_,i)=>i+1));
  // player's frame and fork with the showroom paint, plus the official word marks
  this.scheme={value:0};this.foil={value:1};const U={uScheme:this.scheme};const coat=(o,fork)=>{const m=new THREE.Mesh(geom(o),patch(new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.08}),fork,U));m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;m.frustumCulled=false;scene.add(m);return m};
  this.coats=[coat(B.hi.coat,false),coat(B.hi.coat2,false)];this.forkCoat=coat(B.hi.coatf,true);
  // rivals: one plain team colour that fades towards the tail
  if(this.others){for(const[k,o,at]of[['coat',B.lo.coat,'body'],['coat2',B.lo.coat2,'body'],['coatf',B.lo.coatf,'steer']]){const g=geom(o),n=o.n,c=new Uint8Array(n*3).fill(228),mr=new Uint8Array(n*2).fill(80),t=new Uint8Array(n*2);for(let i=0;i<n;i++)t[i*2]=at==='steer'?120:110;
    g.setAttribute('aCol',new THREE.BufferAttribute(c,3,true));g.setAttribute('aMr',new THREE.BufferAttribute(mr,2,true));g.setAttribute('aTint',new THREE.BufferAttribute(t,2,true));const N=count-1;g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(N*3),3));const m=new THREE.InstancedMesh(g,this.mat,N);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;scene.add(m);this.others.mesh[k]=m;m.userData.per=1;m.userData.as=at}
   const c=new THREE.Color();TEAMS.slice(0,count-1).forEach((t,i)=>{for(const k in this.others.mesh){const m=this.others.mesh[k],g=m.geometry,bike=k.startsWith('coat');for(let q=0;q<m.userData.per;q++){c.set(bike?t[2]:t[0]);g.attributes.iA.setXYZW(i*m.userData.per+q,c.r,c.g,c.b,[.1,.75,.25,.95,.45][i]);c.set(bike?t[1]:t[1]);g.attributes.iB.setXYZ(i*m.userData.per+q,c.r,c.g,c.b)}}})}
  this.logos=[];this.svg=logos;for(const n in B.logo){const g=geom(B.logo[n]),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({roughness:.42,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.name=n;m.matrixAutoUpdate=false;m.frustumCulled=false;if(/^(giant|symbol)/.test(n))this.foilOn(m.material);m.receiveShadow=true;m.renderOrder=2;scene.add(m);this.logos.push(m)}
  this.poses=Array.from({length:count},()=>({stand:0,sway:0,knee:0,look:0,body:M(),steer:M(),wf:M(),wr:M(),crank:M(),parts:{}}))}
 foilOn(m){m.onBeforeCompile=s=>{s.uniforms.uFoil=this.foil;s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uFoil;
vec3 band(float t){t=fract(t)*7.;vec3 c[8];c[0]=vec3(.115,.115,.20);c[1]=vec3(.10,.17,.34);c[2]=vec3(.27,.46,.58);c[3]=vec3(.50,.60,.56);c[4]=vec3(.46,.33,.11);c[5]=vec3(.24,.10,.06);c[6]=vec3(.125,.10,.17);c[7]=c[0];int i=int(floor(t));float f=smoothstep(0.,1.,fract(t));for(int k=0;k<7;k++)if(k==i)return mix(c[k],c[k+1],f);return c[0];}`).replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
if(uFoil>.5){vec3 V=normalize(vViewPosition);diffuseColor.rgb=band(1.80-vMapUv.y*1.05-vMapUv.x*.12+dot(normal,V)*1.2+V.x*.7);roughnessFactor=.32;metalnessFactor=.2;}`)}}
 // colours: same word mark treatment as the showroom, the shape of the official files is never touched
 async paint(prod){this.prod=prod;this.scheme.value=['day','miami','silver'].indexOf(prod);this.foil.value=prod==='day'?1:0;const c=new THREE.Color();for(const k in this.me.mesh){const m=this.me.mesh[k],g=m.geometry;for(let q=0;q<m.userData.per;q++){c.set(JERSEY[prod][0]);g.attributes.iA.setXYZW(q,c.r,c.g,c.b,.12);c.set(JERSEY[prod][1]);g.attributes.iB.setXYZ(q,c.r,c.g,c.b)}g.attributes.iA.needsUpdate=g.attributes.iB.needsUpdate=true}
  this.img??={};for(const k of['giant','symbol','propel'])if(!this.img[k]){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(this.svg[k]);await im.decode();this.img[k]=im}
  if(this.prod!==prod)return;for(const m of this.logos){const[slot,n]=m.name.split('_'),im=this.img[slot.startsWith('fork')?'giant':slot];m.visible=!(slot==='fork'||slot==='forklow'&&prod!=='miami'||slot==='propel'&&+n<2&&prod!=='day');if(!m.visible)continue;
   const[aw,ah]=m.geometry.userData.size,W=aw>150?1024:512,H=Math.round(W*ah/aw),cv=document.createElement('canvas'),x=cv.getContext('2d');cv.width=W;cv.height=H;const iw=im.naturalWidth||1000,ih=im.naturalHeight||300,s=Math.min(W*.96/iw,H*.9/ih);x.drawImage(im,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);x.globalCompositeOperation='source-in';
   if(prod==='miami'){x.fillStyle='#e9e9ea';x.fillRect(0,0,W,H)}else if(prod==='silver'){const f=x.createLinearGradient(0,0,0,H);[['#a4a8ae',0],['#c3c6ca',.45],['#8f9399',1]].forEach(([c,t])=>f.addColorStop(t,c));x.fillStyle=f;x.fillRect(0,0,W,H)}else if(slot==='propel'){x.fillStyle=+n<2?'#6b5f57':'#7f776f';x.fillRect(0,0,W,H)}
   const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;m.material.map?.dispose();m.material.map=t;m.material.metalness=prod==='silver'?.45:0;m.material.needsUpdate=true}}
 // riders: list of {x,y,z,h,lean,steer,crank,wheel,v,sprint,pedal,grade}; slot 0 is always the player
 update(riders,dt,time){
  riders.forEach((r,i)=>this.pose(this.poses[i],r,dt,time+i*1.7));
  for(const s of this.sets){s.ids.forEach((id,j)=>{const p=this.poses[id];for(const k in s.mesh){const m=s.mesh[k],per=m.userData.per;if(per===1)m.setMatrixAt(j,p.parts[m.userData.as||k]);else{m.setMatrixAt(j*2,p.parts[k+'R']);m.setMatrixAt(j*2+1,p.parts[k+'L'])}}});for(const k in s.mesh)s.mesh[k].instanceMatrix.needsUpdate=true}
  const p=this.poses[0].parts;for(const c of this.coats)c.matrix.copy(p.body),c.matrixWorldNeedsUpdate=true;this.forkCoat.matrix.copy(p.steer);this.forkCoat.matrixWorldNeedsUpdate=true;for(const l of this.logos){l.matrix.copy(l.name.startsWith('fork')?p.steer:p.body);l.matrixWorldNeedsUpdate=true}}
 firstPerson(on){if(this.fp===on)return;this.fp=on;for(const k of['torso','head','uarm'])this.me.mesh[k].visible=!on}
 show(on){for(const s of this.sets)for(const k in s.mesh)s.mesh[k].visible=on}
 pose(p,r,dt,time){const P=p.parts,ease=(k,to,rate)=>p[k]+=(to-p[k])*(1-Math.exp(-dt*rate)),TAU=Math.PI*2;
  ease('stand',r.sprint>.5&&r.v>3?1:0,5);const c=r.crank,right=V(170*Math.cos(c),-170*Math.sin(c),0),sway=p.stand*.115*Math.sin(c);p.sway=sway;
  // rider space: on the road, turned to the heading, leaning into the bend; the bike also rocks under a standing rider
  const root=R0.makeBasis(tmpX.set(Math.cos(r.h),0,Math.sin(r.h)),tmpY.set(0,1,0),tmpZ.set(-Math.sin(r.h),0,Math.cos(r.h)));root.setPosition(r.x,r.y,r.z);root.multiply(A.makeRotationZ(Math.atan(r.grade||0))).multiply(A.makeRotationX(r.lean)).multiply(A.makeScale(.001,.001,.001)).multiply(A.makeTranslation(-MID,-FLOOR,0));
  const rock=B0.makeTranslation(0,FLOOR,0).multiply(A.makeRotationX(sway)).multiply(A.makeTranslation(0,-FLOOR,0));
  const body=(P.body??=M()).multiplyMatrices(root,rock);const turn=-(r.barAngle??0);const st=S0.makeTranslation(HEAD.x,HEAD.y,0).multiply(A.makeRotationAxis(AX,turn)).multiply(A.makeTranslation(-HEAD.x,-HEAD.y,0));
  (P.steer??=M()).multiplyMatrices(body,st);const spin=-(r.wheel%TAU);(P.wf??=M()).copy(P.steer).multiply(A.makeTranslation(FX,AY,0)).multiply(A.makeRotationZ(spin)).multiply(A.makeTranslation(-FX,-AY,0));
  (P.wr??=M()).copy(body).multiply(A.makeTranslation(RX,AY,0)).multiply(A.makeRotationZ(spin)).multiply(A.makeTranslation(-RX,-AY,0));(P.crank??=M()).copy(body).multiply(A.makeRotationZ(-c));
  // body: seated and low, or up and forward when sprinting; breathes and rolls a little with the pedals
  const s=p.stand,bob=r.pedal?Math.sin(c*2)*(4+s*14):Math.sin(time*1.6)*2,tuck=(r.tuck||0),hip=V(-215,870,0),tor=T0.makeTranslation(hip.x+s*150,hip.y+s*62+bob,s*14*Math.sin(c)).multiply(A.makeRotationZ(-.04+s*.03-tuck*.10+(r.up||0)*.55)).multiply(A.makeRotationX(-.03*Math.sin(c)*(r.pedal?1:0))).multiply(A.makeTranslation(-hip.x,-hip.y,0));
  (P.torso??=M()).multiplyMatrices(root,tor);(P.head??=M()).copy(P.torso).multiply(A.makeTranslation(420,1205,0)).multiply(A.makeRotationY(-(r.look||0))).multiply(A.makeRotationZ(.10-s*.03+tuck*.12-(r.up||0)*.5)).multiply(A.makeRotationX(-r.lean*.55)).multiply(A.makeTranslation(-420,-1205,0));(P.hands??=M()).copy(P.steer);
  // legs and arms: two straight bones each, bent so that they reach the pedal or the hood
  for(const[side,k]of[[1,'R'],[-1,'L']]){const pe=V(right.x*side,right.y*side,128*side),phase=c+(side>0?0:Math.PI),pitch=-.16-.20*Math.sin(phase-.5);
   const an=V(-118,112,0).applyAxisAngle(ZZ,pitch).add(pe).applyMatrix4(rock),hp=V(-205,865,88*side).applyMatrix4(tor);const out=Math.max(0,(side>0?r.lean:-r.lean)-.28)*(r.pedal?0:1.9);
   const kn=bend(hp,an,LEG[0],LEG[1],V(1,.35,side*(.06+out)));bone(P['thigh'+k]??=M(),root,hp,kn,V(1,.2,side*out));bone(P['shin'+k]??=M(),root,kn,an,V(1,.2,side*out*.5));
   (P['shoe'+k]??=M()).copy(root).multiply(A.makeTranslation(an.x,an.y,an.z)).multiply(A.makeRotationX(sway)).multiply(A.makeRotationZ(pitch));
   const sh=V(322,1128,176*side).applyMatrix4(tor),wr=V(508,672,203*side).applyMatrix4(st).applyMatrix4(rock),el=bend(sh,wr,ARM[0],ARM[1],V(-.75,-.35,side*(.55+s*.5)));bone(P['uarm'+k]??=M(),root,sh,el,V(0,0,side));bone(P['farm'+k]??=M(),root,el,wr,V(0,0,side))}}
 dispose(){}
}
const A=M(),R0=M(),B0=M(),S0=M(),T0=M(),tmpX=V(),tmpY=V(),tmpZ=V(),ZZ=V(0,0,1);
// middle joint of two bones of fixed length between a and b, on the side that `pole` points to
function bend(a,b,l1,l2,pole){const d=b.clone().sub(a),D=Math.min(d.length(),l1+l2-1),u=d.normalize(),x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=pole.addScaledVector(u,-pole.dot(u)).normalize();return a.clone().addScaledVector(u,x).addScaledVector(n,h)}
function bone(m,root,a,b,front){const y=b.clone().sub(a).normalize(),x=front.addScaledVector(y,-front.dot(y)).normalize(),z=new THREE.Vector3().crossVectors(x,y);m.makeBasis(x,y,z).setPosition(a);m.premultiply(root)}
