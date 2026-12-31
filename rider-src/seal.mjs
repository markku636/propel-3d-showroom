// The seal in the top hat, after the author's own mascot, as formulas: node rider-src/seal.mjs makes game/seal.json. Needs the npm package meshoptimizer.
// Units mm. Body and head stand in the rider's own space (x forward, y up, z to the right); a limb starts at its joint, a flipper at the wrist or the ankle.
import fs from 'node:fs';import {MeshoptEncoder as E} from 'meshoptimizer';import {build,skin,shapes} from './sculpt.mjs';
const {U,I,S,ell,cap,rot,mix,ss,G,rings,limbf,join}=shapes,{min,max,abs,hypot,cos,sin,PI,atan2,exp}=Math;
await E.ready;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),root=c=>c.map(v=>Math.sqrt(Math.max(0,v<=.04045?v/12.92:((v+.055)/1.055)**2.4))*255);   // the shader squares it again
const WHITE=hex('#f6f5f2'),SHADE=hex('#c3cfdb'),SPOT=hex('#b3bac2'),INK=hex('#16233c'),EYE=hex('#0d1220'),GLINT=hex('#ffffff'),BLUSH=hex('#f8c4c8'),HAT=hex('#132747'),IN=hex('#0c1830'),BAND=hex('#2fb56c'),SIGN=hex('#f2f5f7');
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),paint=c=>()=>root(c);

// ---- body: one round shape from the saddle to the neck, like a pear lying down, with a tail behind the saddle
export function body(x,y,z){let d=ell(x+128,y-868,z,268,268,286);d=U(d,ell(x-60,y-930,z,262,264,268),160);d=U(d,ell(x-228,y-1030,z,190,192,218),130);
 const Z=abs(z);d=U(d,ell(x+62,y-708,Z-140,168,166,112),100);                                             // where the hind legs begin
 d=U(d,ell(x-250,y-950,Z-164,112,112,82),80);                                                               // and the front ones
 return d}
const tail=(x,y,z)=>{const Z=abs(z),[u,v]=rot(x+392,y-935,PI-.55);let d=cap(x,y,z,[-330,915,0],[-430,965,0],78,46);const a=.66,p=u*cos(a)+Z*sin(a),q=-u*sin(a)+Z*cos(a);d=U(d,ell(p-120,v,q,122,26,62),36);return d};
const lump=(x,y,z)=>U(body(x,y,z),tail(x,y,z),40);
const cloud=(x,y,z,n)=>blend(WHITE,SHADE,.50*ss(980,740,y-x*.2)+.25*ss(-300,-430,x));
// ---- head: round, with full cheeks
const HX=398,HY=1236;
export function skull(x,y,z){const u=x-HX,v=y-HY,Z=abs(z);let d=ell(u,v,z,172,156,192);d=U(d,ell(u-40,v+52,Z-70,126,92,112),64);                       // cheeks
 d=U(d,ell(u-146,v+42,Z-28,48,36,42),18);d=U(d,ell(u-132,v+74,z,44,24,34),24);                                                                      // the two halves of the muzzle, the chin
 d=U(d,ell(u+90,v+95,z,165,140,170),100);return d}                                                                                                    // back of the neck, inside the body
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
const EZ=82,EY=4;   // how far apart the eyes are, and how high
const front=(x,y,z)=>[z,y-HY,x-HX],front2=(x,y,z)=>[abs(z),y-HY,x-HX];
const eyes=line(skull,front2,arc(EZ,-6,38,PI*.06,PI*.94,.95),8.6,3.6);                                                 // closed, smiling: when it wins, and for a blink
// a flat drop on the surface at a place of the face, w wide, h high, turned to look out from it. lift: how far it stands out
const drop=(side,z0,y0,w,h,deep,lift=0)=>{const o=on(skull,[HX,HY,0],faceDir(z0*side,y0)),e=2,gr=[[e,0,0],[0,e,0],[0,0,e]].map(d=>skull(o[0]+d[0],o[1]+d[1],o[2]+d[2])-skull(o[0]-d[0],o[1]-d[1],o[2]-d[2])),n=hypot(...gr),N=gr.map(v=>v/n),q=hypot(N[0],N[2]),A=[-N[2]/q,0,N[0]/q],B=[A[1]*N[2]-A[2]*N[1],A[2]*N[0]-A[0]*N[2],A[0]*N[1]-A[1]*N[0]].map(v=>-v);
 return(x,y,z)=>{const a=x-o[0],b=y-o[1],c=z-o[2];return ell(a*A[0]+b*A[1]+c*A[2],a*B[0]+b*B[1]+c*B[2],a*N[0]+b*N[1]+c*N[2]-lift,w,h,deep)}};
