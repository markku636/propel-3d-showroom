// What hazards.js puts on the road, drawn: small stones, bananas and the people who walk across.
import * as THREE from 'three';
import {geom} from './riders.js?v=01021229';
import {Trucks} from './trucks.js?v=01020640';
import {STONE} from './hazards.js?v=01020640';
const C=l=>l.map(h=>new THREE.Color(h)),BARE='#c99a7c';
// who they are: figure, height against the model, metres for two steps, swing of legs and arms, place of the head, then the colours of top, trousers or skirt, skin, hair, shoes, bag or stick, collar
export const WHO=[
 {f:'lady',h:.90,step:.92,leg:.25,arm:[.10,.20],head:[.092,-.062],c:C(['#000','#6f5a6b','#3c4048','#c79c82','#b9b7b2','#3a302c','#5b4230','#d9d3c8'])},
 {f:'man',h:1.03,step:1.40,leg:.39,arm:[.38,.38],head:[.010,0],c:C(['#000','#5f7788','#3a3f47',BARE,'#1c1a19','#d8d5cd','#2a2a2c','#4d6271'])},
 {f:'woman',h:.97,step:1.30,leg:.36,arm:[.34,.06],head:[.008,-.008],c:C(['#000','#b59a78','#2f3c50','#d3a98d','#2b1f1a','#e4e0d8','#6a4636','#e6e0d4'])},
 {f:'man',h:.99,step:1.36,leg:.38,arm:[.38,.38],head:[.010,0],c:C(['#000','#dcd7cb','#5f6a55','#b58465','#3a2c24','#3b3d41','#2a2a2c','#7c2f2b'])},
 {f:'woman',h:.95,step:1.26,leg:.36,arm:[.34,.06],head:[.008,-.008],c:C(['#000','#7f4a45','#22252b','#c99c80','#171412','#8b8d90','#c6b48f','#efe9dd'])}];
const WALK=`uniform float ph,sw;uniform vec4 gait;uniform vec2 knee;attribute vec3 aCol;
void turn(inout vec3 p,inout vec3 n,vec2 o,float a){float c=cos(a),s=sin(a);mat2 m=mat2(c,s,-s,c);p.xy=o+m*(p.xy-o);n.xy=m*n.xy;}
void walk(inout vec3 p,inout vec3 n){float l=floor(aCol.y*5.1+.5),y=p.y;
 if(l==3.){float f=ph+(p.z>0.?0.:3.14159);turn(p,n,vec2(.012,.50),-knee.x*sw*max(0.,sin(f+1.1))*smoothstep(.58,.42,y));turn(p,n,vec2(0.,.91),gait.x*sw*sin(f)*smoothstep(.99,.84,y));}
 else if(l==1.||l==2.){float w=smoothstep(1.42,1.22,y),a=(l==1.?-gait.y:gait.z)*sw*sin(ph);turn(p,n,vec2(gait.w,1.40),a*w);}
 p.y-=.91*(1.-cos(gait.x*sw*sin(ph)))*.9;}`;
