// The seal in the top hat, after the author's own mascot, as formulas: node rider-src/seal.mjs makes game/seal.json. Needs the npm package meshoptimizer.
// Units mm. Body and head stand in the rider's own space (x forward, y up, z to the right); a limb starts at its joint, a flipper at the wrist or the ankle.
import fs from 'node:fs';import {MeshoptEncoder as E} from 'meshoptimizer';import {build,skin,shapes} from './sculpt.mjs';
const {U,I,S,ell,cap,rot,mix,ss,G,rings,limbf,join}=shapes,{min,max,abs,hypot,cos,sin,PI,atan2,exp}=Math;
await E.ready;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),root=c=>c.map(v=>Math.sqrt(Math.max(0,v<=.04045?v/12.92:((v+.055)/1.055)**2.4))*255);   // the shader squares it again
const WHITE=hex('#faf6ee'),SHADE=hex('#cbd3da'),GREY=hex('#aeb9c4'),SLATE=hex('#7d8b9b'),SPOT=hex('#93a0ae'),INK=hex('#16233c'),EYE=hex('#0d1220'),IRIS=hex('#2c4767'),GLINT=hex('#ffffff'),BLUSH=hex('#fbc6c4'),HAT=hex('#132747'),IN=hex('#0c1830'),BAND=hex('#2fb56c'),SIGN=hex('#f2f5f7');
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),paint=c=>()=>root(c);

// ---- body: one round shape from the saddle to the neck, like a pear lying down, with a tail behind the saddle
export function body(x,y,z){let d=ell(x+118,y-862,z,280,278,296);d=U(d,ell(x-60,y-930,z,268,268,276),160);d=U(d,ell(x-222,y-1030,z,200,200,226),150);
 const Z=abs(z);d=U(d,ell(x+78,y-735,Z-118,150,135,100),110);                                             // where the hind legs begin
 d=U(d,ell(x-232,y-968,Z-120,130,130,120),120);                                                               // and the front ones
 return d}
// a short stem, and on it two round lobes side by side that stand up like a small heart. The game wags it (seal.js)
const TAIL=[-404,968],UP=1.02;
const tail=(x,y,z)=>{const Z=abs(z),[u,v]=rot(x-TAIL[0],y-TAIL[1],PI-UP);let d=cap(x,y,z,[-330,905,0],[-400,962,0],66,34);const a=.56,p=u*cos(a)+Z*sin(a),q=-u*sin(a)+Z*cos(a);d=U(d,ell(p-74,v,q,88,28,57),22);return d};
const lump=(x,y,z)=>U(body(x,y,z),tail(x,y,z),40);
// how far along the body: 0 at the hips, 390 at the shoulders. The jersey goes from WAIST to the neck and has a hoop in the second colour
const along=(x,y)=>(x+118)*.91+(y-862)*.414,WAIST=-78,HOOP=[128,206];
const cloud=(x,y,z)=>blend(blend(WHITE,GREY,.62*ss(900,1090,y-x*.35)),SLATE,.55*ss(1010,1130,y-(x+404)*.2)*ss(-380,-430,x));
const jersey=(x,y,z,o=9)=>I(body(x,y,z)-o,WAIST-along(x,y)-5*sin(z*.03)*0,7),bare=(x,y,z)=>I(lump(x,y,z),along(x,y)-WAIST-14,3),hoop=(x,y,z)=>{const s=along(x,y);return I(I(body(x,y,z)-12.5,-body(x,y,z)-14,1),abs(s-(HOOP[0]+HOOP[1])/2)-(HOOP[1]-HOOP[0])/2,3)},hem=(x,y,z)=>I(I(body(x,y,z)-13,-body(x,y,z)-14,1),abs(along(x,y)-WAIST-9)-11,4);
// ---- head: round like a rice ball, widest low down where the cheeks are; the muzzle hardly stands out
const HX=398,HY=1236;
export function skull(x,y,z){const u=x-HX,v=y-HY,Z=abs(z);let d=ell(u+2,v,z,176,157,196);d=U(d,ell(u+4,v+62,Z-58,156,112,150),90);                      // full cheeks, which go on under the chin
 d=U(d,ell(u-150,v+52,Z-25,50,34,40),30);                                                                                                            // the two halves of the muzzle
 d=U(d,ell(u+100,v+105,z,150,130,160),90);return d}                                                                                                   // back of the neck, inside the body
