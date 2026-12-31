// The rider's body and gear as formulas: everything is drawn by this program, nothing is scanned or taken from a finished model.
// Units mm. Torso and head stand in the rider's own space (x forward, y up, z to the right); a leg, an arm and a shoe start at their joint.
import {MeshoptSimplifier as MS} from 'meshoptimizer';import {head as visage,BOX as FB} from './face.mjs';
const {min,max,abs,sqrt,cos,sin,exp,atan2,hypot,PI,sign,pow}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},G=(x,s)=>exp(-((x/s)**2));
// soft joins
const U=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},I=(a,b,k)=>-U(-a,-b,k),S=(a,b,k)=>-U(-a,b,k);
const ell=(x,y,z,a,b,c)=>{const p=hypot(x/a,y/b,z/c),q=hypot(x/a/a,y/b/b,z/c/c);return q<1e-9?-min(a,b,c):p*(p-1)/q};
const cap=(x,y,z,A,B,ra,rb=ra)=>{const u=B[0]-A[0],v=B[1]-A[1],w=B[2]-A[2],t=clamp(((x-A[0])*u+(y-A[1])*v+(z-A[2])*w)/(u*u+v*v+w*w));return hypot(x-A[0]-u*t,y-A[1]-v*t,z-A[2]-w*t)-mix(ra,rb,t)};
const rot=(x,y,a)=>{const c=cos(a),s=sin(a);return[x*c+y*s,-x*s+y*c]};
// smooth line through points [x, y, y, ...]
const curve=T=>{const n=T.length,k=T[0].length-1,m=T.map((p,i)=>Array.from({length:k},(_,c)=>{const a=T[max(0,i-1)],b=T[min(n-1,i+1)];return(b[c+1]-a[c+1])/(b[0]-a[0])}));return x=>{x=clamp(x,T[0][0],T[n-1][0]);let i=0;while(i<n-2&&x>T[i+1][0])i++;const h=T[i+1][0]-T[i][0],t=(x-T[i][0])/h,t2=t*t,t3=t2*t;return m[0].map((_,c)=>(2*t3-3*t2+1)*T[i][c+1]+(t3-2*t2+t)*h*m[i][c]+(3*t2-2*t3)*T[i+1][c+1]+(t3-t2)*h*m[i+1][c])}};

// ---- torso, along an axis from the hips to the shoulders
export const AXIS={x:-225,y:885,a:.42};
const trunk=curve([[-110,70,-78,120],[-50,84,-92,142],[40,112,-90,151],[140,130,-74,136],[240,139,-74,132],[340,140,-90,144],[440,132,-104,158],[530,116,-108,163],[600,94,-92,150],[655,78,-52,104],[705,78,-16,66],[760,84,6,60]]);
function torso(X,Y,z){const[t,h]=rot(X-AXIS.x,Y-AXIS.y,AXIS.a);z=abs(z);let[top,bot,w]=trunk(t);
 top-=8*G(z,20)*ss(60,180,t)*ss(640,540,t);                                             // the line of the spine
 top+=7*G(z-46,26)*ss(20,120,t)*ss(480,300,t);                                          // the muscles beside it
 top+=9*G(t-515,60)*G(z-82,36)-7*G(t-560,60)*G(z-28,26);                                // shoulder blades
 w+=9*G(t-440,90);bot-=6*G(t-540,50)*G(z-66,40);
 const m=(top+bot)/2,a=(top-bot)/2,q=pow(pow(abs(h-m)/a,2.25)+pow(z/w,2.25),1/2.25);let d=(q-1)*min(a,w)*.92;d=I(d,max(-95-t,t-745),30);
 const[gt,gh]=rot(t+32,h-2,-.25);d=U(d,ell(gt,gh,z-58,100,82,82),60);                          // seat
 d=U(d,ell(t-3,h+20,z-92,96,92,78),40);                                                         // hip into thigh
 d=U(d,ell(t-590,h-4,z-146,84,70,68),46);                                                       // shoulder
 return d}

