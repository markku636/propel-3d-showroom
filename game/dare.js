// A finished ride as a short text, small enough for a link: a friend who opens it rides against its shadow, whenever they like and without any server.
// The text holds the circuit, the total time and about fifty moments along the way; the shadow is drawn through those. What arrives may come from anyone, so it is checked before it is used.
import {Tape} from './tape.js?v=12301900';
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',KEYS=['mountain','coast','city','mountainL','coastL','cityL','blueL','yangjinL','northL'],START=-3.2,G=9.81;
const out=(v,n)=>{let s='';for(let i=n-1;i>=0;i--)s+=ABC[Math.floor(v/64**i)%64];return s},num=s=>{let v=0;for(const c of s){const i=ABC.indexOf(c);if(i<0)return NaN;v=v*64+i}return v},lim=(v,a,b)=>Math.min(b,Math.max(a,v));
// 'b', circuit, direction and laps and kind, total in hundredths, number of parts, then for each moment the time since the one before (1/40 s) and the side of the road (quarter metres)
export function pack({track,dir,laps,watt,total},tape,L){const dist=L*laps,N=lim(Math.round(dist/60),20,60);let s='b'+out(KEYS.indexOf(track),1)+out((dir==='b'?1:0)+(watt?2:0)+(laps-1)*4,1)+out(Math.round(total*100),4)+out(N,1),was=0;
 for(let i=1;i<N;i++){const t=tape.when(dist*i/N),k=Math.max(1,Math.round((t-was)*40));if(k>4095)return'';was+=k/40;s+=out(k,2)+out(lim(Math.round((tape.get(Math.round(t*tape.rate),1)+8)*4),0,63),1)}return s}
export function read(s){if(typeof s!=='string'||s.length>200||!/^b[\w-]{7,}$/.test(s))return null;const track=KEYS[num(s[1])],f=num(s[2]),total=num(s.slice(3,7))/100,N=num(s[7]),laps=(f>>2)+1;if(!track||laps>3||!(N>=20&&N<=60)||s.length!==8+(N-1)*3)return null;
 const marks=[{t:0,d:0}];for(let i=1;i<N;i++){const q=s.slice(5+i*3,8+i*3),k=num(q.slice(0,2));if(!(k>0))return null;marks.push({t:marks[i-1].t+k/40,d:num(q[2])/4-8})}
 if(!(total>marks[N-1].t))return null;marks.push({t:total,d:marks[N-1].d});return{track,dir:f&1?'b':'a',watt:!!(f&2),laps,total,marks}}
// the shadow of that ride on its road; null when nobody could have ridden like that
export function shadow(o,T){const N=o.marks.length-1,dist=T.L*o.laps,step=dist/N,rate=T.long?3:8,t=o.marks.map(m=>m.t),p=t.map((_,i)=>i?i*step:START),v=[],m=[];for(let i=0;i<N;i++){v[i]=(p[i+1]-p[i])/(t[i+1]-t[i]);if(!(v[i]<30))return null}
 // speeds at the moments, chosen so that the shadow never rolls backwards in between
 m[0]=0;m[N]=v[N-1];for(let i=1;i<N;i++)m[i]=2/(1/v[i-1]+1/v[i]);const tape=new Tape(rate);
 for(let n=0,i=0;n/rate<=o.total;n++){const x=n/rate;while(i<N-1&&x>t[i+1])i++;const h=t[i+1]-t[i],u=(x-t[i])/h,u2=u*u,u3=u2*u,prog=p[i]*(2*u3-3*u2+1)+p[i+1]*(3*u2-2*u3)+h*(m[i]*(u3-2*u2+u)+m[i+1]*(u3-u2)),sp=Math.max(0,(6*u2-6*u)*(p[i]-p[i+1])/h+m[i]*(3*u2-4*u+1)+m[i+1]*(3*u2-2*u)),w=u*u*(3-2*u),half=T.half-.4,d=lim(o.marks[i].d+(o.marks[i+1].d-o.marks[i].d)*w,-half,half),k=T.at(prog,d).k;
  tape.add(x,{prog,d,lean:Math.atan(lim(sp*sp*k,-12,12)/G),steer:lim(k*14,-1,1),v:sp,pedal:u<.02||m[i+1]>m[i]-2,sprint:0})}
 tape.total=o.total;return tape}
