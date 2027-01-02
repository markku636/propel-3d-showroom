// Three more hats for the seal, presents for route stamps: a straw hat, a ring of flowers and a small crown. All are built here from simple shapes, in the measures of the seal's head (mm), and sit where its top hat sits.
import * as THREE from 'three';
import {GIFTS} from './kits.js?v=01021437';
export const GIFT=GIFTS.map(g=>g.key);
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=new THREE.Color(),hash=(i,k)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s)};
// where the top hat has its middle, and how it leans: a little back and a little to one side
const SEAT=new THREE.Matrix4().makeTranslation(366,1371,0).multiply(new THREE.Matrix4().makeRotationX(.10)).multiply(new THREE.Matrix4().makeRotationZ(.14));
class Build{
 constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.t=[];this.i=[]}
 // one shape in one colour: how metallic, how rough, code 2 = the second colour of the jersey, tone(x,y,z) makes it lighter or darker from place to place
 add(g,at,colour,{metal=0,rough=.7,code=0,tone}={}){if(!g.index){const k=[];for(let i=0;i<g.attributes.position.count;i++)k.push(i);g.setIndex(k)}const b=this.p.length/3,P=g.attributes.position,N=g.attributes.normal,v=V(),nm=new THREE.Matrix3().getNormalMatrix(at),flip=at.determinant()<0;C.set(colour);
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const f=tone?tone(v.x,v.y,v.z):1;this.c.push(...[C.r,C.g,C.b].map(q=>Math.sqrt(Math.min(1,q*f))));v.applyMatrix4(at);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.m.push(metal,rough);this.t.push(code/25.5,1)}
  const I=g.index.array;for(let i=0;i<I.length;i+=3)this.i.push(b+I[i],b+I[i+(flip?2:1)],b+I[i+(flip?1:2)]);g.dispose();return this}
 get geometry(){const g=new THREE.BufferGeometry(),set=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));set('position',this.p,3);set('normal',this.n,3);set('aCol',this.c,3);set('aMr',this.m,2);set('aTint',this.t,2);g.setIndex(this.i);return g}}