// ---- limbs: radius at a height y and an angle around it, 0 = the outside of the bend
const thigh=curve([[-90,92,96,88],[0,92,97,90],[100,97,93,88],[200,95,82,81],[300,84,69,71],[380,69,58,61],[430,60,52,55],[475,58,47,51],[520,49,50,48],[570,43,62,52],[620,42,70,55],[680,41,60,49],[740,40,46,41],[800,37,39,35],[860,35,37,32],[930,36,40,32],[1000,38,43,34]]);
export function leg(y,o){const[f,b,s]=thigh(y),c=cos(o),n=sin(o),A=abs(atan2(n,c)),r=1/hypot(c/(c>0?f:b),n/s);
 return r+10*G(y-398,40)*G(A-.82,.40)+5*G(y-215,120)*G(A,.42)-5*G(y-300,110)*G(A-.40,.16)-6*G(y-265,130)*G(A-1.62,.24)+5*G(y-330,110)*G(A-2.45,.42)-4*G(y-250,120)*G(A-PI,.28)
  +4*G(y-440,30)*G(A-2.45,.22)-5*G(y-462,30)*G(A-PI,.5)+7*G(y-468,24)*G(A,.52)-4*G(y-468,34)*G(A-.85,.25)+4*G(y-520,20)*G(A,.3)
  +11*(y<612?G(y-612,58):G(y-612,44))*G(A-2.62,.42)-5*G(y-640,60)*G(A-PI,.20)+3*G(y-700,60)*G(A-1.7,.35)+3*G(y-640,110)*G(A,.22)-3*G(y-640,100)*G(A-.55,.25)+6*G(y-948,16)*G(A-1.6,.42)-4*G(y-910,40)*G(A-2.4,.35)}
const upper=curve([[-60,26,26,26],[-25,44,44,44],[10,56,55,55],[60,61,59,59],[120,55,54,51],[180,48,49,45],[250,42,44,40],[300,41,39,41],[325,42,37,41],[370,42,42,45],[420,38,40,43],[500,31,33,36],[570,26,27,30],[625,24,25,30],[670,24,24,29]]);
export function arm(y,o){const[f,b,s]=upper(y),c=cos(o),n=sin(o),A=abs(atan2(n,c)),r=1/hypot(c/(c>0?f:b),n/s);
 return r+5*G(y-55,48)*G(A-1.5,.6)-5*G(y-128,30)*G(A-1.35,.35)+6*G(y-185,46)*G(A-PI,.62)+6*G(y-120,52)*G(A-.45,.38)-3*G(y-120,60)*G(A,.18)-3*G(y-200,60)*G(A-1.75,.25)+4*G(y-326,16)*G(A,.45)+5*G(y-385,48)*G(A-1.9,.55)+3*G(y-400,60)*G(A-.6,.4)-3*G(y-420,80)*G(A-1.25,.22)+2.5*G(y-618,12)*G(A-1.2,.4)}

// ---- shoe with a stiff thin sole, two dials on top
const wide=curve([[-62,14],[-46,25],[-10,29],[40,28],[85,37],[122,45],[158,42],[186,31],[204,13]]);
const sole=(x,z)=>max((abs(z)-wide(x)[0])*.85,-60-x,x-206);
function upperShoe(x,y,z){z=abs(z);let d=ell(x+6,y+60,z,52,56,35);d=U(d,ell(x-62,y+72,z,92,38,37),34);d=U(d,ell(x-134,y+92,z,73,26,44),30);d=U(d,cap(x,y,z,[6,-44,0],[108,-80,0],32,23),22);
 d=U(d,cap(x,y,z,[-4,-36,0],[2,0,0],39,36),18);const f=-107+10*G(x-28,40);d=I(d,f-y,6);d=S(d,cap(x,y,z,[-6,-6,0],[-12,40,0],30,34),3);
 return d+1.3*G(x-118-abs(z)*.5,3)*ss(-104,-92,y)}                                                  // the seam round the toe
const shoe=(x,y,z)=>{const f=-109+10*G(x-28,40);return min(upperShoe(x,y,z),I(sole(x,z)+1.5,abs(y-f-1.5)-4,3))};
// where the top of the shoe is, and two dials that lie on it
const topY=x=>{let y=60;while(upperShoe(x,y,.1)>.2&&y>-90)y-=.5;return y},DI=[[62,topY(62)],[103,topY(103)]],lie=atan2(DI[1][1]-DI[0][1],41);
const dials=(x,y,z)=>{let d=1e9;for(const[cx,cy]of DI){const[u,v]=rot(x-cx,y-cy,lie),r=hypot(u,z);d=min(d,I(r-12.5+.8*cos(atan2(z,u)*12)*ss(9,12,r),abs(v)-6,2.2))}return d};