const walking=(s,u)=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+WALK)};
class Figure{
 constructor(scene,any){const u=this.u={lit:{value:0},ph:{value:0},sw:{value:0},gait:{value:new THREE.Vector4()},knee:{value:new THREE.Vector2(.75,0)},pal:{value:WHO[0].c},hd:{value:new THREE.Vector2()}};
  const m=new THREE.MeshStandardMaterial({roughness:.82});m.customProgramCacheKey=()=>'walker1';m.onBeforeCompile=s=>{walking(s,u);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 pal[8];attribute vec2 aTint;varying vec3 vC,vPp;varying float vAo,vSk;').replace('#include <beginnormal_vertex>','vec3 wp=position,objectNormal=normal;walk(wp,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=wp;float ci=floor(aCol.x*8.5+.5);vC=pal[int(ci)];vSk=step(3.5,aCol.y*5.1)*step(2.5,ci)*step(ci,3.5);vAo=aTint.y;vPp=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec2 hd;uniform float lit;varying vec3 vC,vPp;varying float vAo,vSk;').replace('#include <color_fragment>',`vec3 sk=vC;
if(vSk>.5&&vPp.y-hd.y>1.53&&vPp.x-hd.x>.035){vec2 f=vec2(abs(vPp.z),vPp.y-hd.y);float aa=fwidth(vPp.y)*.7+.0008;
 float hollow=smoothstep(.030,.008,length((f-vec2(.032,1.660))*vec2(.8,1.15)));sk*=1.-.26*hollow;sk*=mix(vec3(1.),vec3(1.10,.86,.82),.5*smoothstep(.034,.006,length(f-vec2(.046,1.612))));
 float eye=1.-smoothstep(1.-aa/.008,1.+aa/.008,length((f-vec2(.031,1.657))/vec2(.0120,.0070)));sk=mix(sk,vec3(.035,.026,.022),eye*.92);
 float brow=(1.-smoothstep(.0030-aa*.5,.0030+aa,abs(f.y-1.679+abs(f.x-.030)*.18)))*step(.014,f.x)*step(f.x,.048);sk=mix(sk,sk*.35,brow*.75);
 float lip=1.-smoothstep(1.-aa/.006,1.+aa/.006,length((f-vec2(0.,1.584))/vec2(.021,.0060)));sk=mix(sk,sk*vec3(.78,.42,.40),lip*.8);}
diffuseColor.rgb=sk;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=sk*lit;').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAo;reflectedLight.directDiffuse*=mix(1.,vAo,.5);').replace('#include <dithering_fragment>','gl_FragColor.a=0.;')};
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.customProgramCacheKey=()=>'walkerd1';d.onBeforeCompile=s=>{walking(s,u);s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position,wn=vec3(0.,1.,0.);walk(transformed,wn);')};
  this.mesh=new THREE.Mesh(any,m);this.mesh.customDepthMaterial=d;this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.rotation.order='YXZ';scene.add(this.mesh);this.who=null}
 drop(scene){scene.remove(this.mesh);this.mesh.material.dispose();this.mesh.customDepthMaterial.dispose()}}
