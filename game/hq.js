// Giant Group's headquarters in Taichung, at the end of the start straight of every route: a 15-storey office tower and the low round cycling museum, with a plaza between them.
// Shape and sizes were read off the architects' published site plan and section (JJP Architects; sources in docs/game.md) and every surface is made here from numbers. No photograph is used.
import * as THREE from 'three';
// where it stands: behind the first bend, at the end of the start straight, so that it grows in front of the riders.
// [x, z] = the front of the museum and the right-hand end of the tower, in world metres. y = height of its ground; left out in the city, which is flat.
// turn = 0: the front looks back along the straight, towards -x; more turns it towards the road (+z)
const SPOT={city:{x:186,z:42},cityL:{x:484,z:42},coast:{x:283,z:30,y:1.9},coastL:{x:350,z:-52,y:1.7,turn:.3},mountain:{x:245,z:32,y:6},mountainL:{x:424,z:2,y:4.6}};
const S=7.05,FX=1125,FZ=573;                     // the site plan: this many units to a metre, measured from the right-hand end and from the front of the museum
const plan=l=>l.map(([x,z])=>[(x-FX)/S,(z-FZ)/S]);
const LEFT=(150-FX)/S,BACK=(238-FZ)/S,FRONT=10.5;
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export function hqSite(T){const at=SPOT[T.key];if(!at)return null;const{x:x0,z:z0,y=0,turn=0}=at,c=Math.cos(turn),s=Math.sin(turn),base=y-.25;
 // a place seen from the street: how far to the right of the tower's end, and how far in front of the museum
 const local=(x,z)=>[(x-x0)*s+(z-z0)*c,(z-z0)*s-(x-x0)*c];
 return{x:x0,y,z:z0,ry:turn-Math.PI/2,local,flat:at.y==null,
 world:(a,f)=>[x0+a*s-f*c,z0+a*c+f*s],
 // are these the grounds, where nothing else may stand?
 on(x,z,r=0){const[a,f]=local(x,z);return a>LEFT-9-r&&a<17+r&&f>BACK-9-r&&f<FRONT+3+r},
 // the land below: level on the grounds, then a slope down or up to the land around it. gap = metres beyond the barrier; what lies beside the road stays as it was
 level(x,z,h,gap){const[a,f]=local(x,z),e=Math.hypot(Math.max(LEFT-14-a,a-20,0),Math.max(BACK-16-f,f-FRONT-1,0)),far=14+1.7*Math.abs(h-base);if(e>=far)return h;const to=base+(h-base)*ss(0,far,e);return h+(to-h)*ss(1,7,gap)},
 // in the city: how high another building may be there. Nothing on the grounds, low ones where they would hide the museum from the riders, nothing tall right behind it
 limit(x,z,r){const[a,b]=local(x,z);if(a>LEFT-9-r&&a<17+r&&b>BACK-9-r&&b<30)return 0;if(z<0&&z>-130&&b>=0&&b<230)return b<62+r?0:z>-24?6.9:b<120?11:1e9;if(a>LEFT-60&&a<70&&b<0&&b>-190)return 26;if(a>LEFT-120&&a<210&&b<0&&b>-420)return 40;return 1e9}}}
