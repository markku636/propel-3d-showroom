// The seal in the top hat, after the author's own mascot, as formulas: node rider-src/seal.mjs makes game/seal.json. Needs the npm package meshoptimizer.
// Units mm. Body and head stand in the rider's own space (x forward, y up, z to the right); a limb starts at its joint, a flipper at the wrist or the ankle.
import fs from 'node:fs';import {MeshoptEncoder as E} from 'meshoptimizer';import {build,skin,shapes} from './sculpt.mjs';
const {U,I,S,ell,cap,rot,mix,ss,G,rings,limbf,join}=shapes,{min,max,abs,hypot,cos,sin,PI,atan2,exp}=Math;
await E.ready;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),root=c=>c.map(v=>Math.sqrt(Math.max(0,v<=.04045?v/12.92:((v+.055)/1.055)**2.4))*255);   // the shader squares it again
const WHITE=hex('#eceff2'),SHADE=hex('#bccbd8'),SPOT=hex('#a9b1ba'),INK=hex('#16233c'),HAT=hex('#132747'),IN=hex('#0c1830'),BAND=hex('#2fb56c'),SIGN=hex('#f2f5f7');
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),paint=c=>()=>root(c);

// ---- body: one plump shape from the saddle to the neck, with a small tail behind the saddle
export function body(x,y,z){let d=ell(x+160,y-905,z,212,205,232);d=U(d,ell(x-60,y-960,z,240,222,222),150);d=U(d,ell(x-235,y-1070,z,178,172,188),130);
 const Z=abs(z);d=U(d,ell(x+95,y-800,Z-104,140,120,104),90);                                             // where the hind legs begin
 d=U(d,ell(x-225,y-975,Z-150,92,88,66),70);                                                               // and the front ones
 return d}
const tail=(x,y,z)=>{const Z=abs(z),[u,v]=rot(x+372,y-912,PI-.35);let d=cap(x,y,z,[-320,900,0],[-415,930,0],66,36);const a=.62,p=u*cos(a)+Z*sin(a),q=-u*sin(a)+Z*cos(a);d=U(d,ell(p-105,v,q,98,18,42),34);return d};
const lump=(x,y,z)=>U(body(x,y,z),tail(x,y,z),40);
const cloud=(x,y,z,n)=>blend(WHITE,SHADE,.50*ss(980,740,y-x*.2)+.25*ss(-300,-430,x));
// ---- head: round, with full cheeks
const HX=398,HY=1236;
export function skull(x,y,z){const u=x-HX,v=y-HY,Z=abs(z);let d=ell(u,v,z,172,160,184);d=U(d,ell(u-44,v+54,Z-60,126,88,102),64);                       // cheeks
 d=U(d,ell(u-146,v+26,Z-30,50,38,43),18);d=U(d,ell(u-128,v+66,z,47,27,38),24);                                                                      // the two halves of the muzzle, the chin
 d=U(d,ell(u+90,v+95,z,165,140,170),100);return d}                                                                                                    // back of the neck, inside the body