const faceDir=(z,y)=>[Math.sqrt(max(.05,1-(z/196)**2-(y/170)**2))*176,y,z];
const pair=f=>{const a=f(1),b=f(-1);return(x,y,z)=>z>0?a(x,y,z):b(x,y,z)};
const bigEyes=pair(s=>drop(s,EZ,EY,31,40,13)),glint=pair(s=>{const a=drop(s,EZ+s*9,EY+15,10.5,12.5,3.4,11.4),b=drop(s,EZ-s*10,EY-16,5.5,6.5,3,11.6);return(x,y,z)=>min(a(x,y,z),b(x,y,z))}),blush=pair(s=>drop(s,126,-46,30,19,3.2,0));
const mouth=line(skull,front2,arc(17,-56,17,-PI*.98,-PI*.04,1),4.8,3);
const nose=(x,y,z)=>ell(x-HX-186,y-HY+22,z,17,14*(1-.15*Math.sign(y-HY+22)),22);
const sign=(s)=>{const at=(x,y,z)=>{const[u,v,w]=inHat(x,y,z);return[-s*atan2(w*s,u*s)*R1*s,v-98,u*s]};const L=[[[-38,30],[-67,0],[-38,-30]],[[38,30],[67,0],[38,-30]],[[14,40],[-14,-40]]].map(l=>line(crown,at,l,6.4,2.4));return(x,y,z)=>min(L[0](x,y,z),L[1](x,y,z),L[2](x,y,z))};
const hairs=[];for(const s of[1,-1])for(const[a,b]of[[8,30],[-10,6],[-26,-20]]){const P=[HX+146,HY-44+a*.6,s*66],m=[HX+134,HY-42+a+b*.35,s*150],e=[HX+108,HY-46+a+b,s*226];hairs.push([P,m,e])}
const whiskers=(x,y,z)=>{let d=1e9;for(const[a,m,e]of hairs)d=min(d,cap(x,y,z,a,m,2.9,2.4),cap(x,y,z,m,e,2.4,1.1));return d};
const spots=(f,l,h)=>(x,y,z)=>{let m=1e9;for(const[a,b,c,r]of l)m=min(m,hypot(x-a,y-b,z-c)-r);return m>20?m:I(m,abs(f(x,y,z)+3)-3-h,h)};
const BACK=[[-.8,1,.55,30],[-1,.62,.66,23],[-.45,1,.95,21],[-1,.95,.10,24],[-.85,.45,-.75,26],[-.7,1.05,-.45,23],[-1,.5,.05,18],[-.3,1,-.7,28],[-.2,1.1,.35,19]].map(([a,b,c,r])=>[...on(body,[-120,930,0],[a,b,c]),r]);
const NAPE=[[-.75,-.05,.9,16],[-.95,.12,.55,14],[-.55,-.3,1,14],[-.8,-.05,-.85,16],[-1,.1,-.4,12]].map(([a,b,c,r])=>[...on(skull,[HX,HY,0],[a,b,c]),r]);
// ---- limbs: short and thick, narrowing towards the flipper. o = 0 is the outside of the bend
const taper=l=>y=>{let i=0;while(i<l.length-2&&y>l[i+1][0])i++;const[a,p]=l[i],[b,q]=l[i+1];return mix(p,q,ss(a,b,y))};
export const LEG=[430,430],ARM=[238,232];
const LR=taper([[-90,110],[60,132],[250,122],[430,106],[640,90],[800,74],[900,66]]),AR=taper([[-65,82],[40,94],[160,86],[240,78],[380,66],[480,54],[520,50]]);
const leg=(y,o)=>LR(y)*(1+.05*cos(o)),arm=(y,o)=>AR(y)*(1-.10*cos(2*o));
// ---- flippers. Hind: on the pedal, broad in front with two notches. Front: laid over the brake hood
const foot=(x,y,z)=>{let d=cap(x,y,z,[0,20,0],[8,-46,0],66,56);const s=mix(48,88,ss(10,200,x));d=U(d,ell(x-84,y+80,z,132,30,s+8),46);d=S(d,min(cap(x,y,abs(z),[232,-84,29],[150,-84,20],11,6),1e9),5);return I(d,-109-y,4)};
const paw=(x,y,z)=>{const Y=y+.0030*max(0,x)**2;let d=cap(x,y,z,[-14,0,0],[24,2,0],52,46);d=U(d,ell(x-60,Y-2,z,88,32,58),30);return S(d,cap(x,Y,abs(z),[150,0,16],[98,0,13],7,4),4)};

