// The seal in the top hat, the author's own mascot, as a rider: its shapes come from seal.json (made by rider-src/seal.mjs), its movement from the rider's, with a plumper body and shorter limbs.
import * as THREE from 'three';
export const LEG=[410,410],ARM=[238,232];
const V=(x,y,z)=>new THREE.Vector3(x,y,z),M=()=>new THREE.Matrix4(),A=M(),T0=M(),L0=M(),R1=M(),X=V(),Y=V(),Z=V(),P0=V(),P1=V(),P2=V(),Q0=new THREE.Quaternion(),ONE=V(1,1,1),NONE=M().makeScale(0,0,0),BIG=M().makeScale(1.42,1.42,1.42),ZZ=V(0,0,1),near=(a,b,t)=>a+(b-a)*t;
// where a helmet made for a person sits on the seal's wide head
export const FIT=M().makeTranslation(396,1346,0).multiply(M().makeScale(1.13,1.22,2.02)).multiply(M().makeTranslation(-444,-1311,0));
export const PARTS=['body','head','leg','arm','foot','paw'];
// the bend of a knee or an elbow, for the picture and for its shadow. iK: how far, how far down the limb, and how much of its length the limb has
const BEND=['#ifdef SEAL\nfloat by=position.y*iK.z,bj=iK.y*iK.z,bw=iK.x*smoothstep(bj-95.*iK.z,bj+95.*iK.z,by),bc=cos(bw),bs=sin(bw);\n#endif\n','objectNormal.xy=vec2(objectNormal.x*bc-objectNormal.y*bs,objectNormal.x*bs+objectNormal.y*bc);','{vec2 q=vec2(position.x,by-bj);transformed.xy=vec2(q.x*bc-q.y*bs,q.x*bs+q.y*bc+bj);}{float tc=aTint.x*25.5;if(iB.x<-.5&&tc>.5&&tc<3.5||(iK.y<-1.5e4?tc>3.5&&tc<4.5:tc>4.5))transformed=vec3(330.,1236.,0.);}'];
export function bends(s,picture=true){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 iK;'+(picture?'':'attribute vec3 iB;attribute vec2 aTint;')).replace('#include <begin_vertex>',(picture?'':BEND[0].replace(/#.*\n/g,''))+'#include <begin_vertex>\n'+BEND[2]);if(picture)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',BEND[0].replace(/#.*\n/g,'')+'#include <beginnormal_vertex>\n'+BEND[1])}
const depth=()=>{const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.customProgramCacheKey=()=>'seald';m.onBeforeCompile=s=>bends(s,false);return m};
// meshes for some riders. geom unpacks a shape, mat is the material, shades: what tells the shader which rider it is drawing
export function seals(scene,geom,shapes,n,mat,shades=[]){const mesh={},dm=depth();for(const k of PARTS){const g=geom(shapes[k]),per=k==='body'||k==='head'?1:2,c=n*per,a=new Float32Array(c*4),b=new Float32Array(c*3),j=new Float32Array(c*3).fill(1);for(let i=0;i<c;i++){a[i*4+3]=shades[Math.floor(i/per)]??0;j[i*3]=0;j[i*3+1]=k==='leg'?LEG[0]:k==='arm'?ARM[0]:-1e4}
  g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(b,3));g.setAttribute('iK',new THREE.InstancedBufferAttribute(j,3));const m=new THREE.InstancedMesh(g,mat,c);m.customDepthMaterial=dm;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.visible=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData={per,seal:true,own:mat};scene.add(m);mesh[k]=m}
 return mesh}