// ---- the hat, a little to the back and to one side. In its own axes: v up from the brim
const HO=[HX-32,HY+137,0],TA=.14,TS=.13;const inHat=(x,y,z)=>{const[a,b]=rot(x-HO[0],y-HO[1],TA),[c,e]=rot(z-HO[2],b,TS);return[a,e,c]};
const R0=104,R1=122,HH=150,wall=v=>mix(R0,R1,ss(-20,HH+40,v))-5*G(v-70,50);
const crown=(x,y,z)=>{const[u,v,w]=inHat(x,y,z),r=hypot(u*.97,w);let d=I(r-wall(v),max(v-HH-3*ss(R1,20,r)*0,-14-v),9);return d};
const brim=(x,y,z)=>{const[u,v,w]=inHat(x,y,z),r=hypot(u*.94,w*1.02),h=18*(w/174)**2*ss(60,174,r)-8*(u/174)**2*ss(60,174,r);return I(r-174,abs(v-h)-6.5,6)};
const hat=(x,y,z)=>U(crown(x,y,z),brim(x,y,z),14);
const band=(x,y,z)=>{const[u,v,w]=inHat(x,y,z),r=hypot(u*.97,w);return I(I(r-wall(v)-3.2,wall(v)-10-r,1),abs(v-34)-22,2.5)};
const hatColour=(x,y,z)=>{const[u,v]=inHat(x,y,z);return root(blend(HAT,IN,v<-3?1:0))};
// lines that lie on a surface: f is the surface, l the points of the line in two flat measures of a place
const line=(f,at,l,w,h=2.6)=>(x,y,z)=>{const d=f(x,y,z);if(abs(d)>14)return abs(d);const[p,q,ok=1]=at(x,y,z);if(ok<=0)return 20;let m=1e9;for(let i=0;i<l.length-1;i++){const[a,b]=l[i],[c,e]=l[i+1],X=c-a,Y=e-b,t=max(0,min(1,((p-a)*X+(q-b)*Y)/(X*X+Y*Y)));m=min(m,hypot(p-a-X*t,q-b-Y*t))}return I(m-w,abs(d)-h,2)};
const arc=(cx,cy,r,a0,a1,sy=1,n=9)=>Array.from({length:n},(_,i)=>{const a=mix(a0,a1,i/(n-1));return[cx+r*cos(a),cy+r*sin(a)*sy]});
// a place on the surface, seen from inside the body in a given direction
const on=(f,o,dir)=>{const n=hypot(...dir),d=dir.map(v=>v/n);let t=20;while(f(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t)<0&&t<600)t+=1;return o.map((v,i)=>v+d[i]*t)};
const EZ=80,EY=-1;   // how far apart the eyes are, and how high
const front=(x,y,z)=>[z,y-HY,x-HX],front2=(x,y,z)=>[abs(z),y-HY,x-HX];
const eyes=line(skull,front2,arc(EZ,-14,42,PI*.06,PI*.94,.95),8.6,3.6);                                                 // closed, smiling: when it wins, and for a blink
// a flat drop on the surface at a place of the face, w wide, h high, turned to look out from it. lift: how far it stands out
const drop=(side,z0,y0,w,h,deep,lift=0)=>{const o=on(skull,[HX,HY,0],faceDir(z0*side,y0)),e=2,gr=[[e,0,0],[0,e,0],[0,0,e]].map(d=>skull(o[0]+d[0],o[1]+d[1],o[2]+d[2])-skull(o[0]-d[0],o[1]-d[1],o[2]-d[2])),n=hypot(...gr),N=gr.map(v=>v/n),q=hypot(N[0],N[2]),A=[-N[2]/q,0,N[0]/q],B=[A[1]*N[2]-A[2]*N[1],A[2]*N[0]-A[0]*N[2],A[0]*N[1]-A[1]*N[0]].map(v=>-v);
 return(x,y,z)=>{const a=x-o[0],b=y-o[1],c=z-o[2];return ell(a*A[0]+b*A[1]+c*A[2],a*B[0]+b*B[1]+c*B[2],a*N[0]+b*N[1]+c*N[2]-lift,w,h,deep)}};
