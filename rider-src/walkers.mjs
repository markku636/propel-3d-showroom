// The people who cross the road, as formulas: node rider-src/walkers.mjs makes game/walkers.json. Needs the npm package meshoptimizer.
// Three figures of this game's own, in mm, standing on y = 0 and facing +x; the game moves their legs and arms (game/street.js).
// mark = [which colour, which limb, spare]. Colours: 1 top, 2 trousers or skirt, 3 skin, 4 hair, 5 shoes, 6 bag or stick, 7 collar and cuffs. Limbs: 0 body, 1 right arm, 2 left arm, 3 legs, 4 head
import fs from 'node:fs';import {build,skin,shapes} from './sculpt.mjs';import {pack} from './pack.mjs';
const {U,I,S,ell,cap,rot,mix}=shapes,{min,max,abs,hypot}=Math;
const LOOK={
 // small, bent forward, grey bun, long cardigan over a skirt, a stick in the right hand
 lady:{lean:.20,head:[92,-62],top:[150,176,800],skirt:[640,420,205],hair:'bun',hands:[[250,905,272],[70,860,-262]],elbow:[[95,1120,278],[-30,1110,-268]],stick:true,cuff:.90},
 man:{lean:.03,head:[10,0],top:[132,186,905],hair:'short',hands:[[95,905,262],[95,905,-262]],elbow:[[-8,1150,268],[-8,1150,-268]],cuff:.06},
 woman:{lean:.03,head:[8,-8],top:[138,172,760],hair:'long',hands:[[95,900,246],[150,1180,-215]],elbow:[[-8,1150,252],[-45,1165,-262]],bag:true,cuff:.90}};