// ---- helmets, all on one shell: hollow, with a clean lower edge
const HC=[444,1311],tilt=.15;
const edge=x=>x>455?mix(1270,1301,ss(455,520,x)):mix(1248,1270,ss(330,455,x));                    // height of the lower rim
const inner=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt);return ell(u,v,z,139,83,82)};
const rim=(d,x,y,z,k=5)=>S(I(d,edge(x)-y,k),inner(x,y,z),3);
function aero(x,y,z){const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let d=ell(u,v,z,156,97,93);d=U(d,ell(u+66,v+2,z,128,74,74),40);d=I(d,-172-u-v*.22,9);                                  // cut tail
 d+=1.7*G(Z-34-u*.05,2.4)*ss(150,90,u)*ss(-150,-90,u);                                              // two panel lines
 return d}
const ports=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let q=cap(u,v,Z,[150,36,15],[84,86,19],9,5);q=min(q,cap(u,v,Z,[128,34,49],[70,72,57],8.5,4.5));q=min(q,cap(u,v,Z,[-196,14,20],[-120,30,24],10,7));q=min(q,cap(u,v,Z,[-190,-20,22],[-120,-12,26],9,6));return q};
function road(x,y,z){const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let d=ell(u,v,z,154,102,96);d=U(d,ell(u+50,v,z,120,80,80),40);d=I(d,-160-u-v*.3,14);return d}
const chan=(x,y,z)=>max(slits(x,y,z),-(road(x,y,z)+10));
const slits=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let q=1e9;const a=atan2(v+20,u),o=hypot(u/154,v/102)-1;
 for(const[zz,w,f,b]of[[0,9,.28,1.25],[31,8.5,.34,1.35],[61,7.5,.46,1.45]]){const zc=zz*(1-.10*(a-.8)),wd=w*ss(f-.02,f+.32,a)*ss(b+.42,b-.05,a);q=min(q,max(abs(Z-zc)-wd,(-o-.20)*100,1-wd))}
 for(const[zz,w]of[[15,8],[45,8]]){const wd=w*ss(1.72,1.95,a)*ss(2.75,2.45,a);q=min(q,max(abs(Z-zz)-wd,(-o-.18)*100,1-wd))}
 return q};
// time trial: the smooth shell drawn out into a long tail, no openings but two small ones in front
function trial(x,y,z){const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let d=ell(u,v,z,158,97,93);d=U(d,ell(u+70,v+1,z,150,74,76),44);d=U(d,cap(u,v,z,[-90,8,0],[-262,-16,0],58,13),52);d=I(d,-268-u,7);
 d+=1.7*G(Z-30-u*.07,2.4)*ss(150,90,u)*ss(-240,-170,u)+1.5*G(v+30-u*.05,2.2)*ss(-60,-100,u)*ss(-250,-200,u);return d}
const nose=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt);return cap(u,v,abs(z),[152,34,13],[92,80,17],7,4)};
// rough roads: deep at the back, few and wide openings, a peak over the eyes
const deep=x=>x>455?edge(x):mix(1216,1268,ss(315,455,x));
function trail(x,y,z){const[u,v]=rot(x-HC[0],y-HC[1],-tilt);let d=ell(u,v,z,152,103,98);d=U(d,ell(u+46,v+14,z,122,86,86),36);return I(d,-158-u-v*.1,18)}
const wideSlits=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let q=1e9;const a=atan2(v+20,u),o=hypot(u/152,v/103)-1;
 for(const[zz,w,f,b]of[[0,13,.50,1.20],[42,12,.55,1.35]]){const zc=zz*(1-.08*(a-.8)),wd=w*ss(f-.02,f+.25,a)*ss(b+.32,b-.02,a);q=min(q,max(abs(Z-zc)-wd,(-o-.20)*100,1-wd))}
 for(const[zz,w]of[[0,12],[42,11]]){const wd=w*ss(1.72,1.95,a)*ss(2.70,2.40,a);q=min(q,max(abs(Z-zz)-wd,(-o-.18)*100,1-wd))}return q};