// the same, but bent with the face: it follows the surface and ends in a soft edge, out mm above it
const shell=(side,z0,y0,w,h,out,soft=2)=>{const o=on(skull,[HX,HY,0],faceDir(z0*side,y0)),e=2,gr=[[e,0,0],[0,e,0],[0,0,e]].map(d=>skull(o[0]+d[0],o[1]+d[1],o[2]+d[2])-skull(o[0]-d[0],o[1]-d[1],o[2]-d[2])),n=hypot(...gr),N=gr.map(v=>v/n),q=hypot(N[0],N[2]),A=[-N[2]/q,0,N[0]/q],B=[A[1]*N[2]-A[2]*N[1],A[2]*N[0]-A[0]*N[2],A[0]*N[1]-A[1]*N[0]].map(v=>-v);
 return(x,y,z)=>{const a=x-o[0],b=y-o[1],c=z-o[2],r=(hypot((a*A[0]+b*A[1]+c*A[2])/w,(a*B[0]+b*B[1]+c*B[2])/h)-1)*min(w,h);if(r>16||abs(a*N[0]+b*N[1]+c*N[2])>40)return max(r,16);const d=skull(x,y,z);return I(I(d-out,r,soft),-d-5,1)}};
const faceDir=(z,y)=>[Math.sqrt(max(.05,1-(z/196)**2-(y/170)**2))*176,y,z];
const pair=f=>{const a=f(1),b=f(-1);return(x,y,z)=>z>0?a(x,y,z):b(x,y,z)};
const bigEyes=pair(s=>shell(s,EZ,EY,40,48,7.5,9)),iris=pair(s=>shell(s,EZ,EY-22,23,15,8.3,1.5)),glint=pair(s=>{const a=shell(s,EZ+s*10,EY+18,14,16.5,9.4,2),b=shell(s,EZ-s*13,EY-15,7,8,9.6,2);return(x,y,z)=>min(a(x,y,z),b(x,y,z))}),blush=pair(s=>shell(s,131,-62,42,29,1.1,.6));
// the blush fades out towards its edge
const BL=[1,-1].map(s=>on(skull,[HX,HY,0],faceDir(131*s,-62))),blushing=(x,y,z)=>{const o=BL[z>0?0:1],r=hypot((x-o[0])*.8,(z-o[2]),(y-o[1])*1.45)/40;return root(blend(BLUSH,WHITE,ss(.25,.86,r)))};
// two small brows like those of a seal pup
const brows=line(skull,front2,[[70,75],[80,76.5]],7,2.4);
const mouth=line(skull,front2,arc(17,-58,17,-PI*.97,-PI*.02,1.05),5,3);
const NX=on(skull,[HX,HY-31,0],[1,0,0])[0],nose=(x,y,z)=>ell(x-NX+4,y-HY+31,z,16,13.5*(1-.16*Math.sign(y-HY+31)),21);
const sign=(s)=>{const at=(x,y,z)=>{const[u,v,w]=inHat(x,y,z);return[-s*atan2(w*s,u*s)*R1*s,v-98,u*s]};const L=[[[-38,30],[-67,0],[-38,-30]],[[38,30],[67,0],[38,-30]],[[14,40],[-14,-40]]].map(l=>line(crown,at,l,6.4,2.4));return(x,y,z)=>min(L[0](x,y,z),L[1](x,y,z),L[2](x,y,z))};
const hairs=[];for(const s of[1,-1])for(const[a,b]of[[17,30],[-1,6],[-18,-18]]){const P=[HX+150,HY-50+a*.55,s*78],m=[HX+156,HY-46+a+b*.35,s*146],e=[HX+124,HY-50+a+b*.8,s*(214-abs(b)*.3)];hairs.push([P,m,e])}
const whiskers=(x,y,z)=>{let d=1e9;for(const[a,m,e]of hairs)d=min(d,cap(x,y,z,a,m,3.3,2.8),cap(x,y,z,m,e,2.8,1.3));return d};
const spots=(f,l,h)=>(x,y,z)=>{let m=1e9;for(const[a,b,c,r]of l)m=min(m,hypot(x-a,y-b,z-c)-r);return m>20?m:I(m,abs(f(x,y,z)+3)-3-h,h)};
const BACK=[[-1,.35,.75,30],[-1,.02,.95,22],[-1,.55,.35,20],[-1,-.12,.60,18],[-1,.30,-.80,28],[-1,.60,-.35,22],[-1,-.05,-.95,20]].map(([a,b,c,r])=>[...on(body,[-120,930,0],[a,b,c]),r]);
const NAPE=[[-.75,-.05,.9,16],[-.95,.12,.55,14],[-.55,-.3,1,14],[-.8,-.05,-.85,16],[-1,.1,-.4,12]].map(([a,b,c,r])=>[...on(skull,[HX,HY,0],[a,b,c]),r]);
// ---- limbs: short and thick, narrowing towards the flipper. o = 0 is the outside of the bend
const taper=l=>y=>{let i=0;while(i<l.length-2&&y>l[i+1][0])i++;const[a,p]=l[i],[b,q]=l[i+1];return mix(p,q,ss(a,b,y))};
export const LEG=[410,410],ARM=[238,232];
const LR=taper([[-90,88],[50,94],[230,76],[420,59],[640,51],[800,47],[900,46]]),AR=taper([[-65,88],[40,100],[160,88],[240,76],[380,66],[480,58],[520,54]]);
const leg=(y,o)=>LR(y)*(1+.05*cos(o)),arm=(y,o)=>AR(y)*(1-.10*cos(2*o));
// ---- flippers. Hind: on the pedal, broad in front with two notches. Front: laid over the brake hood
const foot=(x,y,z)=>{const w=mix(58,82,ss(-20,120,x));let d=cap(x,y,z,[0,14,0],[10,-34,0],47,50);d=U(d,ell(x-56,y+72,z,118,40,w),52);
 // three round toes
 const t=.5+.5*cos(z*2*PI/52);d+=9*(1-t)*ss(96,176,x);return I(d,-109-y,7)};