// a curve through points, k steps for each piece
const curve=(P,k=5)=>{const o=[],n=P.length;for(let i=0;i<n-1;i++){const[a,b,c,d]=[P[Math.max(0,i-1)],P[i],P[i+1],P[Math.min(n-1,i+2)]];for(let j=0;j<k;j++){const t=j/k;o.push(b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)))}}o.push(P[n-1]);return o};
// n points at even distances along a line
const even=(P,n)=>{const l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const o=[];for(let i=0,j=0;i<n;i++){const s=l[l.length-1]*i/(n-1);while(j<P.length-2&&l[j+1]<s)j++;const t=(s-l[j])/(l[j+1]-l[j]||1);o.push(P[j].map((v,q)=>v+(P[j+1][q]-v)*t))}return o};
const METAL=0,SOFFIT=1,OFFICE=2,GROUND=3,SCREEN=4,STEPS=5,STONE=6,HALL=7,PALE=8;
class Build{constructor(){this.p=[];this.n=[];this.q=[]}
 tri(...v){for(const[p,n,q]of v){this.p.push(...p);this.n.push(...n);this.q.push(...q)}}
 quad(a,b,c,d){this.tri(a,b,c);this.tri(c,b,d)}
 // a wall that follows a line [x,z]: lo and hi give the place of its two edges at point i as [how far inwards, height]. Corners sharper than 35 degrees stay sharp
 wall(L,lo,hi,kind,{closed=false,w=0,v}={}){const n=L.length,m=closed?n:n-1,N=[],U=[0];for(let i=0;i<m;i++){const a=L[i],b=L[(i+1)%n],x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z)||1e-6;N.push([-z/l,x/l]);U.push(U[i]+l)}
  const at=i=>closed?N[(i+n)%n]:N[Math.max(0,Math.min(m-1,i))],miter=i=>{const a=at(i-1),b=at(i),k=1+a[0]*b[0]+a[1]*b[1];return[(a[0]+b[0])/Math.max(.5,k),(a[1]+b[1])/Math.max(.5,k)]},soft=(i,s)=>{const a=at(i-1),b=at(i);if(a[0]*b[0]+a[1]*b[1]<.82)return s;const x=a[0]+b[0],z=a[1]+b[1],l=Math.hypot(x,z);return[x/l,z/l]};
  const spot=(i,f)=>{const k=i%n,[e,y]=f(k),q=miter(i);return[L[k][0]-q[0]*e,y,L[k][1]-q[1]*e]};
  for(let i=0;i<m;i++){const A=spot(i,lo),B=spot(i+1,lo),C=spot(i,hi),D=spot(i+1,hi),e0=lo(i)[0]-hi(i)[0],h0=hi(i)[1]-lo(i)[1],k=Math.hypot(e0,h0)||1,put=(p,i_,t)=>{const s=soft(i_,N[i]),g=w instanceof Function?w(i_%n):w;return[p,[s[0]*h0/k,-e0/k,s[1]*h0/k],[U[i_],v?v(p[1]):t*k,kind,g]]};this.quad(put(A,i,0),put(B,i+1,0),put(C,i,1),put(D,i+1,1))}}
 // a strip between two lines with the same number of points [x,y,z]
 strip(A,B,kind,w=0,up=1){for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1],c=B[i],d=B[i+1],u=b.map((v,k)=>v-a[k]),q=c.map((v,k)=>v-a[k]);let n=[u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];if(Math.hypot(...n)<1e-6){const e=d.map((v,k)=>v-a[k]);n=[u[1]*e[2]-u[2]*e[1],u[2]*e[0]-u[0]*e[2],u[0]*e[1]-u[1]*e[0]]}const l=(Math.hypot(...n)||1)*(Math.sign(n[1])||1)*up;n=n.map(v=>v/l);const g=p=>[p,n,[p[0],p[2],kind,w]];this.quad(g(a),g(b),g(c),g(d))}}
 // a flat or sloping lid over a closed line, from a point inside
 lid(L,y,mid,kind,w=0){for(let i=0;i<L.length;i++){const j=(i+1)%L.length,a=[L[i][0],y(i),L[i][1]],b=[L[j][0],y(j),L[j][1]],g=p=>[p,[0,1,0],[p[0],p[2],kind,w]];this.tri(g(mid),g(a),g(b))}}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('aQ',new THREE.Float32BufferAttribute(this.q,4));return g}}
const FLOOR=k=>6+(k-2)*4.34;                     // height of the floor of storey k: 6 m for the ground floor, 4.34 m for the others
// how far the floors of storeys 5 to 16 (16 = roof) reach to the left of the right-hand wall: the tower spreads out towards its foot
const REACH=[45.4,41.6,38.4,36.6,35.3,34.5,33.8,33.0,32.2,31.5,30.6,29.9];
const round=(x,z,r,a0,k=5)=>Array.from({length:k+1},(_,i)=>{const a=a0-i/k*Math.PI/2;return[x+Math.cos(a)*r,z+Math.sin(a)*r]});
// outline of one floor: back left, the bend in the long side, the nose towards the street, then round the two right-hand corners
function floorLine(w){const q=(w-29.9)/15.5,zc=BACK+28.9,a=[-(w-.9),BACK],e=[-(w+.1+2*q),BACK+20.1+5.9*q],d=[-17.9-11.2*q,BACK+32.6+2*q],L=[a,e,d];
 // right front corner: a soft bend out of the sloping front into the side wall
 const r=3.4,c=[0,zc],u=[c[0]-d[0],c[1]-d[1]],l=Math.hypot(...u),p=[c[0]-u[0]/l*r,c[1]-u[1]/l*r];for(let i=0;i<=5;i++){const t=i/5;L.push([p[0]*(1-t)**2+c[0]*2*t*(1-t),p[1]*(1-t)**2+c[1]*2*t*(1-t)+(c[1]-r)*t*t])}L.push(...round(-2.6,BACK+2.6,2.6,0));return L}