const C=new THREE.Color();
// colours of the top hat, or null for none: then it shrinks to a point inside the head. The jersey has the same two colours (wear)
export function hat(mesh,i,h,wear=h){const put=(m,k)=>{const{iA,iB}=m.geometry.attributes;C.set(wear[0]);iA.setXYZ(k,C.r,C.g,C.b);C.set(wear[1]);iB.setXYZ(k,C.r,C.g,C.b);iA.needsUpdate=iB.needsUpdate=true};put(mesh.head,i);if(!h)mesh.head.geometry.attributes.iB.setXYZ(i,-1,0,0);put(mesh.body,i);put(mesh.arm,i*2);put(mesh.arm,i*2+1)}
// puts the seals among some riders in place; everyone else's place stays empty
export function settle(mesh,poses,is){let any=false;poses.forEach((p,j)=>{const on=!!p?.seal&&is(j);any||=on;for(const k in mesh){const m=mesh[k];if(m.userData.per===1){m.setMatrixAt(j,on?p.seal[k]:NONE);if(k==='head'&&on){const q=m.geometry.attributes.iK,v=p.sealSmile?-2e4:-1e4;if(q.array[j*3+1]!==v){q.array[j*3+1]=v;q.needsUpdate=true}}}else{m.setMatrixAt(j*2,on?p.seal[k+'R']:NONE);m.setMatrixAt(j*2+1,on?p.seal[k+'L']:NONE);if(on&&(k==='leg'||k==='arm')){const q=m.geometry.attributes.iK;['R','L'].forEach((n,i)=>{const[b,z]=p.sealBend[k+n];q.array[j*6+i*3]=b;q.array[j*6+i*3+2]=z});q.needsUpdate=true}}}});for(const k in mesh){mesh[k].visible=any&&!mesh[k].hide;mesh[k].instanceMatrix.needsUpdate=true}return any}
// a limb from a to b. It stretches a little when it has to, and k makes it shorter for standing up
function limb(m,root,a,b,[l1,l2],pole,k=1){const d=P0.copy(b).sub(a),D=d.length(),s=Math.max(k,D/(l1+l2)*1.002);l1*=s;l2*=s;const u=d.divideScalar(D),x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=pole.addScaledVector(u,-pole.dot(u)).normalize();Y.copy(u).multiplyScalar(x).addScaledVector(n,h).normalize();X.copy(n).addScaledVector(Y,-n.dot(Y)).normalize();
 P2.copy(a).addScaledVector(Y,l1);m.makeBasis(X,Y,Z.crossVectors(X,Y)).setPosition(a);m.premultiply(root);return[Math.acos(Math.max(-1,Math.min(1,(D*D-l1*l1-l2*l2)/(2*l1*l2)))),s]}