const peak=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z),h=v-46+(u-128)*.10+Z*Z*.0052;return I(I(abs(h)-2.6,u-206+Z*Z*.010,4),max(108-u,Z-70),5)};
// ---- eyes: a wide shield, a slimmer pair, and the visor of the two smooth helmets
const lens=(x,y,z,r,o)=>{const u=x-(596-r)-o-(y-1282)*.06,w=z*r/(r-8);return(u>0?hypot(u,w):abs(w))-r};   // round in front, straight along the temples
const face=(z,top,bot,nose)=>[top-abs(z)*.05,bot+nose*G(z,15)+abs(z)*.10];
const plate=(x,y,z,{r=92,o=14,top=1310,bot=1242,nose=24,wide=81,th=1.7,back=492,cut=26})=>{const Z=abs(z),[t,b]=face(z,top,bot,nose);return I(abs(lens(x,y,z,r,o))-th,I(I(y-t,max(Z-wide,(back-x)*.8),7),b-y,cut),1.6)};
const G1={r:92,o:16,top:1311,bot:1247,nose:20,back:512},G2={r:96,o:12,top:1303,bot:1257,nose:13,back:520},G3={r:102,o:19,top:1319,bot:1234,nose:14,wide:99,back:474,cut:14};
const arms=(x,y,z,y0,zw)=>{const Z=abs(z),t=clamp((x-430)/90);return min(I(I(abs(Z-mix(82,zw,t))-2,abs(y-mix(1282,y0,t))-mix(3,5,t),1.5),max(x-524,436-x),2),cap(x,y,Z,[437,1282,82],[424,1258,80],2.6,2.2))};
const top=(x,y,z,r,o,y0,h,back)=>I(I(abs(lens(x,y,z,r,o))-3.6,abs(y-y0+abs(z)*.05)-h,1.6),back-x,3);
const frame1=(x,y,z)=>min(top(x,y,z,92,16,1311,2.6,512),arms(x,y,z,1306,84)),frame2=(x,y,z)=>min(top(x,y,z,96,12,1303,4.4,520),arms(x,y,z,1299,88));
// ---- hair below the helmet
const lump=(x,y,z,f)=>sin(x*f+1.3)*sin(y*f*1.1+z*f*.7)*sin(z*f+.4);
const skull=(x,y,z,o)=>ell(x-450,y-1292,z,90+o,96+o,77+o);
const nape=(x,y,z,o,low,k)=>I(I(skull(x,y,z,o),max(y-1275,low-y+(x-380)*.25),10),max(x-468+(1262-y)*k,-1e3),12);
const tail=(x,y,z,P,R)=>{let d=1e9;for(let i=0;i<P.length-1;i++)d=U(d,cap(x,y,z,[...P[i],0],[...P[i+1],0],R[i],R[i+1]),10);return d};
const PT=[[352,1262],[316,1264],[284,1240],[258,1200],[238,1156],[226,1118]],PR=[9,15,20,20,15,4];
const pony=(x,y,z)=>U(nape(x,y,z,6,1212,.25),tail(x,y,z,PT,PR)+1.6*sin(z*.75+y*.03)*ss(3,9,hypot(z,x-250)),12);
const BT=[[354,1240],[336,1206],[318,1170],[290,1140],[256,1118],[222,1100]];
const braid=(x,y,z)=>{let d=nape(x,y,z,6,1200,.25);let l=0;for(let i=0;i<BT.length-1;i++){const[a,b]=BT[i],[c,e]=BT[i+1],L=hypot(c-a,e-b),n=2;for(let k=0;k<n;k++){const t=(k+.5)/n,s=(i*n+k)%2?1:-1,q=i*n+k;d=U(d,ell(x-mix(a,c,t),y-mix(b,e,t),z-s*5,17-q*.7,15-q*.6,13-q*.55),4)}}return d};
const curls=(x,y,z)=>nape(x,y,z,15,1196,.55)+4.5*lump(x,y,z,.17);
const crop=(x,y,z)=>nape(x,y,z,4.5,1216,.12)+.8*lump(x,y,z,.35);
// ---- hand closed around the bar, on the hoods or in the drops; made at the origin: bar along x, back of the hand up
function fist(x,y,z){let d=ell(x+14,y-13,z,40,20,40);d=U(d,cap(x,y,z,[-62,6,0],[-26,13,0],25,27),18);
 for(let i=0;i<4;i++){const c=-27+i*18.5,r=[9.6,10.4,10.2,8.8][i],l=[0,5,3,-4][i];d=U(d,cap(x,y,z,[12,20,c],[34+l,8,c],r+1.5,r),7);d=U(d,cap(x,y,z,[34+l,8,c],[30+l,-19,c],r,r-.7),5);d=U(d,cap(x,y,z,[30+l,-19,c],[7,-25,c],r-.7,r-1.6),4)}
 d=U(d,cap(x,y,z,[-22,4,-34],[14,-14,-38],11,9.5),10);return U(d,cap(x,y,z,[14,-14,-38],[24,-24,-18],9.5,8),5)}