// ---- the hat, a little to the back and to one side. In its own axes: v up from the brim
const HO=[HX-24,HY+126,0],TA=.13,TS=.10;const inHat=(x,y,z)=>{const[a,b]=rot(x-HO[0],y-HO[1],TA),[c,e]=rot(z-HO[2],b,TS);return[a,e,c]};
const R0=112,R1=132,HH=184,wall=v=>mix(R0,R1,ss(-20,HH+40,v))-5*G(v-70,50);
const crown=(x,y,z)=>{const[u,v,w]=inHat(x,y,z),r=hypot(u*.97,w);let d=I(r-wall(v),max(v-HH-3*ss(R1,20,r)*0,-14-v),9);return d};
const brim=(x,y,z)=>{const[u,v,w]=inHat(x,y,z),r=hypot(u*.94,w*1.02),h=18*(w/186)**2*ss(60,186,r)-8*(u/186)**2*ss(60,186,r);return I(r-187,abs(v-h)-6.5,6)};
const hat=(x,y,z)=>U(crown(x,y,z),brim(x,y,z),14);
const band=(x,y,z)=>{const[u,v,w]=inHat(x,y,z),r=hypot(u*.97,w);return I(I(r-wall(v)-3.2,wall(v)-10-r,1),abs(v-34)-22,2.5)};
const hatColour=(x,y,z)=>{const[u,v]=inHat(x,y,z);return root(blend(HAT,IN,v<-3?1:0))};
// lines that lie on a surface: f is the surface, l the points of the line in two flat measures of a place
const line=(f,at,l,w,h=2.6)=>(x,y,z)=>{const d=f(x,y,z);if(abs(d)>14)return abs(d);const[p,q,ok=1]=at(x,y,z);if(ok<=0)return 20;let m=1e9;for(let i=0;i<l.length-1;i++){const[a,b]=l[i],[c,e]=l[i+1],X=c-a,Y=e-b,t=max(0,min(1,((p-a)*X+(q-b)*Y)/(X*X+Y*Y)));m=min(m,hypot(p-a-X*t,q-b-Y*t))}return I(m-w,abs(d)-h,2)};
const arc=(cx,cy,r,a0,a1,sy=1,n=9)=>Array.from({length:n},(_,i)=>{const a=mix(a0,a1,i/(n-1));return[cx+r*cos(a),cy+r*sin(a)*sy]});
const front=(x,y,z)=>[z,y-HY,x-HX],front2=(x,y,z)=>[abs(z),y-HY,x-HX];
const eyes=line(skull,front2,arc(76,30,30,PI*.06,PI*.94,.92),7.4,3.4);                                                 // closed, smiling
const mouth=line(skull,front2,arc(19,-41,19,-PI*.98,-PI*.04,.95),4.8,3);
const nose=(x,y,z)=>ell(x-HX-186,y-HY+2,z,19,16*(1-.15*Math.sign(y-HY+2)),25);
const sign=(s)=>{const at=(x,y,z)=>{const[u,v,w]=inHat(x,y,z);return[-s*atan2(w*s,u*s)*R1*s,v-116,u*s]};const L=[[[-38,30],[-67,0],[-38,-30]],[[38,30],[67,0],[38,-30]],[[14,40],[-14,-40]]].map(l=>line(crown,at,l,6.4,2.4));return(x,y,z)=>min(L[0](x,y,z),L[1](x,y,z),L[2](x,y,z))};
const hairs=[];for(const s of[1,-1])for(const[a,b]of[[8,30],[-10,6],[-26,-20]]){const P=[HX+146,HY-28+a*.6,s*66],m=[HX+134,HY-25+a+b*.35,s*146],e=[HX+104,HY-28+a+b,s*226];hairs.push([P,m,e])}
const whiskers=(x,y,z)=>{let d=1e9;for(const[a,m,e]of hairs)d=min(d,cap(x,y,z,a,m,2.9,2.4),cap(x,y,z,m,e,2.4,1.1));return d};
const spots=(f,l,h)=>(x,y,z)=>{let m=1e9;for(const[a,b,c,r]of l)m=min(m,hypot(x-a,y-b,z-c)-r);return m>20?m:I(m,abs(f(x,y,z)+3)-3-h,h)};
// a place on the surface, seen from inside the body in a given direction
const on=(f,o,dir)=>{const n=hypot(...dir),d=dir.map(v=>v/n);let t=20;while(f(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t)<0&&t<600)t+=1;return o.map((v,i)=>v+d[i]*t)};
const BACK=[[-.8,1,.55,30],[-1,.62,.66,23],[-.45,1,.95,21],[-1,.95,.10,24],[-.85,.45,-.75,26],[-.7,1.05,-.45,23],[-1,.5,.05,18],[-.3,1,-.7,28],[-.2,1.1,.35,19]].map(([a,b,c,r])=>[...on(body,[-120,930,0],[a,b,c]),r]);
const NAPE=[[-.75,-.05,.9,16],[-.95,.12,.55,14],[-.55,-.3,1,14],[-.8,-.05,-.85,16],[-1,.1,-.4,12]].map(([a,b,c,r])=>[...on(skull,[HX,HY,0],[a,b,c]),r]);
// ---- limbs: short and thick, narrowing towards the flipper. o = 0 is the outside of the bend
const taper=l=>y=>{let i=0;while(i<l.length-2&&y>l[i+1][0])i++;const[a,p]=l[i],[b,q]=l[i+1];return mix(p,q,ss(a,b,y))};
export const LEG=[430,430],ARM=[238,232];
const LR=taper([[-90,96],[60,112],[250,100],[430,82],[640,66],[800,54],[900,50]]),AR=taper([[-65,66],[40,76],[160,68],[240,60],[380,50],[480,42],[520,40]]);
const leg=(y,o)=>LR(y)*(1+.05*cos(o)),arm=(y,o)=>AR(y)*(1-.10*cos(2*o));
// ---- flippers. Hind: on the pedal, broad in front with two notches. Front: laid over the brake hood
const foot=(x,y,z)=>{let d=cap(x,y,z,[0,20,0],[8,-52,0],50,42);const s=mix(38,82,ss(10,200,x));d=U(d,ell(x-88,y+84,z,134,26,s+8),40);d=S(d,min(cap(x,y,abs(z),[232,-84,29],[150,-84,20],11,6),1e9),5);return I(d,-109-y,4)};
const paw=(x,y,z)=>{const Y=y+.0030*max(0,x)**2;let d=cap(x,y,z,[-14,0,0],[24,2,0],41,36);d=U(d,ell(x-62,Y-2,z,86,27,50),28);return S(d,cap(x,Y,abs(z),[150,0,16],[98,0,13],7,4),4)};