const CROWN=i=>i===0?71.5:i===1?72.6:i===2?77.7:78.7;   // the roof edge climbs from the back left to the street side
// look = the light of the place: {night, dusk, sun, sunC, sunI, fog}
export function buildHQ(site,{keep,LIN,look:D}){
 const b=new Build();
 // ---- the tower
 const inset=i=>i<2?2.1:i===2?1.9:i<6?1.1:.55,band=(L,y,o={},by=inset,top=.95)=>{b.wall(L,()=>[0,y-.80],()=>[0,y+top],METAL,o);b.wall(L,i=>[by(i),y-1.55],()=>[0,y-.80],SOFFIT,{...o,w:o.glow??(i=>i<3?1:i<9?Math.max(.12,1-(i-2)*.3):.10)});b.wall(L,()=>[0,y+top],i=>[by(i)+.3,y+top],METAL,o)};
 for(let k=5;k<=16;k++){const L=floorLine(REACH[k-5]),y=FLOOR(k),o={closed:true};band(L,y,o);
  // the glass stands on this floor and reaches the underside of the next one, which is a little narrower
  if(k<16){const M=floorLine(REACH[k-4]),y2=FLOOR(k+1)-1.5,G=L.map((p,i)=>{const t=.5;return[p[0]*(1-t)+M[i][0]*t,p[1]*(1-t)+M[i][1]*t]});b.wall(G,i=>[inset(i),y+.3],i=>[inset(i),y2],OFFICE,{closed:true,w:i=>k+(i<2?.30:.62),v:h=>h-y});
   b.strip([...M,M[0]].map(p=>[p[0],y+.1,p[1]]),[...L,L[0]].map(p=>[p[0],y+.1,p[1]]),STONE)}}
 {const L=floorLine(29.9),top=FLOOR(16)+.95,o={closed:true};b.wall(L,i=>[i<9?1.35:.9,top-.6],i=>[i<9?1.35:.9,CROWN(i)-2.2],SCREEN,{...o,v:h=>h-top});
  b.wall(L,i=>[0,CROWN(i)-1.25],i=>[0,CROWN(i)],METAL,o);b.wall(L,i=>[i<9?1.6:.9,CROWN(i)-2.5],i=>[0,CROWN(i)-1.25],PALE,{...o,w:i=>i===2||i===3?1:.35});b.lid(L,CROWN,[-14,76,BACK+15],SCREEN)}
 // ---- the foot of the tower: the glass hall with its round end, and the terrace that runs over to the museum
 const H4=[...plan([[905,238],[690,238]]),...curve(plan([[665,239],[640,250],[631,275],[638,310],[652,345],[672,385],[700,422],[735,447],[775,460],[815,466],[862,474],[905,484]]),3)],y4=FLOOR(4),right=floorLine(45.4).slice(2);
 const hall=[...H4,[right[0][0],right[0][1]],...right.slice(1)],hi=i=>i<2?.6:i<H4.length-3?2.4:1.2;band(hall,y4,{closed:true,glow:i=>i<2?.1:i<H4.length?.8:.3},hi);
 b.wall(H4,i=>[hi(i),FLOOR(2)+.2],i=>[hi(i),y4-1.5],HALL,{w:.95,v:h=>h-FLOOR(2)});b.wall(right,()=>[1.1,0],()=>[1.1,y4-1.5],OFFICE,{w:3.72,v:h=>(h-1.5)%4.34});b.wall([H4[H4.length-1],right[0]],()=>[1.1,0],()=>[1.1,y4-1.5],OFFICE,{w:3.72,v:h=>(h-1.5)%4.34});
 b.lid(hall,()=>y4+.3,[-35,y4+.3,BACK+14],STONE);
 const walk=curve(plan([[440,566],[462,548],[466,520],[462,500],[470,470],[489,432],[503,395],[516,362],[540,337],[574,327],[610,340],[632,372],[648,408],[674,446],[706,481],[747,511],[792,527],[838,532],[884,521],[950,500],[1050,469],[1116,449]]),4),y2=FLOOR(2);
 band(walk,y2,{glow:.95},()=>3.2);b.wall(walk,()=>[3.2,-.1],()=>[3.2,y2-1.5],HALL,{w:.8,v:h=>h});{const A=walk.map(p=>[p[0],y2+.15,p[1]]),n=walk.length,B=walk.map((p,i)=>{const a=walk[Math.max(0,i-1)],c=walk[Math.min(n-1,i+1)],x=c[0]-a[0],z=c[1]-a[1],l=Math.hypot(x,z);return[p[0]+z/l*9,y2+.15,p[1]-x/l*9]});b.strip(A,B,STONE)}
 // the bridge between the two houses, as far as the terrace strip leaves it open
 b.quad(...[[486,330],[486,240],[660,330],[660,240]].map(p=>{const[q]=plan([p]);return[[q[0],y2+.1,q[1]],[0,1,0],[q[0],q[1],STONE,0]]}));b.wall(plan([[660,239],[486,239]]),()=>[0,-.1],()=>[0,y2+.9],METAL);
 // the long ramp that climbs along the front of the hall
 {const R=curve(plan([[668,498],[700,520],[748,541],[795,552],[845,553],[900,541],[960,521]]),4),n=R.length,h=i=>.5+(y2-.6)*(i/(n-1)),I=R.map((p,i)=>{const a=R[Math.max(0,i-1)],c=R[Math.min(n-1,i+1)],x=c[0]-a[0],z=c[1]-a[1],l=Math.hypot(x,z);return[p[0]+z/l*2.6,p[1]-x/l*2.6]});
  b.wall(R,i=>[0,Math.max(-.1,h(i)-1.5)],i=>[0,h(i)+.55],METAL);b.strip(R.map((p,i)=>[p[0],h(i),p[1]]),I.map((p,i)=>[p[0],h(i),p[1]]),STONE);b.wall(I,i=>[0,h(i)-.4],i=>[0,h(i)+.55],METAL)}
 // ---- the museum: a shell of metal panels whose edge falls from 22 m at the street corner to 12 m at the plaza, open at the foot towards the plaza. Each point: place, height of the edge, where the shell begins
 const E=curve([[190,256,22,-.1],[166,264,22,-.1],[155,290,22,-.1],[155,400,22.1,-.1],[155,535,22.2,-.1],[163,556,22.2,-.1],[185,568,22.1,-.1],[215,573,21.9,-.1],[270,571,21.1,.5],[330,556,19.7,1.7],[390,525,17.4,3.6],[440,475,14.8,5.4],[470,420,13,6.9],[487,370,12.3,8.1],[490,320,12.7,9],[486,285,13.8,9.6],[470,262,15.2,9.9],[450,256,16.2,9.9],[449,256,16.3,-.1]].map(([x,z,h,l])=>[...plan([[x,z]])[0],h,l]),5),lean=i=>{const t=i/(E.length-1);return 1.6*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.3)/.7)))};
 b.wall(E,i=>[lean(i),E[i][3]],i=>[0,E[i][2]],METAL,{w:3.4,v:h=>h});b.wall(E,i=>[2.8,E[i][3]+.9],i=>[lean(i),E[i][3]],SOFFIT,{w:i=>E[i][3]>.6?.55:0});b.wall(E,()=>[2.8,-.1],i=>[2.8,Math.max(-.1,E[i][3]+.9)],HALL,{w:.95,v:h=>h});
 b.wall([E[E.length-1],E[0]],()=>[0,-.1],i=>[0,i?22:16.3],METAL,{w:3.4,v:h=>h});
 // its roof in two parts with a thin crescent of glass between them
 {const N=25,K=even(curve(plan([[176,556],[232,545],[285,503],[325,435],[350,365],[374,300],[408,256]]),4),N),i0=E.findIndex(p=>p[0]>=(200-FX)/S&&p[1]>-4),low=K.map((_,i)=>21.9-3.1*Math.pow(i/(N-1),.8)),high=low.map((v,i)=>v+.15+3.0*Math.sin(Math.PI*Math.min(1,i/(N-1)*.75+.02))),R=even(E.slice(i0,E.length-1),N),Lf=even([...E.slice(0,i0+1)].reverse(),N);
  const mid=(A,B,f)=>A.map((p,i)=>p.map((v,k)=>v+(B[i][k]-v)*.5+(k===1?f:0))),kl=K.map((p,i)=>[p[0],low[i],p[1]]),kh=K.map((p,i)=>[p[0],high[i],p[1]]),r=R.map(p=>[p[0],p[2],p[1]]),l=Lf.map(p=>[p[0],p[2],p[1]]),m1=mid(kl,r,.9),m2=mid(kh,l,.5);b.strip(kl,m1,METAL);b.strip(m1,r,METAL);b.strip(kh,m2,METAL);b.strip(m2,l,METAL);
  for(let i=0;i<N-1;i++){const g=(p,v)=>[p,[.7,0,.7],[i*1.6+(p===kl[i+1]||p===kh[i+1]?1.6:0),v,HALL,.45]];b.quad(g(kl[i],0),g(kl[i+1],0),g(kh[i],2),g(kh[i+1],2))}}
 // the wide steps from the street up to the first floor of the museum
 {const[a,c,d,e]=plan([[540,543],[540,569],[443,569],[443,530]]);b.quad([[a[0],-.1,a[1]],[-.55,.83,0],[a[0],0,STEPS,0]],[[c[0],-.1,c[1]],[-.55,.83,0],[c[0],1,STEPS,0]],[[e[0],y2+.15,e[1]],[-.55,.83,0],[e[0],0,STEPS,0]],[[d[0],y2+.15,d[1]],[-.55,.83,0],[d[0],1,STEPS,0]]);for(const[p,q]of[[d,c],[a,e]])b.quad([[p[0],-.1,p[1]],[0,0,1],[p[0],0,METAL,0]],[[q[0],-.1,q[1]],[0,0,1],[q[0],0,METAL,0]],[[p[0],p===d?y2+1:.9,p[1]],[0,0,1],[p[0],1,METAL,0]],[[q[0],q===e?y2+1:.9,q[1]],[0,0,1],[q[0],1,METAL,0]])}
 // ---- the grounds, down to the pavement
 {const x0=LEFT-6,x1=14,z0=BACK-8,z1=FRONT;b.quad(...[[x0,z1],[x1,z1],[x0,z0],[x1,z0]].map(([x,z])=>[[x,-.07,z],[0,1,0],[x,z,GROUND,0]]))}
 const g=keep(b.geo());g.computeBoundingSphere();
 const C=(r,g,b)=>({value:new THREE.Vector3(r,g,b)}),fog=new THREE.Color(D.fog[0]),sun=new THREE.Color(D.sunC).multiplyScalar(D.sunI/Math.PI),light=D.night?{}:{toSun:{value:new THREE.Vector3(...D.sun).normalize()},sun:C(sun.r,sun.g,sun.b),fogC:C(fog.r,fog.g,fog.b),dens:{value:D.fog[1]},lit:{value:D.dusk?.75:.16},...(D.dusk?{up:C(.25,.24,.32),down:C(.17,.13,.11),top:C(.20,.22,.36),low:C(.72,.47,.36)}:{up:C(.33,.41,.54),down:C(.23,.22,.19),top:C(.16,.32,.62),low:C(.60,.72,.84)})};
 const m=keep(new THREE.ShaderMaterial({toneMapped:false,side:THREE.DoubleSide,defines:D.night?{}:{DAY:1},uniforms:{uLin:LIN,...light},vertexShader:`attribute vec4 aQ;varying vec4 q;varying vec3 nr,w,o;void main(){q=aQ;nr=mat3(modelMatrix)*normal;o=position;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
  fragmentShader:`uniform float uLin;varying vec4 q;varying vec3 nr,w,o;
#ifdef DAY
uniform vec3 toSun,sun,fogC,up,down,top,low;uniform float dens,lit;
// daylight on a surface: the sun, the sky from above and what the ground sends back
vec3 day(vec3 n,float shade){return sun*max(0.,dot(n,toSun))*shade+mix(down,up,.5+.5*n.y);}
#endif
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*37.);}
// a thin line every s metres, which fades out instead of flickering when it gets too small
float seam(float x,float s,float wd){float a=x/s,f=fwidth(a),d=abs(fract(a-.5)-.5),e=wd/s;return(1.-smoothstep(e-f*.5,e+f,d))*clamp(1.3-f*2.5,0.,1.);}
void main(){int k=int(q.z+.5);vec3 n=normalize(nr),v=normalize(w-cameraPosition),c;float D=length(w-cameraPosition),dark=exp(-max(0.,o.y)/9.);
 // light on the pale metal: a cool evening sky from above and from the street side, and the warm lamps of the grounds from below
 vec3 sky=vec3(.235,.265,.345)*(.70+.30*n.y),lamp=vec3(.30,.20,.11)*dark*(.75-.35*n.y);float face=.72+.28*max(0.,dot(n,normalize(vec3(-.80,.25,-.55))));vec3 metal=(sky*face+lamp)*1.28;
#ifdef DAY
 metal=vec3(.70,.72,.74)*day(n,1.);
#endif
 if(k==0){c=metal*(1.-.30*seam(q.x,1.25,.022));if(q.w>1.)c*=1.-.20*seam(q.y,q.w,.02);c*=.97+.06*h2(floor(vec2(q.x/1.25,q.w>1.?q.y/q.w:floor(o.y/4.34))));}
 
#ifdef DAY
 else if(k==8)c=metal*.9*(1.-.3*seam(q.x,1.25,.02));
#endif
 else if(k==8)c=mix(metal*.55,vec3(.62,.64,.60),q.w*.8)*(1.-.3*seam(q.x,1.25,.02));
 else if(k==1){float s=q.w*(.72+.28*sin(q.x*.9)*sin(q.x*.37+o.y));c=mix(vec3(.050,.046,.050),vec3(.92,.47,.13),s*.72)*(.55+.45*smoothstep(-.1,.8,q.y));
#ifdef DAY
  c=c*lit*.8+vec3(.55,.55,.54)*mix(down,up,.25)*(.55+.45*smoothstep(-.1,.8,q.y));
#endif
 }
 else if(k==2||k==7){bool hall=k==7;float fl=hall?floor(o.y/4.):floor(q.w),p=hall?q.w:fract(q.w),u=q.x/(hall?2.6:3.0),id=floor(u),r=h2(vec2(id+fl*17.,fl*3.1)),grp=h2(vec2(floor(u/4.)+fl*5.,fl*1.7+2.));
  float on=hall?.55+.45*r:step(grp,p)*(.45+.55*r)+.05,y=clamp(q.y/(hall?4.6:3.0),0.,1.);
#ifdef DAY
  on*=lit;
#endif
  vec3 warm=hall?vec3(1.,.74,.44):mix(vec3(1.,.82,.58),vec3(.86,.93,1.),step(.72,grp));
  // the rooms: a bright ceiling with rows of lamps, a back wall, and things standing in front of it
  float cl=smoothstep(.55,.98,y),row=seam(q.x+v.x/max(.15,abs(v.z))*3.,1.6,.16);vec3 room=warm*(.20+.26*cl+.34*row*smoothstep(.72,.9,y));room*=mix(1.,.35,step(y,.34)*step(.45,h2(vec2(floor(q.x*1.1),fl+9.)))*clamp(1.5-fwidth(q.x)*2.,0.,1.));
  c=vec3(.020,.028,.045)+vec3(.045,.060,.095)*pow(1.-abs(dot(v,n)),2.)+room*on;
#ifdef DAY
  // the panes mirror the sky, and the floor above throws its shadow on their upper part
  vec3 rf=reflect(v,n),env=rf.y>0.?mix(low,top,pow(rf.y,.6)):mix(low*.55,down*.55,min(1.,-rf.y*4.));float fr=.20+.80*pow(1.-abs(dot(v,n)),4.);c=vec3(.030,.045,.055)+room*on+env*fr*(.62+.38*smoothstep(.95,.35,y))*vec3(.86,.96,1.);
#endif
  c*=1.-.72*seam(q.x,hall?1.3:1.5,.045);if(hall)c*=1.-.6*seam(q.y,2.15,.05);}
 else if(k==3){vec2 p=o.xz;float a=p.x*.11+sin(p.y*.17+1.)*1.1+sin(p.x*.05+p.y*.09)*.8,wv=fract(a),id=h2(vec2(floor(a),3.));vec3 pv=mix(vec3(.17,.165,.165),mix(vec3(.34,.325,.30),vec3(.36,.29,.20),step(.6,id)),step(.3,id))*(1.-.35*smoothstep(.06,.02,min(wv,1.-wv)));
  // grass in front of the houses and around the plaza, with the curved edge of the real garden
  float ed=p.y-(2.2+1.6*sin(p.x*.06+.6)),path=smoothstep(3.6,3.2,abs(p.x+60.+p.y*.25)),gr=smoothstep(-.1,.1,ed)*(1.-path);gr=max(gr,step(p.x,${LEFT.toFixed(1)}-.5));gr=max(gr,step(3.,p.x));vec3 grass=vec3(.050,.075,.034)*(.7+.6*h2(floor(p*3.)));c=mix(pv,grass,gr);
  float pool=exp(-max(0.,-ed)*.03)*.25+.9*exp(-dot((p-vec2(-76.,-14.))/vec2(17.,13.),(p-vec2(-76.,-14.))/vec2(17.,13.)));
#ifdef DAY
  c=mix(pv*1.35,vec3(.115,.165,.050)*(.7+.6*h2(floor(p*3.))),gr)*day(n,1.);
#else
  c*=vec3(.46,.44,.48)+vec3(.80,.60,.38)*pool;
#endif
  }
 else if(k==4){c=vec3(.060,.064,.078)*(.8+.5*n.y*n.y);c*=1.-.45*seam(q.y,2.05,.10);c+=vec3(.040,.042,.050)*seam(q.y-.18,2.05,.06);c*=1.-.25*seam(q.x,2.5,.03);
#ifdef DAY
  c*=1.1+1.3*day(n,.8);
#endif
 }
 else if(k==5){float s=fract(o.y/.16),f=fwidth(o.y/.16);c=vec3(.40,.38,.35)*mix(.62+.38*step(.35,s),.85,clamp(f*1.6-.3,0.,1.))*vec3(.62,.52,.44);c+=vec3(.5,.32,.14)*.10;
#ifdef DAY
  c=vec3(.56,.54,.50)*mix(.62+.38*step(.35,s),.85,clamp(f*1.6-.3,0.,1.))*day(n,1.);
#endif
 }
 else c=vec3(.15,.145,.14);
#ifdef DAY
 if(k==6)c=vec3(.50,.49,.46)*day(n,1.);
 c=mix(c,fogC,1.-exp(-pow(D*dens,2.)));
#else
 float f=1.-exp(-pow(D*.0019,2.));c=mix(c,vec3(.034,.026,.050),f*.92);
#endif
gl_FragColor=vec4(mix(pow(max(c,vec3(0.)),vec3(1./2.2)),c,uLin),1.);}`}));
 const body=new THREE.Mesh(g,m);body.position.set(site.x,site.y,site.z);body.rotation.y=site.ry;
 // ---- the sign: the round mark and five heavy letters, lit from behind, drawn here as shapes
 const W=1024,Hh=256,c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d',{willReadFrequently:true}),U=W/18.6,y0=Hh*.5+U*1.15;   // 18.6 m wide with the glow around it
 const poly=(l,X)=>{x.beginPath();for(const r of l){r.forEach(([a,d],i)=>{const px=(X+a+d*.24)*U,py=y0-d*U;i?x.lineTo(px,py):x.moveTo(px,py)});x.closePath()}x.fill('evenodd')};
 const sign=()=>{const cx=2.55*U,cy=y0-1.15*U,R=1.5*U;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();x.save();x.globalCompositeOperation='destination-out';x.lineWidth=.17*U;x.lineCap='round';x.beginPath();x.moveTo(cx-R*1.02,cy+R*.34);x.bezierCurveTo(cx-R*.45,cy+R*.30,cx-R*.30,cy-R*.22,cx+R*.15,cy-R*.22);x.bezierCurveTo(cx+R*.45,cy-R*.22,cx+R*.62,cy-R*.02,cx+R*1.02,cy+R*.0);x.stroke();x.beginPath();x.moveTo(cx+R*.72,cy+R*.06);x.bezierCurveTo(cx+R*.35,cy+R*.02,cx+R*.18,cy+R*.16,cx-R*.02,cy+R*.34);x.stroke();x.restore();
  const t=1.95,a=.62;let X=4.55;const G=[];for(let i=0;i<=22;i++){const w=.55+i/22*(6.283-.95);G.push([1.35+Math.cos(w)*1.38,t/2+Math.sin(w)*t/2])}G.push([2.66,.52],[2.66,1.12],[1.45,1.12],[1.45,.74],[1.95,.74],[1.95,.52]);for(let i=22;i>=0;i--){const w=.62+i/22*(6.283-1.25);G.push([1.35+Math.cos(w)*.70,t/2+Math.sin(w)*t*.27])}poly([G],X);X+=2.86;
  poly([[[0,0],[.82,0],[.82,t],[0,t]]],X);X+=.92;poly([[[0,0],[.86,0],[1.06,.36],[1.98,.36],[2.06,0],[2.94,0],[2.28,t],[1.22,t]],[[1.28,.80],[1.90,.80],[1.74,1.46]]],X);X+=3.02;poly([[[0,0],[.80,0],[.80,1.12],[1.72,0],[2.56,0],[2.56,t],[1.76,t],[1.76,.86],[.86,t],[0,t]]],X);X+=2.66;poly([[[.72,0],[1.56,0],[1.56,1.45],[2.28,1.45],[2.28,t],[0,t],[0,1.45],[.72,1.45]]],X)};
 x.fillStyle='#fff';sign();const flat=x.getImageData(0,0,W,Hh).data;let soft=new Float32Array(W*Hh);for(let i=0;i<W*Hh;i++)soft[i]=flat[i*4+3];
 // the glow: the same shapes, smeared out twice along both directions (the blur filter of the canvas is missing in Safari)
 const smear=(A,n,m,da,db,r)=>{const o=new Float32Array(A.length);for(let j=0;j<m;j++){let q=0;for(let i=-r;i<n+r;i++){if(i+r<n)q+=A[j*db+(i+r)*da];if(i>=0&&i<n)o[j*db+i*da]=q/(2*r+1);if(i-r>=0)q-=A[j*db+(i-r)*da]}}return o};for(let i=0;i<2;i++){soft=smear(soft,W,Hh,1,W,13);soft=smear(soft,Hh,W,W,1,13)}
 const px=new Uint8Array(W*Hh*4);for(let i=0;i<W*Hh;i++){const j=((Hh-1-(i/W|0))*W+i%W)*4;px[j]=flat[i*4+3];px[j+1]=soft[i];px[j+3]=255}
 const t=keep(new THREE.DataTexture(px,W,Hh));Object.assign(t,{minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:4,needsUpdate:true});
 const L=floorLine(29.9),d=L[2],e=L[3],len=Math.hypot(e[0]-d[0],e[1]-d[1]),ux=(e[0]-d[0])/len,uz=(e[1]-d[1])/len,sg=keep(new THREE.PlaneGeometry(18.6,18.6/4)),sm=keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,uniforms:{map:{value:t},uLin:LIN},vertexShader:'varying vec2 u;varying float D;void main(){u=uv;vec4 a=modelViewMatrix*vec4(position,1.);D=length(a.xyz);gl_Position=projectionMatrix*a;}',fragmentShader:'uniform sampler2D map;uniform float uLin;varying vec2 u;varying float D;void main(){vec2 t=texture2D(map,u).rg;vec3 c=(vec3(1.,.99,.96)*t.r*1.15+vec3(.80,.86,1.)*t.g*.20)*exp(-pow(D*.0015,2.));gl_FragColor=vec4(mix(c,c*c,uLin),1.);}'})),s=new THREE.Mesh(sg,sm);
 const along=len*.5+.2;s.position.set(d[0]+ux*along-uz*.15,FLOOR(16)+2.55,d[1]+uz*along+ux*.15);s.rotation.y=Math.atan2(-uz,ux);s.renderOrder=19;body.add(s);
 // the trees of the street front and of the plaza: [along, towards the street, height]
 body.userData.trees=[[-132,7.5,6.4],[-121,8,7.2],[-110,7.2,6.6],[-99,8,7.4],[-88,7.4,6.2],[-77,8,6.8],[-50,7.8,6.6],[-39,7.2,7.2],[-28,8,6.4],[-17,7.4,7],[-6,8,6.6],[5,7.4,7.2],[-62.5,-7,4.6],[-58,-3.5,5],[-55,-8.5,4.4],[-112,26,5.8],[-99,38,6.4],[-86,25,6],[-74,36,5.6],[-122,42,6.6],[-64,24,6.2]].map(([a,f,h],i)=>({p:((p)=>new THREE.Vector3(p[0],site.y-.1,p[1]))(site.world(a,f)),s:h,ry:i*2.1,at:null}));
 return body}