// ---- from formula to triangles: only the cubes near the surface are looked at
export function skin(f,box,h){const[x0,y0,z0,x1,y1,z1]=box,nx=Math.ceil((x1-x0)/h)+2,ny=Math.ceil((y1-y0)/h)+2,nz=Math.ceil((z1-z0)/h)+2,V=new Float32Array(nx*ny*nz).fill(1),B=6,at=(i,j,k)=>(k*ny+j)*nx+i,X=i=>x0+(i-.5)*h,Y=j=>y0+(j-.5)*h,Z=k=>z0+(k-.5)*h;
 for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const d=f(X(i+B/2),Y(j+B/2),Z(k+B/2)),far=abs(d)>B*h*1.8+6;for(let c=k;c<min(nz,k+B);c++)for(let b=j;b<min(ny,j+B);b++)for(let a=i;a<min(nx,i+B);a++)V[at(a,b,c)]=far?d:f(X(a),Y(b),Z(c))}
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],T=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,n=0,sx=0,sy=0,sz=0;const v=[];for(let q=0;q<8;q++){v[q]=V[at(i+(q&1),j+(q>>1&1),k+(q>>2))];if(v[q]<0)m|=1<<q}if(!m||m===255)continue;
  for(const[a,b]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]])if((v[a]<0)!==(v[b]<0)){const t=v[a]/(v[a]-v[b]);sx+=mix(a&1,b&1,t);sy+=mix(a>>1&1,b>>1&1,t);sz+=mix(a>>2,b>>2,t);n++}
  id[at(i,j,k)]=P.length/3;P.push(X(i+sx/n),Y(j+sy/n),Z(k+sz/n))}
 const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0)return;flip?T.push(a,c,b,b,c,d):T.push(a,b,c,b,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=V[at(i,j,k)]<0;if(s!==V[at(i+1,j,k)]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j-1,k)],id[at(i,j,k)],!s);if(s!==V[at(i,j+1,k)]<0)quad(id[at(i-1,j,k-1)],id[at(i,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],s);if(s!==V[at(i,j,k+1)]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i-1,j,k)],id[at(i,j,k)],!s)}
 return{P:new Float32Array(P),T:new Uint32Array(T)}}
// a limb as rings of points; closed at both ends
function rings(r,y0,y1,ny,na){const P=[],T=[];const ys=[];for(let j=0;j<=ny;j++)ys.push(mix(y0,y1,j/ny));P.push(0,y0,0);const e=(y1-y0)/ny;
 const full=y=>{const R=60;return y<y0+R?sqrt(max(.0,1-((y0+R-y)/R)**2)):1};for(const y of ys)for(let i=0;i<na;i++){const o=i/na*2*PI,q=r(y,o)*max(.05,full(y));P.push(q*cos(o),y,q*sin(o))}P.push(0,y1,0);const N=P.length/3-1;
 for(let i=0;i<na;i++){const n=(i+1)%na;T.push(0,1+i,1+n);T.push(N,N-na+n,N-na+i);for(let j=0;j<ny;j++){const a=1+j*na+i,b=1+j*na+n,c=a+na,d=b+na;T.push(a,c,b,b,c,d)}}return{P:new Float32Array(P),T:new Uint32Array(T)}}
const grad=(f,x,y,z,e)=>{const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=hypot(a,b,c)||1;return[a/l,b/l,c/l]};
// how open a point is to the sky around it, measured in the formula itself
const open=(f,p,n,r)=>{let o=0,w=0;for(let i=1;i<=5;i++){const s=r*i/5,k=1/2**(i-1);o+=k*max(0,s-f(p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s))/s;w+=k}return clamp(1-1.15*o/w,.12,1)};
await MS.ready;
export const shapes={U,I,S,ell,cap,rot,mix,ss,clamp,G,rings,limbf:r=>(x,y,z)=>hypot(x,z)-r(y,atan2(z,x)),join:l=>join(l)};
export function build(f,m,{tris,err=.02,e=1,code,mark=()=>[0,0,0],ao=30,sky=f}){
 // pull the points onto the surface, then keep as many as asked for
 const{P,T}=m;for(let i=0;i<P.length;i+=3)for(let k=0;k<2;k++){const d=f(P[i],P[i+1],P[i+2]);if(abs(d)>6)break;const n=grad(f,P[i],P[i+1],P[i+2],e);for(let q=0;q<3;q++)P[i+q]-=n[q]*d*.8}
 const N=new Float32Array(P.length),A=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){N.set(grad(f,P[i],P[i+1],P[i+2],e),i);A.set(mark(P[i],P[i+1],P[i+2]).map(v=>v/255),i)}
 const at=new Float32Array(P.length*2);for(let i=0;i<P.length/3;i++){at.set(N.subarray(i*3,i*3+3),i*6);at.set(A.subarray(i*3,i*3+3),i*6+3)}
 const[ix]=T.length/3>tris?MS.simplifyWithAttributes(T,P,3,at,6,[.35,.35,.35,0,1.2,.6],null,tris*3,err,['LockBorder'].slice(1)):[T];
 const re=new Map(),v=[],o=[];for(const i of ix){let k=re.get(i);if(k===undefined){k=v.length;re.set(i,k);const p=[P[i*3],P[i*3+1],P[i*3+2]],n=grad(f,...p,e);v.push({p,n,mark:mark(...p),ao:open(sky,p,n,ao),code})}o.push(k)}return{v,ix:o}}
