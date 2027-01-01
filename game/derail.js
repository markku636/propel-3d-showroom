// Rear derailleurs to choose in the garage. Fetched only when somebody has chosen another one, so the game does not load it beforehand.
// The bikes carry a SRAM one, drawn into the model of the bike: for another SRAM its parts get another finish, for a Shimano everything outside the cage makes room for the one drawn here. Simple shapes of our own, without names or logos on them.
// Units mm, as in the models: x forward, y up, z to the right; the rear axle is at -399, 69.5
import * as THREE from 'three';
const ROOM=[-476,-345,-105,66],SPOT=[-392,20,70];   // where the parts of a derailleur lie, and the place inside the new one where the old parts go to nothing
// colours as the eye sees them, then how metallic and how rough
const MADE={red:{body:['#1b1c20',.55,.20],cage:['#17181b',.25,.30]},force:{body:['#33343f',.85,.30],cage:['#26272c',.6,.38]},rival:{body:['#63666c',.35,.52],cage:['#3b3d41',.3,.55]},
 da:{body:['#15161a',.45,.16],face:['#4a4d55',.95,.18],cage:['#1a1b1f',.3,.28],bolt:['#d3d6db',.95,.2]},ultegra:{body:['#25272c',.55,.34],face:['#5e6169',.8,.36],cage:['#26282c',.4,.4],bolt:['#aeb2b8',.9,.3]},r105:{body:['#1d1e20',.15,.56],face:['#303236',.2,.52],cage:['#232426',.15,.55],bolt:['#85888e',.8,.4]}};
const coded=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b].map(v=>Math.sqrt(v)*255)};   // the shader squares it again
export const own=k=>!!MADE[k]?.face;
// the loose pieces of the old derailleur in the model of a bike: [points of the mechanism, points of the cage]. The chain runs through the same place and stays as it is
function find(g){const p=g.attributes.position.array,ix=g.index.array,n=p.length/3,up=Int32Array.from({length:n},(_,i)=>i),top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},near=new Uint8Array(n),[x0,x1,y0,y1]=ROOM;
 for(let i=0;i<n;i++)near[i]=p[i*3]>x0-40&&p[i*3]<x1+40&&p[i*3+1]>y0-40&&p[i*3+1]<y1+40&&p[i*3+2]>20?1:0;
 const at=new Map();for(let i=0;i<n;i++)if(near[i]){const k=`${p[i*3]},${p[i*3+1]},${p[i*3+2]}`,j=at.get(k);if(j===undefined)at.set(k,i);else up[top(i)]=top(j)}
 const out=new Set();for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2];if(near[a]&&near[b]&&near[c]){up[top(a)]=top(b);up[top(b)]=top(c)}else for(const i of[a,b,c])if(near[i])out.add(i)}   // a piece that goes on outside is part of something bigger
 const box=new Map();for(let i=0;i<n;i++)if(near[i]){const r=top(i);let o=box.get(r);if(!o)box.set(r,o={l:[1e9,1e9,1e9],h:[-1e9,-1e9,-1e9],i:[],big:false});o.i.push(i);if(out.has(i))o.big=true;for(let k=0;k<3;k++){const v=p[i*3+k];if(v<o.l[k])o.l[k]=v;if(v>o.h[k])o.h[k]=v}}
 const mech=[],cage=[];for(const{l,h,i,big}of box.values()){if(big||l[0]<x0||h[0]>x1||l[1]<y0||h[1]>y1||l[2]<40)continue;if(l[2]>57.2)mech.push(...i);else if(h[2]>52||l[2]<44.5)cage.push(...i)}return[mech,cage]}
// gives the model of a bike the look of k, or its own again. What was there is kept with the shape
export function dress(g,k){const u=g.userData,a=g.attributes;if(!u.rd){if(!k)return;const[mech,cage]=find(g);u.rd={mech,cage,k:'',pos:mech.flatMap(i=>[...a.position.array.subarray(i*3,i*3+3)]),col:[...mech,...cage].map(i=>[...a.aCol.array.subarray(i*3,i*3+3),...a.aMr.array.subarray(i*2,i*2+2)])}}
 const r=u.rd,M=MADE[k];if(r.k===k)return;r.k=k;r.mech.forEach((i,j)=>{for(let q=0;q<3;q++)a.position.array[i*3+q]=own(k)?SPOT[q]:r.pos[j*3+q]});a.position.needsUpdate=true;
 [...r.mech,...r.cage].forEach((i,j)=>{const was=r.col[j],[c,m,o]=j<r.mech.length?M?.body||[]:M?.cage||[],dark=was[0]<120;a.aCol.array.set(c&&dark?coded(c):was.slice(0,3),i*3);a.aMr.array.set(c&&dark?[m*255,o*255]:was.slice(3),i*2)});a.aCol.needsUpdate=a.aMr.needsUpdate=true}
// a Shimano electronic derailleur: the motor in one wide body that leans forward over the upper pulley, a wire from behind
export function build(k,fine=true){const P=[],N=[],C=[],R=[],T=[],M=MADE[k],put=(g,[c,me,ro])=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,q=coded(c);for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(...q);R.push(me*255,ro*255);T.push(0,235)}};
 const plate=(l,z0,z1,b)=>{const s=new THREE.Shape(new THREE.SplineCurve([...l,l[0]].map(v=>new THREE.Vector2(...v))).getPoints(fine?60:22).slice(0,-1));return new THREE.ExtrudeGeometry(s,{depth:z1-z0-2*b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:fine?4:1,curveSegments:1}).translate(0,0,z0+b)};
 const pin=(x,y,r,z0,z1,r2=r)=>new THREE.CylinderGeometry(r2,r,z1-z0,fine?28:10).rotateX(Math.PI/2).translate(x,y,(z0+z1)/2);
 const BODY=[[-420,57],[-401,63],[-386,47],[-368,26],[-353,8],[-356,-12],[-376,-19],[-398,-6],[-419,14],[-431,36]],in_=(l,f,x=-392,y=22)=>l.map(([a,b])=>[x+(a-x)*f,y+(b-y)*f]);
 put(plate(BODY,62,86,7),M.body);put(plate(in_([[-414,46],[-400,50],[-384,34],[-366,13],[-360,-2],[-371,-10],[-390,0],[-410,19],[-420,34]],.94),80,90,3.5),M.face);
 put(plate([[-416,30],[-404,34],[-384,14],[-377,2],[-386,-2],[-400,10],[-414,22]],87,91.5,1.5),M.body);                     // the dark line on its outside
 put(pin(-405,50,13,54,70),M.body);put(pin(-405,50,7.5,69,90,6.5),M.bolt);put(pin(-375,3,18,54,72),M.body);put(pin(-370,-3,5,88,92,4.4),M.bolt);put(pin(-412,27,3,88,92.4,2.6),M.bolt);
 put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-426,38,74],[-440,46,72],[-443,62,66],[-430,76,58],[-410,80,54]].map(v=>new THREE.Vector3(...v))),fine?28:10,2.3,fine?10:5),['#17181a',0,.6]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));for(const[q,a,m]of[['aCol',C,3],['aMr',R,2],['aTint',T,2]])g.setAttribute(q,new THREE.BufferAttribute(new Uint8Array(a),m,true));return g}
