// Small lorries that come the other way now and then, for the scenery: they count for nothing in the race. They keep to the far edge of the road, pull over and slow down while riders pass, and wait for people who cross.
// Where the road is kept empty for the sake of fairness (time trials, challenges, workouts) none come. Each player meets their own: when one comes is not part of the race that friends share.
import * as THREE from 'three';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,LONG=6.1,WIDE=2.0,FAR=230,GONE=-60;   // metres: its size, where it appears ahead of the rider and where it is taken away behind
const CRUISE=11,CREEP=4;
export class Traffic{
 constructor(race,rand=Math.random){this.race=race;this.rand=rand;this.wait=9+rand()*8;this.one=null}
 // metres ahead of this rider, in the direction they ride
 gap(s,r){const L=this.race.track.L,q=s-r.s;return q-Math.round(q/L)*L}
 get shoulder(){return this.race.track.wall-.2-WIDE/2}
 step(dt){const R=this.race,T=R.track,me=R.me;if(R.phase!=='race'||me.done||dt<=0)return;
  if(!this.one){this.wait-=dt;if(this.wait>0)return;const s=me.s+FAR;if(me.s<80||s>T.L-90){this.wait=1;return}   // never through the start, where the people stand
   this.one={s,v:CRUISE,d:-(T.half-WIDE/2-.25),look:Math.floor(this.rand()*3),on:0,slow:0}}
  const o=this.one;let want=CRUISE,over=false;o.on+=dt;
  for(const r of R.riders){if(r.out||r.done)continue;const q=-this.gap(o.s,r);if(q<6&&q>-60){over=true;want=CREEP}}   // q: how far the rider has gone past it
  // it stops for people who walk, and for those about to; where somebody stands at the edge it stays off the shoulder
  for(const w of R.hazards?.walkers||[]){let q=o.s-w.s;q-=Math.round(q/T.L)*T.L;if(q>26||q<-12)continue;if(!w.walking&&w.d<0)over=false;
   const next=w.t0+(w.u<2*R.hazards.edge/w.speed?w.cyc:w.cyc+1)*w.every;if(q>LONG/2+.5&&(w.walking||Math.abs(w.d)<T.half||next-R.now<4.5))want=Math.min(want,Math.sqrt(Math.max(0,2*4*(q-LONG/2-3))))}
  o.slow=want<o.v-.05;o.v+=clamp(want-o.v,-7*dt,2.5*dt);if(want<.05&&o.v<.05)o.v=0;const d=-(over?this.shoulder:T.half-WIDE/2-.25);o.d+=clamp(d-o.d,-1.4*dt,1.4*dt);o.s=((o.s-o.v*dt)%T.L+T.L)%T.L;
  if(this.gap(o.s,me)<GONE||this.gap(o.s,me)>FAR+60){this.one=null;this.wait=16+this.rand()*20;return}
  // nobody rides into it: who rides on the shoulder on its side is led back onto the road in good time
  for(const r of R.riders){if(r.net||r.out||r.done)continue;const q=this.gap(o.s,r),edge=o.d+WIDE/2+.55;if(q>24||q<-LONG/2-1||r.d>edge)continue;const near=q<LONG/2+1.5?1:clamp(1-(q-LONG/2)/22,.15,1),mv=Math.min(edge-r.d,(1.2+5*near)*dt);if(r.player){const a=T.at(r.s,0);r.x-=a.tz*mv;r.z+=a.tx*mv;R.locate(r)}else r.d+=mv}}}