const out={};
for(const[name,o]of Object.entries(LOOK)){
 const tip=(x,y)=>x-Math.max(0,y-930)*o.lean-Math.max(0,y-1250)*o.lean*.35;     // the upper body leans forward
 const hx=o.head[0],hy=o.head[1],sx=(1415-930)*o.lean+165*o.lean*.35,X=(x,y)=>x-hx,Y=y=>y-hy;
 const leg=(x,y,z)=>{const q=abs(z);return U(cap(x,y,q,[0,900,84],[12,490,92],94,63),cap(x,y,q,[12,490,92],[-10,110,96],60,45),36)},calf=(x,y,z)=>cap(x,y,abs(z),[8,470,92],[-10,80,96],52,38);
 const shoe=(x,y,z)=>{const q=abs(z)-98;return max(U(ell(x-52,y-42,q,112,46,47),ell(x+22,y-52,q,58,58,42),26),-y+2)};
 const trunk=(x0,y,z)=>{const x=tip(x0,y);let d=ell(x,y-1290,z,116,190,o.top[1]);d=U(d,ell(x-2,y-1090,z,118,200,o.top[1]-22),70);d=U(d,ell(x+4,y-930,z,o.top[0]-8,150,o.top[1]-10),70);return U(d,cap(x,y,z,[-6,1412,-132],[-6,1412,132],64),50)};
 const top=(x0,y,z)=>{const x=tip(x0,y),hem=o.top[2];let d=trunk(x0,y,z);d=U(d,ell(x+2,y-hem-60,z,o.top[0],190,o.top[1]),60);return I(d,hem-y,12)};
 const skirt=(x,y,z)=>{if(!o.skirt)return 1e3;const[,hem,w]=o.skirt,t=min(1,max(0,(980-y)/(980-hem))),fold=1+.035*Math.cos(Math.atan2(z,x)*9)*t;return I(I((hypot(x/(mix(112,178,t)*fold),z/(mix(150,w,t)*fold))-1)*130,hem-y,10),y-985,20)};
 const arm=i=>{const s=i?-1:1,a=[sx-4,1405,s*(o.top[1]-16)],e=[...o.elbow[i]],h=[...o.hands[i]];return{i,a,e,h,up:(x,y,z)=>cap(x,y,z,a,e,58,43),low:(x,y,z)=>cap(x,y,z,e,h,42,28),hand:(x,y,z)=>{const d=[h[0]-e[0],h[1]-e[1],h[2]-e[2]],l=hypot(...d),p=k=>h.map((v,q)=>v+d[q]/l*k);return U(cap(x,y,z,p(18),p(66),30,24),cap(x,y,z,p(12),p(48).map((v,q)=>v+(q===0?30:q===2?-s*8:0)),15,11),12)}}},arms=[arm(0),arm(1)];
 const neck=(x,y,z)=>cap(x,y,z,[sx-4,1425,0],[hx+6,1560+hy,0],55,49);
 const head=(x0,y0,z)=>{const x=X(x0),y=Y(y0),q=abs(z);let d=ell(x-10,y-1650,z,94,112,76);d=U(d,ell(x-40,y-1592,z,58,60,54),40);d=U(d,ell(x-62,y-1606,q-28,34,26,24),30);d=U(d,ell(x-104,y-1628,z,15,20,12),14);d=U(d,ell(x-88,y-1586,z,16,13,24),12);return U(d,ell(x-2,y-1636,q-77,15,27,9),8)};
 const hair=(x0,y0,z)=>{const x=X(x0),y=Y(y0),q=abs(z),wave=5*Math.sin(Math.atan2(z,x)*13+y*.02);let d=ell(x+2,y-1664,z,108+wave*.4,108,88);d=I(d,x-58+(1712-y)*(o.hair==='short'?1.0:.8),14);if(o.hair==='short')return I(d,1606-y-(x<-40?34:0),12);
  if(o.hair==='bun'){d=I(d,1596-y,16);return U(d,ell(x+124,y-1700,z,50,50,54),9)}return U(I(d,1560-y,20),I(ell(x+44,y-1560,z,64+wave*.5,150,96),x-6+(1640-y)*-.12,16),24)};
 const stick=(x,y,z)=>{if(!o.stick)return 1e3;const h=o.hands[0];return min(cap(x,y,z,[h[0]+26,8,h[2]+4],[h[0]+10,h[1]-34,h[2]],11,11),cap(x,y,z,[h[0]-38,h[1]-36,h[2]],[h[0]+62,h[1]-30,h[2]],14,13))};
 const bag=(x,y,z)=>{if(!o.bag)return 1e3;const a=abs(x+35)-120,b=abs(y-905)-112+(x+35)**2*.0006,c=abs(z+232)-38-(1017-y)*.10;const box=hypot(max(a+18,0),max(b+18,0),max(c+18,0))+min(max(a+18,b+18,c+18),0)-18;return min(box,cap(x,y,z,[-110,1005,-222],[-25,1432,-172],9,9),cap(x,y,z,[50,1005,-222],[20,1440,-168],9,9))};
 const collar=(x,y,z)=>{const u=x-sx+2,v=y-1462-u*.12;return max(hypot(hypot(u*.95,z)-66,v*.55)-15,-1e3)};
 const all=[[1,0,top],[2,3,(x,y,z)=>o.skirt?1e3:leg(x,y,z)],[3,3,(x,y,z)=>o.skirt?calf(x,y,z):1e3],[2,0,skirt],[5,3,shoe],[3,4,(x,y,z)=>U(head(x,y,z),neck(x,y,z),26)],[4,4,hair],[7,0,collar],[6,1,stick],[6,0,bag]];
 for(const a of arms){const k=a.i+1;all.push([1,k,(x,y,z)=>U(a.up(x,y,z),a.low(x,y,z),30)],[3,k,a.hand])}
 const f=(x,y,z)=>{let d=1e3;for(const[,,g]of all)d=min(d,g(x,y,z));return d};
 const mark=(x,y,z)=>{let b=null,n=1e9;for(const e of all){const v=e[2](x,y,z);if(v<n){n=v;b=e}}let[c,l]=b;if(c===1&&l){const a=arms[l-1],d=a.h.map((v,q)=>v-a.e[q]),t=((x-a.e[0])*d[0]+(y-a.e[1])*d[1]+(z-a.e[2])*d[2])/(d[0]**2+d[1]**2+d[2]**2);if(t>o.cuff)c=o.cuff<.5?3:7}if(c===5&&y<20)c=7;return[c*30,l*50,0]};
 out[name]={};for(const[g,h,tris]of[['hi',8.5,5200],['lo',15,1500]]){const m=build(f,skin(f,[-330,-10,-330,330,1810,330],h),{tris,e:2,err:g==='hi'?.012:.03,code:0,mark,ao:160});
  for(const v of m.v)v.p[1]-=900;out[name][g]=pack(m);console.log(name,g,m.ix.length/3)}}
const s=JSON.stringify(out);fs.writeFileSync(new URL('../game/walkers.json',import.meta.url),s);console.log((s.length/1e3).toFixed(0)+' kB');