const noisy=n=>{const a=Math.sin(n*127.1+31.7)*43758.5453;return a-Math.floor(a)};
function pile(){const P=[],put=(r,x,z,k)=>{const g=new THREE.IcosahedronGeometry(r,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i)/r,b=p.getY(i)/r,c=p.getZ(i)/r,q=1+.16*Math.sin(a*3.1+k)*Math.cos(c*2.7+k*2)+.10*Math.sin(b*5+a*4+k*3);P.push(x+a*r*q*1.25,Math.max(0,r*.62+b*r*q*.95),z+c*r*q)}};put(.090,0,0,1);put(.050,.16,.06,4);put(.038,-.10,.14,7);put(.028,.08,-.14,9);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}
// one banana on its side: a bent, slightly five-sided tube that thins out into a stalk
function fruit(){const S=18,R=10,p=[],c=[],ix=[],peel=new THREE.Color('#d9b13a'),ripe=new THREE.Color('#a9852c'),tip=new THREE.Color('#3b2c1a'),q=new THREE.Color();for(let i=0;i<=S;i++){const t=i/S,a=(t-.5)*2.0,B=.17,x=B*Math.sin(a),z=B*(1-Math.cos(a))-.04,r=.034*Math.min(1,Math.sin(Math.PI*Math.min(1,t*.86+.05))**.55)*(t>.88?.62-(t-.88)*2.2:1);for(let j=0;j<R;j++){const w=j/R*6.2832,k=r*(1+.05*Math.cos(w*5));p.push(x+Math.sin(a)*-k*Math.cos(w)*1,.034+k*Math.sin(w),z+Math.cos(a)*k*Math.cos(w));q.copy(peel).lerp(ripe,.5+.5*Math.cos(w*5+1)>.8?.35:0).lerp(tip,t<.06||t>.965?.9:t>.86?.25:0);c.push(q.r,q.g,q.b)}}
 for(let i=0;i<S;i++)for(let j=0;j<R;j++){const a=i*R+j,b=i*R+(j+1)%R;ix.push(a,b,a+R,b,b+R,a+R)}for(let j=1;j<R-1;j++){ix.push(0,j+1,j);ix.push(S*R,S*R+j,S*R+j+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g}
export class Street{
 constructor(scene){this.scene=scene;this.O=new THREE.Object3D();this.figures=[];this.shapes={};
  const mk=(g,m)=>{m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.a=0.;')};const o=new THREE.InstancedMesh(g,m,16);o.count=0;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;scene.add(o);return o};
  this.stones=mk(pile(),new THREE.MeshStandardMaterial({color:0x8a8378,roughness:.95,emissive:0x24221f,emissiveIntensity:0}));this.fruit=mk(fruit(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,side:THREE.DoubleSide,emissive:0x3a2e0c,emissiveIntensity:0}));
  this.trucks=new Trucks(mk);
  this.figures.push(new Figure(scene,this.stones.geometry))}   // one from the start, so that its shader is ready with the others
 // the packed figures, as soon as they are here
 take(file,fine){if(this.file===file&&this.fine===fine)return;this.file=file;this.fine=fine;this.shapes={};for(const k in file){const g=geom(file[k][fine?'hi':'lo']);g.scale(.001,.001,.001).translate(0,.9,0);this.shapes[k]=g}for(const f of this.figures)f.who=null}
 frame(race,dt,t,night,people=true){this.trucks.frame(race,dt,night,people);const H=race.hazards,T=race.track,O=this.O,me=race.me,far=o=>Math.abs(H.gap(o.s,me));let a=0,b=0;
  if(H)for(const o of H.items){const gone=t-(o.back-20);if(o.back>t&&gone>.8||far(o)>150||a>15||b>15)continue;const fly=o.back>t?gone:0,q=T.at(o.s,o.d+(o.turn>3.14?1:-1)*fly*2.4);O.position.set(q.x+q.tx*fly*3,q.y+.012+Math.max(0,fly*2.2-fly*fly*3.1),q.z+q.tz*fly*3);O.rotation.set(fly*9,o.turn,fly*5);O.scale.setScalar(o.size*(o.kind===STONE?1.15:1.35)*(o.back>t?Math.max(.01,1-fly):1));O.updateMatrix();if(o.kind===STONE)this.stones.setMatrixAt(a++,O.matrix);else this.fruit.setMatrixAt(b++,O.matrix)}
  for(const m of[this.stones.material,this.fruit.material])m.emissiveIntensity=night?1:0;this.stones.count=a;this.fruit.count=b;this.stones.instanceMatrix.needsUpdate=this.fruit.instanceMatrix.needsUpdate=true;
  const near=people&&H&&this.file?H.walkers.filter(w=>far(w)<(T.long?220:170)).sort((x,y)=>far(x)-far(y)).slice(0,3):[];
  for(const f of this.figures)if(!near.includes(f.w)){f.w=null;f.mesh.visible=false}
  for(const w of near){let f=this.figures.find(q=>q.w===w);if(!f){f=this.figures.find(q=>!q.w);if(!f)this.figures.push(f=new Figure(this.scene,this.stones.geometry));f.w=w;f.sw=0;f.ry=null}
   const k=WHO[w.look],m=f.mesh;if(f.who!==k){f.who=k;m.geometry=this.shapes[k.f];f.u.pal.value=k.c;f.u.hd.value.set(...k.head);f.u.gait.value.set(k.leg,k.arm[0],k.arm[1],k.f==='lady'?.10:.01)}
   const q=T.at(w.s,w.d),dir=w.u>=2*H.edge/w.speed?-H.dir(w):H.dir(w),want=Math.atan2(-q.tx*dir,-q.tz*dir);   // across the road: to the right is (-tz, tx)
   if(f.ry===null)f.ry=want;let e=want-f.ry;e-=Math.round(e/6.28319)*6.28319;f.ry+=e*Math.min(1,dt*4);f.sw+=((w.walking?1:0)-f.sw)*Math.min(1,dt*7);
   m.visible=true;m.scale.setScalar(k.h);m.position.set(q.x,q.y+(Math.abs(w.d)>T.half+.4?-.01:.0),q.z);m.rotation.set(0,f.ry,0);f.u.ph.value=w.u*w.speed/k.step*6.28319;f.u.sw.value=f.sw;f.u.lit.value=night?.16:0}}
}