// ---- what they look like: a box lorry in two colours and a small blue pickup with crates of greens, as they drive on roads in Taiwan. No names on them. x forward, y up, z to the right
function shapes(look){const P=[],C=[],LP=[],LC=[],add=(g,c,lamp)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,q=new THREE.Color(c);for(let i=0;i<p.count;i++){(lamp?LP:P).push(p.getX(i),p.getY(i),p.getZ(i));(lamp?LC:C).push(q.r,q.g,q.b)}};
 const box=(x0,x1,y0,y1,z0,z1,c,lamp)=>add(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),c,lamp),side=(l,w,b,c)=>add(new THREE.ExtrudeGeometry(new THREE.Shape(l.map(v=>new THREE.Vector2(...v))),{depth:w*2-2*b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:1}).translate(0,0,-w+b),c);
 const pick=look===2,cab=['#e9e9e6','#c9cdd0','#2f62a8'][look],glass='#151b22',dark='#1f2124',grey='#6d7176',W=pick?.86:.98,F=pick?2.15:2.95,k=pick?.86:1,B=pick?-2.25:-3.0;
 const X=x=>F-x*k,Y=y=>y*k;                                                                                              // the cab, measured from its nose
 side([[X(0),.42],[X(0),Y(1.12)],[X(.10),Y(1.34)],[X(.42),Y(2.12)],[X(.62),Y(2.22)],[X(1.62),Y(2.22)],[X(1.62),.42]],W,.07,cab);
 add(new THREE.ExtrudeGeometry(new THREE.Shape([[X(.085),Y(1.36)],[X(.375),Y(2.06)],[X(.43),Y(2.06)],[X(.16),Y(1.36)]].map(v=>new THREE.Vector2(...v))),{depth:2*W-.24,bevelEnabled:false}).translate(0,0,-W+.12),glass);   // the windscreen
 for(const s of[1,-1]){const z=s*W;add(new THREE.ExtrudeGeometry(new THREE.Shape([[X(.26),Y(1.36)],[X(.54),Y(2.04)],[X(1.22),Y(2.04)],[X(1.22),Y(1.36)]].map(v=>new THREE.Vector2(...v))),{depth:.02,bevelEnabled:false}).translate(0,0,z-.01),glass);
  box(X(1.0),X(.84),Y(1.22),Y(1.25),z-.02,z+.03,dark);box(X(.30),X(.22),Y(1.52),Y(1.92),z+s*.10-.06,z+s*.10+.06,dark);box(X(.30),X(.26),Y(1.86),Y(1.89),Math.min(z,z+s*.1),Math.max(z,z+s*.1),dark);   // handle, mirror and its arm
  box(X(.06),X(-.02),.66,.84,s*(W-.22)-.15,s*(W-.22)+.15,'#fff4dc',true);box(X(.06),X(-.015),.66,.84,s*(W-.03)-.035,s*(W-.03)+.035,'#ff9a2e',true);box(B-.015,B+.03,.70,.88,s*(W-.16)-.10,s*(W-.16)+.10,'#e0241c',true)}
 box(X(.02),X(-.05),.38,.62,-W+.02,W-.02,pick?'#25282c':cab);box(X(.02),X(-.012),.90,1.06,-.52,.52,dark);box(X(.02),X(-.065),.44,.56,-.24,.24,'#e8e8e4');
 const U=pick?.72:.86;box(B,X(1.6),.50,.64,-.42,.42,dark);                                                                // the frame
 if(pick){box(B,X(1.66),U,U+.07,-W,W,cab);for(const s of[1,-1])box(B,X(1.66),U+.05,U+.38,s*W-.025,s*W+.025,cab);box(B,B+.05,U+.05,U+.38,-W,W,cab);box(X(1.70),X(1.66),U,Y(2.14),-W+.06,W-.06,grey);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=B+.13+i*.60,z=-.78+j*.80;box(x,x+.54,U+.07,U+.44,z,z+.74,i%2?'#b5803f':'#3f7f86');for(let n=0;n<4;n++)add(new THREE.IcosahedronGeometry(.17,1).scale(1,.75,1).translate(x+.15+(n%2)*.24,U+.46+(n%3)*.015,z+.19+(n>>1)*.36),['#7fae4a','#94be5f','#688f3c'][(n+i+j)%3])}}
 else{const c=look?'#d9dcdc':'#f1f1ee',t=look?'#2f7a57':'#b9372f';side([[B,U],[B,2.92],[X(1.72),2.92],[X(1.72),U]],1.0,.035,c);for(const s of[1,-1]){box(B+.10,X(1.82),1.36,1.56,s*1.0-.006,s*1.0+.006,t);for(let x=B+.5;x<X(1.9);x+=.62)box(x,x+.03,U+.08,2.84,s*1.0-.012,s*1.0+.012,'#aeb2b3')}
  box(B-.012,B+.01,U+.06,2.84,-.015,.015,dark);for(const z of[-.5,.5])box(B-.02,B+.01,U+.10,2.80,z-.02,z+.02,'#8b9092');box(B,X(1.72),U-.06,U+.03,-1.0,1.0,grey)}
 const r=pick?.31:.39;for(const x of[F-.80*k,B+(pick?.78:1.05)])for(const s of[1,-1]){const z=s*(W-.11);add(new THREE.CylinderGeometry(r,r,.22,20).rotateX(Math.PI/2).translate(x,r,z),'#17181a');add(new THREE.CylinderGeometry(r*.58,r*.58,.235,14).rotateX(Math.PI/2).translate(x,r,z),'#8f9498');add(new THREE.CylinderGeometry(r*.2,r*.24,.26,8).rotateX(Math.PI/2).translate(x,r,z),'#4b4f54')}
 const make=(p,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g};return[make(P,C),make(LP,LC)]}
export class Trucks{
 // mesh(shape, material) puts an instanced one into the scene, with the same shader as the other things on the road
 constructor(mesh){const mat=(roughness,emissive)=>new THREE.MeshStandardMaterial({vertexColors:true,roughness,side:THREE.DoubleSide,emissive,emissiveIntensity:0});
  this.all=[0,1,2].map(i=>{const[a,b]=shapes(i);return[mesh(a,mat(.5,0x0c0d10)),mesh(b,mat(.3,0xffc890))]});this.O=new THREE.Object3D();this.O.rotation.order='YZX'}
 frame(race,dt,night,show=true){if(this.of!==race){this.of=race;this.road=new Traffic(race)}show&&=!!race.hazards;if(show)this.road.step(dt);const o=show?this.road.one:null,T=race.track,O=this.O;
  this.all.forEach((l,i)=>{const on=!!o&&o.look===i;for(const m of l)m.count=on?1:0;if(!on)return;const q=T.at(o.s,o.d),shake=o.v>1?Math.sin(o.s*1.7)*.006+Math.sin(o.s*.61)*.008:0;O.position.set(q.x,q.y+.01+shake,q.z);O.rotation.set(-Math.atan(q.bank||0),Math.atan2(q.tz,-q.tx),-Math.atan(q.g||0)-(o.slow?.006:0));O.scale.setScalar(Math.min(1,.2+o.on*2));O.updateMatrix();
   for(const m of l){m.setMatrixAt(0,O.matrix);m.instanceMatrix.needsUpdate=true}l[0].material.emissiveIntensity=night?1:0;l[1].material.emissiveIntensity=night?1.6:.15})}
}