const join=l=>{const v=[],ix=[];for(const m of l){const b=v.length;v.push(...m.v);for(const i of m.ix)ix.push(i+b)}return{v,ix}};
const limbf=r=>(x,y,z)=>hypot(x,z)-r(y,atan2(z,x));
// mark = [which choice the piece belongs to, hollow or not, spare]: kind*16+number, kind 1 helmet, 2 eyes, 3 hair
const dark=(q,k)=>(x,y,z)=>[k,clamp(.5-q(x,y,z)/4,0,1)*255,0];
export function parts(grade,only){const H=grade==='hi',n=(a,b)=>H?a:b,h=n(1,1.7),out={},E=n(.02,.12);
 const TB=[-370,735,-235,470,1290,235];out.torso=build(torso,skin(torso,TB,h*5),{tris:n(6200,1150),e:4,code:1,ao:70});
 const lf=limbf(leg),af=limbf(arm);out.leg=build(lf,rings(leg,-88,985,n(64,30),n(40,18)),{tris:n(4300,960),e:3,code:5,ao:40});out.arm=build(af,rings(arm,-60,655,n(46,22),n(32,14)),{tris:n(2900,620),e:3,code:8,ao:30});
 const both=(x,y,z)=>min(shoe(x,y,z),dials(x,y,z)),SB=[-80,-130,-60,225,50,60];out.shoe=join([build(shoe,skin(shoe,SB,h*2.2),{tris:n(2500,520),err:E,e:1.2,code:7,ao:14,sky:both}),build(dials,skin(dials,[30,-75,-18,120,-10,18],h*1.3),{tris:n(500,50),err:E,e:.5,code:7,mark:()=>[0,255,0],ao:8,sky:both})]);
 const HB=[255,1195,-105,625,1425,105],A=(x,y,z)=>S(rim(aero(x,y,z),x,y,z),ports(x,y,z),2.5),R=(x,y,z)=>S(rim(road(x,y,z),x,y,z),chan(x,y,z),3);
 const TBX=[160,1195,-105,625,1425,105],rim2=(d,x,y,z)=>S(I(d,deep(x)-y,6),inner(x,y,z),3),TT=(x,y,z)=>S(rim(trial(x,y,z),x,y,z),nose(x,y,z),2),wch=(x,y,z)=>max(wideSlits(x,y,z),-(trail(x,y,z)+10)),TR=(x,y,z)=>min(S(rim2(trail(x,y,z),x,y,z),wch(x,y,z),3),peak(x,y,z)),PB=[255,1195,-105,665,1425,105];
 const gl=(q,c,k,t)=>{const p={...q,th:n(1.7,3.2)};return build((x,y,z)=>plate(x,y,z,p),skin((x,y,z)=>plate(x,y,z,p),[455,1195,-100,640,1340,100],h*n(1.25,1.8)),{tris:t,err:n(.006,.12),e:.6,code:4,mark:()=>[k,c,0],ao:6})};
 const fr=(f,k,t)=>build(f,skin(f,[420,1250,-95,640,1325,95],h*1.5),{tris:t,err:E,e:.5,code:4,mark:()=>[k,255,0],ao:6});
 const ha=(f,k,t,b)=>build(f,skin(f,b,h*2.4),{tris:t,err:E,e:2,code:6,mark:()=>[k,0,0],ao:16});
 const M=(x,y,z)=>S(rim(aero(x,y,z),x,y,z),ports(x,y,z),2.5);
 out.head=join([build(R,skin(R,HB,h*1.7),{tris:n(7600,900),e:1,code:3,mark:dark(chan,16),ao:20,err:n(.008,.2)}),build(A,skin(A,HB,h*2),{tris:n(5200,700),e:1,err:n(.008,.2),code:3,mark:dark(ports,17),ao:20}),
  build(TT,skin(TT,TBX,h*2),{tris:n(5200,700),e:1,err:n(.008,.2),code:3,mark:dark(nose,18),ao:20}),build(TR,skin(TR,PB,h*1.7),{tris:n(6800,900),e:1,err:n(.008,.2),code:3,mark:dark(wch,19),ao:20}),
  gl(G1,0,33,n(1700,110)),fr(frame1,33,n(560,90)),gl(G2,0,34,n(1300,90)),fr(frame2,34,n(560,90)),gl(G3,0,35,n(1700,130)),
  ha(crop,49,n(700,120),[340,1195,-100,480,1290,100]),ha(pony,50,n(1400,200),[205,1095,-100,480,1300,100]),ha(braid,51,n(1500,220),[195,1075,-100,480,1300,100]),ha(curls,52,n(1500,220),[325,1175,-110,490,1295,110])]);
 {const shade=(x,y,z)=>min(visage(x,y,z),rim(aero(x,y,z),x,y,z));out.face=build(visage,skin(visage,FB,h*1.25),{tris:n(7600,1250),err:n(.004,.05),e:.6,code:2,ao:n(17,20),sky:shade})}
 out.fist=build(fist,skin(fist,[-95,-45,-60,60,50,60],h*2),{tris:n(3000,460),err:E,e:1,code:10,ao:14});
 return out}