function pack({v,ix},mr){const T=new Uint32Array(ix),[map,n]=E.reorderMesh(T,true,true),w=new Array(n);v.forEach((q,i)=>{if(map[i]!==0xffffffff)w[map[i]]=q});const p=new Int16Array(n*4),o=new Int8Array(n*4),a=new Uint8Array(n*8);
 w.forEach((q,i)=>{for(let k=0;k<3;k++){p[i*4+k]=Math.round(q.p[k]*20);o[i*4+k]=Math.round(q.n[k]*127);a[i*8+k]=Math.round(max(0,min(255,q.mark[k])))}a[i*8+3]=q.mr[0]*255;a[i*8+4]=q.mr[1]*255;a[i*8+5]=q.code*10;a[i*8+6]=Math.round(q.ao*255)});
 const b=(x,s)=>Buffer.from(E.encodeVertexBufferLevel(new Uint8Array(x.buffer),n,s,2,0)).toString('base64');return{n,m:T.length,p:b(p,8),o:b(o,4),i:Buffer.from(E.encodeIndexBuffer(new Uint8Array(T.buffer),T.length,4)).toString('base64'),a:b(a,8)}}
export function parts(grade){const H=grade==='hi',n=(a,b)=>H?a:b,h=n(1,1.7),out={},err=n(.006,.06);
 const as=(m,mr=[0,.62],code=0)=>{for(const q of m.v){q.mr=mr;q.code=code}return m},make=(f,box,step,tris,mark,o={},mr,code)=>as(build(f,skin(f,box,h*step),{tris,err,e:2,code:0,mark,ao:50,...o}),mr,code);
 const SK=(x,y,z)=>min(skull(x,y,z),hat(x,y,z)),FUR=[0,.66],GLOSS=[0,.35],FELT=[0,.55],fat=(f,d)=>H?f:(x,y,z)=>f(x,y,z)-d;   // thin things are a little thicker on the coarse model, so that its flat faces do not swallow them
 out.body=join([make(lump,[-600,500,-350,470,1300,350],6,n(2600,560),(x,y,z)=>root(cloud(x,y,z)),{e:4},FUR),make(spots(body,BACK,n(.7,1.6)),[-460,690,-310,330,1290,310],n(2.4,4.2),n(620,170),paint(SPOT),{e:.8,ao:3,err:n(.012,.03)},FUR)]);
 out.head=join([make(skull,[110,980,-250,640,1420,250],5,n(1700,380),(x,y,z)=>root(blend(WHITE,SHADE,.45*ss(1180,1090,y))),{e:3,sky:SK},FUR),
  make(hat,[160,1320,-215,600,1600,215],3.6,n(1500,320),hatColour,{e:1.2,ao:40,err:n(.014,.03)},FELT,1),make(fat(band,5),[215,1340,-150,540,1440,150],2.6,n(640,170),paint(BAND),{e:.8,ao:12,sky:hat},FELT,2),
  make(sign(1),[370,1410,-100,560,1570,100],n(1.7,2.6),n(560,110),paint(SIGN),{e:.6,ao:4,err:n(.012,.03)},FELT,3),make(sign(-1),[190,1380,-100,380,1560,100],n(1.7,2.6),n(560,110),paint(SIGN),{e:.6,ao:4,err:n(.012,.03)},FELT,3),
  make(eyes,[440,1190,-160,620,1320,160],n(1.6,2.6),n(420,90),paint(INK),{e:.6,ao:4,err:n(.012,.03)},GLOSS,5),
  make(bigEyes,[440,1180,-160,620,1300,160],n(1.8,3),n(420,110),paint(EYE),{e:.6,ao:4,err:n(.012,.03)},[0,.10],4),make(glint,[440,1180,-160,630,1300,160],n(1.1,1.9),n(220,56),paint(GLINT),{e:.4,ao:255,err:n(.012,.03)},[0,.3],4),make(fat(blush,3),[400,1130,-215,600,1240,215],n(1.8,3),n(200,80),paint(BLUSH),{e:.6,ao:255,err:n(.012,.03)},FUR),make(mouth,[490,1130,-70,625,1215,70],n(1.4,2.2),n(300,60),paint(INK),{e:.6,ao:4,err:n(.012,.03)},GLOSS),
  make(nose,[555,1180,-34,615,1245,34],n(1.8,3),n(300,60),paint(INK),{e:.8,ao:6},[0,.22]),make(fat(whiskers,1.6),[490,1130,-235,560,1290,235],n(1.7,2.2),n(420,170),paint(INK),{e:.5,ao:4,err:n(.014,.012)},GLOSS),
  make(spots(skull,NAPE,n(.7,1.6)),[190,1100,-220,500,1360,220],n(2.4,4.2),n(300,80),paint(SPOT),{e:.8,ao:3,err:n(.012,.03)},FUR)]);
 const lf=limbf(leg),af=limbf(arm);out.leg=as(build(lf,rings(leg,-100,900,n(40,20),n(30,14)),{tris:n(1200,340),err,e:3,code:0,ao:40,mark:(x,y)=>root(blend(WHITE,SHADE,.10+.28*ss(150,880,y)))}),FUR);
 out.arm=as(build(af,rings(arm,-62,508,n(30,16),n(28,12)),{tris:n(900,260),err,e:3,code:0,ao:30,mark:(x,y)=>root(blend(WHITE,SHADE,.04+.20*ss(150,500,y)))}),FUR);
 out.foot=make(foot,[-85,-118,-112,245,100,112],3.2,n(800,220),(x)=>root(blend(WHITE,SHADE,.36+.45*ss(60,210,x))),{e:1.5,ao:18},FUR);
 out.paw=make(paw,[-80,-84,-76,170,70,76],2.8,n(700,180),(x)=>root(blend(WHITE,SHADE,.22+.40*ss(20,140,x))),{e:1.2,ao:14},FUR);return out}
if(import.meta.url==='file://'+process.argv[1]){const here=new URL('.',import.meta.url),out={},t=Date.now();for(const g of['hi','lo']){const q=parts(g);out[g]={};for(const k in q)out[g][k]=pack(q[k]);console.log(g,Object.entries(out[g]).map(([k,m])=>k+' '+m.m/3).join(', '),Date.now()-t)}
 const s=JSON.stringify(out);fs.writeFileSync(new URL('../game/seal.json',here),s);console.log((s.length/1e3).toFixed(0)+' kB')}