const of=(p,k)=>p.seal[k]??=M();
// a flipper that goes on from the forearm; its back looks to the outside
const reach=(m,root,wr,out)=>{const fx=X.copy(wr).sub(P2).normalize(),fy=Y.copy(out).addScaledVector(fx,-fx.dot(out)).normalize();m.makeBasis(fx,fy,Z.crossVectors(fx,fy)).setPosition(wr).premultiply(root)};
// after human.js has moved the bike and worked out what the rider is doing (p), this puts a seal in the rider's place
export function pose(p,r,time,FLOOR,own=false){const S=p.seal??={},B=p.sealBend??={},root=p.root,wink=time%4.3;
 // big round eyes; they close with a smile when it cheers or has won, and for a moment every few seconds
 p.sealSmile=r.feet===1||p.cheer>.4||wink<.12||wink>.34&&wink<.43&&time%12.9<4.3;
 if(r.feet){const t=r.since,n=r.feet,up=Math.min(1,Math.max(0,(t-.5-n*.22)/.7)),u=up*up*(3-2*up),hop=Math.abs(Math.sin(time*(n===1?4.2:3)+n))*(n===1?46:16)*u,side0=Math.sin(time*2.1+n)*.045,pitch=.80;
  const tor=T0.makeTranslation(-40,372+hop,0).multiply(A.makeRotationX(side0)).multiply(A.makeRotationZ(pitch)).multiply(A.makeTranslation(130,-815,0));of(p,'body').multiplyMatrices(root,tor);
  const turn=(n===1?.10:n===2?-.22:.22)*Math.sin(time*.55+n);of(p,'head').copy(S.body).multiply(A.makeTranslation(330,1110,0)).multiply(A.makeRotationZ(-pitch*.93)).multiply(A.makeRotationY(-turn)).multiply(A.makeRotationX(-side0*2)).multiply(BIG).multiply(A.makeTranslation(-330,-1110,0));
  for(const[side,s]of[[1,'R'],[-1,'L']]){const an=V(-20,112+hop*.8,116*side),hp=V(-120,800,92*side).applyMatrix4(tor);B['leg'+s]=limb(of(p,'leg'+s),root,hp,an,LEG,V(1,0,side*.5),.42);of(p,'foot'+s).copy(root).multiply(A.makeTranslation(an.x,an.y,an.z)).multiply(A.makeRotationY(-side*.5)).multiply(A.makeRotationZ(-hop*.006));
   const sh=V(235,985,150*side).applyMatrix4(tor),high=n===1||side===(n===2?1:-1),w=time*(n===2?6.5:5)+side*.4,wr=V(120,620,360*side);if(high)wr.lerp(n===1?P1.set(100,1130+40*Math.abs(Math.sin(w)),400*side):P1.set(130,1060+(n===3?50*Math.abs(Math.sin(w)):0),(400+(n===2?60*Math.sin(w):0))*side),u);
   B['arm'+s]=limb(of(p,'arm'+s),root,sh,wr,ARM,V(-.5,-.3,side*.8),.70);reach(of(p,'paw'+s),root,wr,V(-.3,.3,side))}return}
 const c=r.crank+p.turn,s=p.stand,ch=p.cheer,re=p.rest,beat=Math.sin(c),work=r.pedal?1:0,tuck=r.tuck||0,bend=Math.max(-1,Math.min(1,r.lean/.6))*(1-s);
 // the body: as low as it gets at speed, up and rocking in a sprint. It sways from side to side with every push, because the legs are short
 const bob=work*Math.sin(c*2)*(5+s*16)+(1-work)*Math.sin(time*1.6)*2,pitch=-.03-.06*p.low-tuck*.07-s*.09+re*.30+ch*.55,tor=T0.makeTranslation(-165+s*105+re*150,785+s*46-re*92+bob,s*24*beat+bend*18-re*10).multiply(A.makeRotationZ(pitch)).multiply(A.makeRotationY(-.05*beat*work*(1+s)-bend*.07)).multiply(A.makeRotationX(-.055*beat*work+bend*.10)).multiply(A.makeTranslation(165,-830,0));
 of(p,'body').multiplyMatrices(root,tor);of(p,'head').copy(S.body).multiply(A.makeTranslation(320,1110,0)).multiply(A.makeRotationY(-(r.look||0)-bend*.14)).multiply(A.makeRotationZ(-pitch*(1-ch*.3)*.9+.03+.012*work*Math.sin(c*2+.6)-s*.08)).multiply(A.makeRotationX(-r.lean*.62-bend*.08+.045*beat*work)).multiply(BIG).multiply(A.makeTranslation(-320,-1110,0));
 const rock=L0.makeTranslation(0,FLOOR,0).multiply(A.makeRotationX(p.sway)).multiply(A.makeTranslation(0,-FLOOR,0)),bar=R1.copy(root).invert().multiply(p.parts.steer);
 for(const[side,n]of[[1,'R'],[-1,'L']]){const pe=V(170*Math.cos(c)*side,-170*beat*side,143*side),phase=c+(side>0?0:Math.PI),down=side<0?re:0;let heel=-.10-.20*Math.sin(phase-.5);
  const an=V(-84,139,0).applyAxisAngle(ZZ,heel).add(pe).applyMatrix4(rock);if(down>.001){an.lerp(P1.set(95,FLOOR+113,-235),down);heel*=1-down}
  const hp=V(-105,790,110*side).applyMatrix4(tor),knee=Math.max(0,(side>0?r.lean:-r.lean)-.22)*(r.pedal?.3:2.4);
  B['leg'+n]=limb(of(p,'leg'+n),root,hp,an,LEG,V(1,.35,side*(.30+knee+s*.10+down*.1)));of(p,'foot'+n).copy(root).multiply(A.makeTranslation(an.x,an.y,an.z)).multiply(A.makeRotationX(p.sway*(1-down))).multiply(A.makeRotationY(-side*(.10+down*.18))).multiply(A.makeRotationZ(heel));
  const sh=own?V(120,905,236*side).applyMatrix4(rock):V(225,968,158*side).applyMatrix4(tor),hold=ch*(p.way===2&&side<0?0:1),wr=V(478,662,190*side).applyMatrix4(bar);
  if(hold>.002){const w=time*8+side*.4,pump=Math.sin(w);wr.lerp(p.way===0?P1.set(290+20*pump,1330+50*Math.abs(pump),440*side):p.way===1?P1.set(230+14*pump,1130+36*Math.sin(w*.5),520*side):P1.set(430,1310+90*pump,400),hold)}
  B['arm'+n]=limb(of(p,'arm'+n),root,sh,wr,ARM,own?V(-.2,-.5,side*.9):V(-.6*(1-hold)-s*.1,-.5,side*(.55+s*.5+hold*.4)),1-.32*hold);
  const paw=of(p,'paw'+n);if(hold<.5)paw.multiplyMatrices(root,bar).multiply(A.makeTranslation(478,662,190*side)).multiply(A.makeRotationY(side*.10)).multiply(A.makeRotationX(side*.16));else reach(paw,root,wr,V(-.35,.2,side))}}