const paw=(x,y,z)=>{let d=cap(x,y,z,[-20,0,0],[26,2,0],58,58);return U(d,ell(x-54,y-3,z,86,48,70),40)};
const cuff=(y0,y1,o,limb=arm)=>(x,y,z)=>{const d=hypot(x,z)-limb(y,atan2(z,x));return I(I(d-o,-d-12,1),max(y0-y,y-y1),3)};

function pack({v,ix},mr){const T=new Uint32Array(ix),[map,n]=E.reorderMesh(T,true,true),w=new Array(n);v.forEach((q,i)=>{if(map[i]!==0xffffffff)w[map[i]]=q});const p=new Int16Array(n*4),o=new Int8Array(n*4),a=new Uint8Array(n*8);
 w.forEach((q,i)=>{for(let k=0;k<3;k++){p[i*4+k]=Math.round(q.p[k]*20);o[i*4+k]=Math.round(q.n[k]*127);a[i*8+k]=Math.round(max(0,min(255,q.mark[k])))}a[i*8+3]=q.mr[0]*255;a[i*8+4]=q.mr[1]*255;a[i*8+5]=q.code*10;a[i*8+6]=Math.round(q.ao*255)});
 const b=(x,s)=>Buffer.from(E.encodeVertexBufferLevel(new Uint8Array(x.buffer),n,s,2,0)).toString('base64');return{n,m:T.length,p:b(p,8),o:b(o,4),i:Buffer.from(E.encodeIndexBuffer(new Uint8Array(T.buffer),T.length,4)).toString('base64'),a:b(a,8)}}