function pack({v,ix},mr){const T=new Uint32Array(ix),[map,n]=E.reorderMesh(T,true,true),w=new Array(n);v.forEach((q,i)=>{if(map[i]!==0xffffffff)w[map[i]]=q});const p=new Int16Array(n*4),o=new Int8Array(n*4),a=new Uint8Array(n*8);
 w.forEach((q,i)=>{for(let k=0;k<3;k++){p[i*4+k]=Math.round(q.p[k]*20);o[i*4+k]=Math.round(q.n[k]*127);a[i*8+k]=Math.round(max(0,min(255,q.mark[k])))}a[i*8+3]=q.mr[0]*255;a[i*8+4]=q.mr[1]*255;a[i*8+5]=q.code*10;a[i*8+6]=Math.round(q.ao*255)});
 const b=(x,s)=>Buffer.from(E.encodeVertexBufferLevel(new Uint8Array(x.buffer),n,s,2,0)).toString('base64');return{n,m:T.length,p:b(p,8),o:b(o,4),i:Buffer.from(E.encodeIndexBuffer(new Uint8Array(T.buffer),T.length,4)).toString('base64'),a:b(a,8)}}
export function parts(grade){const H=grade==='hi',n=(a,b)=>H?a:b,h=n(1,1.7),out={},err=n(.006,.06);
 const as=(m,mr=[0,.62],code=0)=>{for(const q of m.v){q.mr=mr;q.code=code}return m},make=(f,box,step,tris,mark,o={},mr,code)=>as(build(f,skin(f,box,h*step),{tris,err,e:2,code:0,mark,ao:50,...o}),mr,code);
 const SK=(x,y,z)=>min(skull(x,y,z),hat(x,y,z)),FUR=[0,.66],GLOSS=[0,.35],FELT=[0,.55];
 out.body=join([make(lump,[-520,650,-290,440,1290,290],6,n(2600,560),(x,y,z)=>root(cloud(x,y,z)),{e:4},FUR),make(spots(body,BACK,n(.7,1.6)),[-420,690,-280,320,1270,280],n(2.4,4.2),n(620,170),paint(SPOT),{e:.8,ao:3,err:n(.003,.03)},FUR)]);
 out.head=join([make(skull,[110,980,-240,640,1420,240],5,n(1700,380),(x,y,z)=>root(blend(WHITE,SHADE,.45*ss(1180,1090,y))),{e:3,sky:SK},FUR),
  make(hat,[160,1320,-215,600,1600,215],3.6,n(1500,320),hatColour,{e:1.2,ao:40,err:n(.004,.03)},FELT,1),make(band,[215,1340,-150,540,1440,150],2.6,n(640,120),paint(BAND),{e:.8,ao:12,sky:hat},FELT,2),
  make(sign(1),[370,1410,-100,560,1570,100],n(1.7,2.6),n(560,110),paint(SIGN),{e:.6,ao:4,err:n(.003,.03)},FELT,3),make(sign(-1),[190,1380,-100,380,1560,100],n(1.7,2.6),n(560,110),paint(SIGN),{e:.6,ao:4,err:n(.003,.03)},FELT,3),
  make(eyes,[470,1235,-140,620,1330,140],n(1.6,2.6),n(420,90),paint(INK),{e:.6,ao:4,err:n(.003,.03)},GLOSS),make(mouth,[500,1150,-70,625,1225,70],n(1.4,2.2),n(300,60),paint(INK),{e:.6,ao:4,err:n(.003,.03)},GLOSS),
  make(nose,[555,1200,-34,615,1265,34],n(1.8,3),n(300,60),paint(INK),{e:.8,ao:6},[0,.22]),make(whiskers,[490,1150,-235,560,1300,235],n(1.7,2.4),n(420,110),paint(INK),{e:.5,ao:4,err:n(.004,.03)},GLOSS),
  make(spots(skull,NAPE,n(.7,1.6)),[190,1100,-220,500,1360,220],n(2.4,4.2),n(300,80),paint(SPOT),{e:.8,ao:3,err:n(.003,.03)},FUR)]);
 const lf=limbf(leg),af=limbf(arm);out.leg=as(build(lf,rings(leg,-85,890,n(40,20),n(30,14)),{tris:n(1200,340),err,e:3,code:0,ao:40,mark:(x,y)=>root(blend(WHITE,SHADE,.10+.28*ss(150,880,y)))}),FUR);
 out.arm=as(build(af,rings(arm,-62,508,n(30,16),n(28,12)),{tris:n(900,260),err,e:3,code:0,ao:30,mark:(x,y)=>root(blend(WHITE,SHADE,.04+.20*ss(150,500,y)))}),FUR);
 out.foot=make(foot,[-65,-118,-100,245,80,100],3.2,n(800,220),(x)=>root(blend(WHITE,SHADE,.36+.45*ss(60,210,x))),{e:1.5,ao:18},FUR);
 out.paw=make(paw,[-65,-70,-65,170,55,65],2.8,n(700,180),(x)=>root(blend(WHITE,SHADE,.22+.40*ss(20,140,x))),{e:1.2,ao:14},FUR);return out}
if(import.meta.url==='file://'+process.argv[1]){const here=new URL('.',import.meta.url),out={},t=Date.now();for(const g of['hi','lo']){const q=parts(g);out[g]={};for(const k in q)out[g][k]=pack(q[k]);console.log(g,Object.entries(out[g]).map(([k,m])=>k+' '+m.m/3).join(', '),Date.now()-t)}
 const s=JSON.stringify(out);fs.writeFileSync(new URL('../game/seal.json',here),s);console.log((s.length/1e3).toFixed(0)+' kB')}