// ---- three more helmets, in a file of their own (rider-src/helmets.mjs), all drawn for this game. They take their cue from what good-looking road helmets have in common, not from one product.
// a rounded slot from A to B that goes straight through the shell with half-axes r, wherever on it the point lies
const thru=(u,v,Z,r,A,B,ra,rb)=>{const k=1/hypot(u/r[0],v/r[1],Z/r[2]);return max(cap(u*k,v*k,Z*k,A,B,ra,rb),(1/k-1-.02)*-100-22)};
// small and round: three openings above the brow, two long slots on each side, a closed crown and open at the back
function round(x,y,z){const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let d=ell(u-2,v-1,z,150,101,95);d=U(d,ell(u+58,v+4,z,112,83,83),44);d=I(d,-158-u-v*.35,16);
 return d-2.6*G(v-22-(u+30)*.10-Z*.02,5)*ss(-150,-90,u)*ss(120,40,u)*ss(60,82,Z)}
const roundSlits=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z),a=atan2(v+20,u),o=hypot(u/150,v/101)-1;let q=1e9;
 for(const[zz,w,f,b]of[[0,14,.40,.98],[40,12.5,.46,1.02]]){const zc=zz*(1-.12*(a-.7)),wd=w*ss(f-.02,f+.16,a)*ss(b+.20,b-.10,a);q=min(q,max(abs(Z-zc)-wd,(-o-.20)*100,1-wd))}
 const E=[150,101,95];q=min(q,thru(u,v,Z,E,[62,62,70],[-34,78,60],8,4.5),thru(u,v,Z,E,[36,36,86],[-64,52,72],7.5,4.5));                       // the long slots
 for(const[zz,w]of[[0,13],[33,11]]){const wd=w*ss(2.02,2.22,a)*ss(2.86,2.58,a);q=min(q,max(abs(Z-zz)-wd,(-o-.20)*100,1-wd))}return q};
// smooth and low: one wide mouth in front, a slim one above each temple, a tail that is cut off square
function sleek(x,y,z){const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let d=ell(u,v,z,160,95,93);d=U(d,ell(u+70,v+1,z,132,72,75),46);d=I(d,-176-u-v*.12,6);
 d-=2.4*G(Z-52-(u+20)*.10,7)*ss(-170,-120,u)*ss(110,30,u);return d+1.8*G(v+6-(u+40)*.05,2.2)*ss(-60,-90,u)*ss(-168,-140,u)}
const sleekSlits=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);const E=[160,95,93];let q=thru(u,v,Z,E,[151,30,0],[143,29,30],8.5,7);q=min(q,thru(u,v,Z,E,[104,48,55],[36,72,57],7,4.5));q=min(q,cap(u,v,Z,[-190,20,0],[-108,30,0],15,9),cap(u,v,Z,[-190,4,34],[-112,14,36],11,7));return q};
// round as a bowl, with two raised lines from brow to neck and drop-shaped openings between and beside them
function lines(x,y,z){const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z);let d=ell(u,v-1,z,147,104,99);d=U(d,ell(u+38,v+6,z,112,90,90),40);d=I(d,-150-u-v*.2,24);
 return d-4.2*ss(9,4,abs(Z-29+u*.03))*ss(-10,30,v+(abs(u)-60)*.3)}
