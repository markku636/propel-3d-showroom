// The rider's head and neck as one formula, drawn for this game; it is nobody's likeness. Units mm in the rider's own space: x forward, y up, z to the right.
const {min,max,abs,sqrt,exp,hypot}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},G=(x,s)=>exp(-((x/s)**2));
const U=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},I=(a,b,k)=>-U(-a,-b,k),S=(a,b,k)=>-U(-a,b,k);
const ell=(x,y,z,a,b,c)=>{const p=hypot(x/a,y/b,z/c),q=hypot(x/a/a,y/b/b,z/c/c);return q<1e-9?-min(a,b,c):p*(p-1)/q};
const cap=(x,y,z,A,B,ra,rb=ra)=>{const u=B[0]-A[0],v=B[1]-A[1],w=B[2]-A[2],t=clamp(((x-A[0])*u+(y-A[1])*v+(z-A[2])*w)/(u*u+v*v+w*w));return hypot(x-A[0]-u*t,y-A[1]-v*t,z-A[2]-w*t)-mix(ra,rb,t)};
export const EYE=[560,1282.5,29.6,12.4];                          // middle and radius of an eyeball
const lipY=z=>1224.6+z*z*.0060,lipX=z=>583.5-z*z*.034;            // where the lips meet: a little up at the corners
export function head(x,y,z0){const z=abs(z0);
 let d=ell(x-462,y-1304,z,101,90,75);                                                             // skull
 d=U(d,ell(x-514,y-1260,z,65,74,52),36);                                                          // the middle of the face
 d=U(d,cap(x,y,z,[478,1221,36.5],[552,1194,11],16,13.5),34);                                          // lower jaw
 d=U(d,ell(x-479,y-1231,z-41,16,22,11),22);                                                       // its corner
 d=U(d,ell(x-563,y-1193,z,17,13,14.5),18);                                                        // chin
 d=U(d,ell(x-556,y-1222,z,24,21,29),20);                                                          // round the mouth
 d=U(d,ell(x-532,y-1265,z-42.5,20,10,13),28);                                                       // cheekbone
 d=U(d,ell(x-556,y-1303,z-21,20,11,26),20);                                                       // brow
 d=S(d,ell(x-586,y-1287.5,z-30,20,8.5,15.5),20);d=U(d,ell(x-555,y-1267,z-29,16,8,14),18);                                                     // eye socket
 d+=.6*G(x-540,30)*G(y-1236,26)*G(z-46,17);                                                      // a hollow under the cheekbone
 // nose
 let n=cap(x,y,z,[573,1293,0],[593,1264,0],5.4,6);n=U(n,ell(x-594.5,y-1259,z,8.4,7.6,7.6),9);n=U(n,ell(x-586.5,y-1254.5,z-8.6,8.2,5.8,4.6),8);n=S(n,cap(x,y,z,[592,1247.5,4.6],[590.5,1252.5,4.8],2.1,1.5),2);
 d=U(d,n,14);d+=.7*G(z-15-(1252-y)*.42,3.2)*ss(1262,1250,y)*ss(1226,1238,y)*ss(560,572,x);        // fold beside the nose
 d+=1.5*G(z,3)*ss(1241,1237,y)*ss(1229,1233,y)*ss(565,575,x);                                      // groove above the lip
 // lips
 if(x>545&&y>1195&&y<1250){const w=clamp(1-(z/22.5)**2),t=sqrt(w),X=lipX(z),Y=lipY(z),up=hypot((x-X+1.2)*.8,(y-Y-3.9*t-1.0*G(z-5,4))*1.05)-(1.1+4.6*t),lo=hypot((x-X+1.2)*.8,y-Y+4.9*t)-(1.0+5.7*t);
  const m=max(z-22.5,-1e3);d=U(d,max(up,m),3.2);d=U(d,max(lo,m),3.6);d+=1.9*G(y-Y,1.15)*ss(24,18,z)*ss(568,574,x);d+=1.3*G(y-Y+13.5,5)*G(z,16)*ss(560,570,x)}
 // eyes: a ball, and two lids round an almond-shaped opening
 const[ex,ey,ez,er]=EYE,r=hypot(x-ex,y-ey,z-ez),q=(z-ez)/13.6,open=(1-q*q),hi=4.5*open+.9*q+.2,lo=-3.7*open+.9*q+.2,Y=y-ey;let lid=ell(x-ex,y-ey-1,z-ez,er+2,er+.8,er+3.2);
 d=U(d,lid,9);d+=1.0*G(Y-7.4-q,1.3)*ss(1.3,.6,abs(q))*ss(566,570,x);d=S(d,max(Y-hi,lo-Y,-(x-ex-3),r-er-6),1.0);d=min(d,r-er);
 // neck
 let k=cap(x,y,z,[447,1232,0],[393,1130,0],53,50);k=U(k,cap(x,y,z,[440,1246,54],[432,1132,20],11,10),14);k=U(k,ell(x-478,y-1168,z,11,13,9),16);d=U(d,k,20);
 // ears
 const a=(x-455)*.97+(y-1268)*.22,b=(y-1268)*.97-(x-455)*.22,c=z-79-(455-x)*.22;let e=ell(a,b,c,17-b*.10,29,6.5);e=S(e,ell(a-1.5,b-3,c-6,11.5-b*.06,21,6.5),3);e=U(e,ell(a-7,b+3,c-2,4.5,6,4),3);e=U(e,cap(a,b,c,[-4,-12,1],[-5,14,1],2.3,2.8),3);d=U(d,e,6);
 return I(d,max(y-1338,1134-y),4)}
export const BOX=[330,1128,-96,616,1344,96];