const turned=(l,n)=>new THREE.LatheGeometry(l.map(([r,y])=>new THREE.Vector2(r,y)),n);
const MAKE={
 straw(hd){const b=new Build(),n=hd?56:28,wave=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x),k=Math.max(0,(r-122)/110);p.setY(i,p.getY(i)+k*k*(9*Math.sin(a*3+.6)+14*Math.abs(Math.sin(a))-10));p.setX(i,x*1.03)}g.computeVertexNormals();return g};
  // rings of plaited straw: lighter and darker by turns
  const plait=(x,y,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x);return .82+.20*Math.sin(r*.42+y*.38)+.10*Math.sin(a*26+Math.floor(r/15+y/15)*2.1)};
  const crown=[[126,-14],[125,14],[122,40],[117,64],[108,84],[92,99],[68,108],[36,112],[.5,112]],rim=[[126,-10],[150,-9],[176,-11],[204,-15],[226,-19],[230,-15],[227,-11],[204,-7],[176,-3],[150,-1],[124,0]];
  const thick=l=>hd?l.flatMap((q,i)=>i?[1,2,3,4].map(t=>[0,1].map(k=>l[i-1][k]+(q[k]-l[i-1][k])*t/4)):[q]):l;
  return b.add(wave(turned(thick(crown),n)),SEAT,'#d9bd84',{rough:.9,tone:plait}).add(wave(turned(thick(rim),n)),SEAT,'#d9bd84',{rough:.9,tone:plait}).add(wave(turned([[129.5,3],[131,6],[129.6,26],[127.5,29],[124,29]],n)),SEAT,'#2fb56c',{rough:.55,code:2}).geometry},
 wreath(hd){const b=new Build(),ring=(a,up=0,out=0)=>V((140+out)*Math.cos(a),up,(158+out)*Math.sin(a)),seat=SEAT.clone().multiply(new THREE.Matrix4().makeTranslation(26,-34,0)),I=new THREE.Matrix4(),q=new THREE.Quaternion(),E=new THREE.Euler();
  const stem=new THREE.TorusGeometry(1,.05,5,hd?40:22);stem.rotateX(Math.PI/2);b.add(stem,seat.clone().multiply(I.makeScale(140,120,158)),'#5d6f45',{rough:.9});
  // a leaf is a long flat drop with a fold down the middle
  const leaf=()=>{const g=new THREE.BufferGeometry(),p=[],ix=[],N=5;for(let i=0;i<=N;i++){const t=i/N,w=.34*Math.sin(Math.PI*Math.pow(t,.8));p.push(t,.10*Math.sin(t*3.1),-w, t,.10*Math.sin(t*3.1)-.07*(w>.01),0, t,.10*Math.sin(t*3.1),w)}for(let i=0;i<N;i++)for(let j=0;j<2;j++){const a=i*3+j;ix.push(a,a+1,a+3,a+1,a+4,a+3, a,a+3,a+1,a+1,a+3,a+4)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix.filter((_,i)=>i%12<6));g.computeVertexNormals();return g};
  const M=hd?64:30;for(let i=0;i<M;i++){const a=i/M*Math.PI*2+.1*hash(i,1),way=i%2?1:-1,s=50+22*hash(i,2),o=ring(a,2+6*hash(i,3),0);q.setFromEuler(E.set((hash(i,5)-.5)*.5,-a-way*(1.05+.35*hash(i,4)),.35+.35*hash(i,6),'YXZ'));b.add(leaf(),seat.clone().multiply(new THREE.Matrix4().compose(o,q,V(s,s,s))),['#5f8149','#4b6c40','#789459'][i%3],{rough:.75})}
  // flowers: five petals round a button, in quiet colours
  const INK=['#f3ece0','#e3b3b4','#e9d08c','#c9bfe0'],F=hd?11:9;for(let i=0;i<F;i++){const a=i/F*Math.PI*2+.28*(hash(i,11)-.5),s=(i%3?25:33)*(1+.15*hash(i,12)),o=ring(a,15+4*hash(i,13),13),f=new THREE.Matrix4().makeTranslation(o.x,o.y,o.z).multiply(I.makeRotationY(-a).clone()).multiply(new THREE.Matrix4().makeRotationZ(-.95)).multiply(new THREE.Matrix4().makeRotationY(hash(i,14)*3));
   for(let k=0;k<5;k++){const g=new THREE.SphereGeometry(1,hd?9:6,hd?6:4);b.add(g,seat.clone().multiply(f).multiply(new THREE.Matrix4().makeRotationY(k*1.2566)).multiply(new THREE.Matrix4().makeTranslation(s*.72,0,0)).multiply(new THREE.Matrix4().makeRotationZ(.22)).multiply(new THREE.Matrix4().makeScale(s*.60,s*.17,s*.46)),INK[i%4],{rough:.7,tone:x=>.78+.22*(x+1)/2})}
   b.add(new THREE.SphereGeometry(1,hd?8:6,5),seat.clone().multiply(f).multiply(new THREE.Matrix4().makeTranslation(0,s*.10,0)).multiply(new THREE.Matrix4().makeScale(s*.27,s*.20,s*.27)),i%4===2?'#a9743f':'#d9ab4e',{rough:.8})}
  return b.geometry},
 crown(hd){const b=new Build(),gold='#d8b25c',G={metal:.9,rough:.30},n=8,S=hd?12:6,N=n*S,R=103,p=[],ix=[];
  // the band rises to eight points; inside and outside are two walls joined at the top
  for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,t=i%S/S,tip=Math.pow(Math.abs(1-2*t),1.25),h=44+50*tip,c=Math.cos(a),s=Math.sin(a),o=1+.13*tip;for(const[r,y]of[[R-7,-16],[R,-16],[R+1,18],[(R+2)*o,h],[(R+2)*o-5,h],[R-6,18]])p.push(r*c,y,r*s)}
  for(let i=0;i<N;i++)for(let j=0;j<6;j++){const a=i*6+j,c=i*6+(j+1)%6;ix.push(a,c,a+6,c,c+6,a+6)}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g=g.toNonIndexed();g.computeVertexNormals();{const P=g.attributes.position,q=g.attributes.normal,m=new Map(),key=i=>[P.getX(i),P.getY(i),P.getZ(i)].map(v=>v.toFixed(1)).join();
   // smooth round the head, sharp at the edges
   for(let i=0;i<P.count;i++){const k=key(i);(m.get(k)||m.set(k,[]).get(k)).push(i)}const f=Float32Array.from(q.array);for(const l of m.values())for(const i of l){const v=V(),w=V().fromArray(f,i*3);for(const j of l){const u=V().fromArray(f,j*3);if(u.dot(w)>.6)v.add(u)}v.normalize();q.setXYZ(i,v.x,v.y,v.z)}}
  const seat=SEAT.clone().multiply(new THREE.Matrix4().makeTranslation(4,-9,0)).multiply(new THREE.Matrix4().makeScale(1.10,1,1.14));b.add(g,seat,gold,G);for(const y of[-14,14]){const t=new THREE.TorusGeometry(R+1,4.2,hd?8:5,hd?56:28);t.rotateX(Math.PI/2);b.add(t,seat.clone().multiply(new THREE.Matrix4().makeTranslation(0,y,0)),gold,G)}
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),at=(r,y,k)=>seat.clone().multiply(new THREE.Matrix4().makeTranslation(r*c,y,r*s)).multiply(new THREE.Matrix4().makeRotationY(-a)).multiply(new THREE.Matrix4().makeScale(...k));b.add(new THREE.SphereGeometry(1,hd?14:8,hd?10:6),at((R+2)*1.13-2,99,[10,10,10]),gold,G);b.add(new THREE.SphereGeometry(1,hd?12:7,hd?8:5),at(R+2,0,[5,8.500,i%2?8.500:12]),'#2fb56c',{metal:.1,rough:.16,code:2})}
  return b.geometry}};
export const hatShape=(k,hd=true)=>MAKE[k](hd);