export function parts(grade){const H=grade==='hi',n=(a,b)=>H?a:b,h=n(1,1.7),out={},err=n(.006,.06);
 const as=(m,mr=[0,.62],code=0)=>{for(const q of m.v){q.mr=mr;q.code=code}return m},make=(f,box,step,tris,mark,o={},mr,code)=>as(build(f,skin(f,box,h*step),{tris,err,e:2,code:0,mark,ao:50,...o}),mr,code);
 // thin patches of colour take the light of the skin they lie on, so that no edge shows
 const off=f=>(x,y,z)=>f(x,y,z)+8,flush=(f,m)=>{for(const q of m.v){const g=[0,1,2].map(i=>{const a=[...q.p],b=[...q.p];a[i]+=2;b[i]-=2;return f(...a)-f(...b)}),n=hypot(...g);q.n=g.map(v=>v/n)}return m};
 const SK=(x,y,z)=>min(skull(x,y,z),hat(x,y,z)),FUR=[0,.66],GLOSS=[0,.35],JERSEY=[0,.58],FELT=[0,.55],fat=(f,d)=>H?f:(x,y,z)=>f(x,y,z)-d;   // thin things are a little thicker on the coarse model, so that its flat faces do not swallow them
 out.body=join([make(bare,[-600,480,-370,130,1300,370],6,n(1300,270),(x,y,z)=>root(cloud(x,y,z)),{e:4,sky:lump},FUR),make(jersey,[-330,480,-370,470,1300,370],6,n(1500,280),paint([1,1,1]),{e:4},JERSEY,1),
  make(fat(hoop,5),[-250,480,-370,470,1300,370],n(4,6),n(700,140),paint([1,1,1]),{e:2,ao:30,err:n(.014,.05)},JERSEY,2),make(fat(hem,5),[-400,480,-370,250,1300,370],n(4,6),n(600,130),paint([1,1,1]),{e:2,ao:30,err:n(.014,.05)},JERSEY,2),
  flush(body,make(spots(body,BACK,n(1.5,2)),[-460,560,-350,-60,1290,350],n(2.4,4.2),n(420,80),paint(SPOT),{e:.8,ao:12,sky:off(body),err:n(.012,.03)},FUR))]);
 out.head=join([make(skull,[110,980,-250,640,1420,250],5,n(1700,310),(x,y,z)=>root(blend(blend(WHITE,GREY,.66*ss(-30,-190,(x-HX)-(y-HY)*.55)),SHADE,.25*ss(1180,1090,y))),{e:3,sky:SK},FUR),
  make(hat,[160,1320,-215,600,1600,215],3.6,n(1500,320),hatColour,{e:1.2,ao:40,err:n(.014,.03)},FELT,1),make(fat(band,5),[215,1340,-150,540,1440,150],2.6,n(640,170),paint(BAND),{e:.8,ao:12,sky:hat},FELT,2),
  make(sign(1),[370,1410,-100,560,1570,100],n(1.7,2.6),n(560,110),paint(SIGN),{e:.6,ao:4,err:n(.012,.03)},FELT,3),make(sign(-1),[190,1380,-100,380,1560,100],n(1.7,2.6),n(560,110),paint(SIGN),{e:.6,ao:4,err:n(.012,.03)},FELT,3),
  make(eyes,[440,1190,-160,620,1320,160],n(1.6,2.6),n(420,90),paint(INK),{e:.6,ao:4,err:n(.012,.03)},GLOSS,5),
  make(bigEyes,[440,1180,-160,620,1300,160],n(1.5,3),n(640,110),paint(EYE),{e:.6,ao:12,sky:skull,err:n(.004,.03)},[0,.24],4),make(glint,[440,1180,-160,630,1300,160],n(1.1,1.9),n(300,56),paint(GLINT),{e:.4,ao:12,sky:skull,err:n(.005,.03)},[0,.3],4),flush(skull,make(fat(blush,3),[380,1120,-225,600,1250,225],n(1.8,3),n(420,110),blushing,{e:.6,ao:12,sky:off(skull),err:n(.006,.03)},FUR)),make(iris,[440,1150,-150,630,1260,150],n(1.3,2.2),n(260,50),paint(IRIS),{e:.4,ao:12,sky:skull,err:n(.005,.03)},[0,.3],4),make(brows,[440,1270,-130,600,1350,130],n(1.6,2.6),n(220,60),paint(SLATE),{e:.6,ao:12,sky:skull,err:n(.012,.03)},FUR),make(mouth,[490,1110,-80,650,1225,80],n(1.4,2.2),n(300,60),paint(INK),{e:.6,ao:4,err:n(.012,.03)},GLOSS),
  make(nose,[540,1170,-40,650,1250,40],n(1.8,3),n(300,60),paint(INK),{e:.8,ao:6},[0,.22]),make(fat(whiskers,1.6),[490,1130,-235,560,1290,235],n(1.7,2.2),n(420,170),paint(INK),{e:.5,ao:4,err:n(.014,.012)},GLOSS),
  flush(skull,make(spots(skull,NAPE,n(1.5,2)),[190,1100,-220,500,1360,220],n(2.4,4.2),n(300,80),paint(SPOT),{e:.8,ao:12,sky:off(skull),err:n(.012,.03)},FUR))]);
 const lf=limbf(leg),af=limbf(arm),K0=325,bareLeg=(x,y,z)=>I(lf(x,y,z),K0-20-y,3),shorts=(x,y,z)=>I(lf(x,y,z)-9,y-K0,5);
 out.leg=join([make(bareLeg,[-120,290,-120,120,880,120],n(6,8),n(900,260),(x,y)=>root(blend(WHITE,SLATE,.06*ss(200,520,y)+.72*ss(560,840,y))),{e:3,ao:30,sky:lf},FUR),make(shorts,[-130,-120,-130,130,360,130],n(6,8),n(560,170),paint([1,1,1]),{e:3,ao:30},JERSEY,1),make(fat(cuff(K0-24,K0+6,12,leg),5),[-130,270,-130,130,360,130],n(4,6),n(300,110),paint([1,1,1]),{e:2,ao:30},JERSEY,2)]);
 const bareArm=(x,y,z)=>I(af(x,y,z),150-y,3),sleeve=(x,y,z)=>I(af(x,y,z)-8,y-172,5);
 out.arm=join([make(bareArm,[-130,140,-130,130,520,130],n(5,7),n(700,190),(x,y)=>root(blend(WHITE,SLATE,.06+.70*ss(240,480,y))),{e:3,ao:30,sky:af},FUR),make(sleeve,[-140,-110,-140,140,190,140],n(5,7),n(500,160),paint([1,1,1]),{e:3,ao:30},JERSEY,1),make(fat(cuff(146,178,12),5),[-140,120,-140,140,200,140],n(4,6),n(300,110),paint([1,1,1]),{e:2,ao:30},JERSEY,2)]);
 out.foot=make(foot,[-100,-118,-130,260,115,130],3.4,n(700,200),(x)=>root(blend(blend(WHITE,SLATE,.80),INK,.10*ss(60,240,x))),{e:1.5,ao:18},FUR);
 out.paw=make(paw,[-105,-90,-95,170,90,95],2.8,n(600,170),(x)=>root(blend(blend(WHITE,SLATE,.76),INK,.10*ss(20,150,x))),{e:1.2,ao:14},FUR);return out}
if(import.meta.url==='file://'+process.argv[1]){const here=new URL('.',import.meta.url),out={},t=Date.now();for(const g of['hi','lo']){const q=parts(g);out[g]={};for(const k in q)out[g][k]=pack(q[k]);console.log(g,Object.entries(out[g]).map(([k,m])=>k+' '+m.m/3).join(', '),Date.now()-t)}
 const s=JSON.stringify(out);fs.writeFileSync(new URL('../game/seal.json',here),s);console.log((s.length/1e3).toFixed(0)+' kB')}