const lineSlits=(x,y,z)=>{const[u,v]=rot(x-HC[0],y-HC[1],-tilt),Z=abs(z),a=atan2(v+20,u),o=hypot(u/147,v/104)-1;let q=1e9;
 for(const[f,b,w]of[[.42,.86,13],[1.06,1.46,12],[1.72,2.10,12],[2.32,2.66,12]]){const wd=w*ss(f-.10,f+.12,a)*ss(b+.10,b-.10,a);q=min(q,max(Z-wd,(-o-.20)*100,1-wd))}
 const E=[147,104,99];q=min(q,thru(u,v,Z,E,[96,42,64],[62,66,62],9.5,4.5),thru(u,v,Z,E,[30,54,82],[-14,72,70],9.5,4.5),thru(u,v,Z,E,[-44,48,81],[-84,56,60],9.5,4.5));return q};
// the seal's top hat in a size for people: an oval crown over the whole hair, the brim just above the brows and the ears. v runs up from the brim
const TOP=[446,1322],topIn=(x,y,z)=>{const[u,v]=rot(x-TOP[0],y-TOP[1],.09),[w,q]=rot(z,v,.05);return[u,q,w]};const oval=(u,w)=>hypot(u/1.20,w),flare=v=>mix(94,106,clamp((v+10)/150))-4*G(v-58,40);
const crown=(x,y,z)=>{const[u,v,w]=topIn(x,y,z);return I(oval(u,w)-flare(v),max(v-138,-12-v),8)},brimUp=(x,y,z)=>{const[u,v,w]=topIn(x,y,z),r=oval(u,w),k=ss(92,142,r),h=15*(w/140)**2*k-9*(u/160)**2*k;return I(r-142,abs(v-h)-4.6,4.5)},topHat=(x,y,z)=>U(crown(x,y,z),brimUp(x,y,z),11);
const ribbon=(x,y,z)=>{const[u,v,w]=topIn(x,y,z),r=oval(u,w);return I(I(r-flare(v)-2.6,flare(v)-8-r,1),abs(v-29)-18,2)};
const seg=(p,q,a,b)=>{const X=b[0]-a[0],Y=b[1]-a[1],t=clamp(((p-a[0])*X+(q-a[1])*Y)/(X*X+Y*Y));return hypot(p-a[0]-X*t,q-a[1]-Y*t)};
const letters=s=>(x,y,z)=>{const d=crown(x,y,z);if(abs(d)>12)return abs(d);const[u,v,w]=topIn(x,y,z),p=-s*atan2(w*s,u*s)*108,q=v-86;if(u*s<=0)return 20;const m=min(seg(p,q,[-30,24],[-54,0]),seg(p,q,[-54,0],[-30,-24]),seg(p,q,[30,24],[54,0]),seg(p,q,[54,0],[30,-24]),seg(p,q,[11,32],[-11,-32]));return I(m-5.2,abs(d)-2.2,1.6)};
export function tallHat(grade){const H=grade==='hi',n=(a,b)=>H?a:b,h=n(1,1.7),B=[255,1255,-190,665,1500,190],one=(f,q,s,t,o)=>build(f,skin(f,B,h*s),{tris:t,e:1,err:n(.012,.03),code:11,mark:()=>[23,q,0],...o});
 return join([one(topHat,0,3.2,n(1500,320),{ao:30,err:n(.014,.03)}),one(ribbon,120,n(2.2,3.2),n(560,150),{ao:10,sky:topHat}),one(letters(1),255,n(1.6,2.4),n(520,110),{e:.6,ao:255}),one(letters(-1),255,n(1.6,2.4),n(520,110),{e:.6,ao:255})])}
export function caps(grade){const H=grade==='hi',n=(a,b)=>H?a:b,h=n(1,1.7),B=[255,1195,-110,625,1430,110],one=(f,q,k,t)=>{const R=(x,y,z)=>S(rim(f(x,y,z),x,y,z),max(q(x,y,z),-(f(x,y,z)+11)),3);return build(R,skin(R,B,h*1.7),{tris:n(t,820),e:1,err:n(.008,.2),code:3,mark:dark(q,k),ao:20})};
 return join([one(round,roundSlits,20,6200),one(sleek,sleekSlits,21,5200),one(lines,lineSlits,22,6400),tallHat(grade)])}
