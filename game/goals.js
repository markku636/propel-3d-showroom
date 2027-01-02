// What to ride for: three target times on every circuit, one challenge a day with a count of the weeks, and the rider who keeps an even speed beside the player. No page and no 3D here.
import {tr} from './i18n.js?v=01021401';
import {pull,BIKE} from './physics.js?v=01021401';
export const MEDALS=[tr('金'),tr('銀'),tr('銅')];
// seconds that the careful driver of the tests (robot in physics.js) needs alone on the standard bike: first lap from standing, later laps; then the same in the other direction. tests/goals.test.mjs measures them again
export const LAPS={mountain:[98.8,95.4,97.5,94.3],coast:[95.9,92.7,95,91.9],city:[80.3,77,79.9,77],mountainL:[400.6,397.5,402.6,399.5],coastL:[375.5,372.7,377.4,374.4],cityL:[295.9,293,296.2,293.4],blueL:[486.6,483.7,484.8,481.7],yangjinL:[549.4,546.3,547.2,544.0],northL:[514.6,511.4,515.1,512.3]};
const SHARE=[1.02,1.08,1.17],round=t=>Math.round(t*2)/2;
// how long somebody who holds these watts needs, braking for the bends as the bike does by itself
export function ride(T,laps,watts,kg){let s=0,v=0,t=0;const end=T.L*laps,dt=.2;while(s<end&&t<6e4){const i=Math.floor(s/T.ds)%T.n;v+=pull(watts,v,T.g[i],kg+BIKE)*dt;v=Math.max(.6,Math.min(v,T.v[(i+6)%T.n]*1.03));s+=v*dt;t+=dt}return t-(s-end)/v}
// gold, silver and bronze in seconds. On real watts they follow the rider's own weight and hour power; a long ride asks for a smaller share of it
export function targets(T,laps,human=null){if(!human){const l=LAPS[T.key].slice(T.rev?2:0);return SHARE.map(f=>round(f*(l[0]+(laps-1)*l[1])))}
 const mins=ride(T,laps,human.ftp,human.kg)/60,ease=Math.min(1,Math.max(0,(mins-6)/24));return[1.10,.95,.80].map(f=>round(ride(T,laps,human.ftp*(f-ease*.10),human.kg)))}
// 0 gold, 1 silver, 2 bronze, 3 none yet
export const rank=(time,l)=>{const i=l.findIndex(t=>time<=t);return i<0?3:i};
const clock=t=>`${Math.floor(t/60)}:${String(Math.round(t%60*10)/10).padStart(2,'0').replace(/^(\d)\./,'0$1.')}`;
export const show=clock;
// what a finished ride came to, and how far the next one is
export function verdict(time,l){const i=rank(time,l);return i?tr`${i<3?tr`${MEDALS[i]}牌，`:''}離${MEDALS[i-1]}牌還差 ${(time-l[i-1]).toFixed(1)} 秒`:tr('金牌，這條賽道的最高目標')}

// ---- the challenge of the day: everyone with the same date gets the same road, light, laps and opponents
export const key=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map((n,i)=>i?String(n).padStart(2,'0'):n).join('-');
const day=k=>{const[y,m,d]=k.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5)};   // days since 1970, free of time zones
const hash=n=>{let t=Math.imul(n^n>>>15,2246822507);t=Math.imul(t^t>>>13,3266489909);return(t^t>>>16)>>>0};
const WEEK=['mountain','cityL','coast','mountainL','city','coastL'];
export function today(k=key()){const n=day(k),h=hash(n),track=WEEK[n%WEEK.length],long=track.endsWith('L');return{track,dir:h&1?'b':'a',laps:long?1:2,light:h&2?'dusk':'day',sky:(h>>>2)%3===0?'rain':'dry',level:'mid',seed:h%1e6}}
export const NEED=3;   // days in a week that make it count
// done: the days that were ridden to the end. week: Monday to Sunday of this week; run: weeks in a row that count, this one included once it does
export function streak(done,k=key()){const n=day(k),mon=x=>x-(x+3)%7,have=new Set(done.map(day)),m=mon(n),of=w=>[0,1,2,3,4,5,6].filter(i=>have.has(w+i)).length,week=[0,1,2,3,4,5,6].map(i=>have.has(m+i));let run=of(m)>=NEED?1:0;for(let w=m-7;of(w)>=NEED;w-=7)run++;return{week,at:n-m,count:of(m),run}}
export const told=s=>s.count>=NEED?tr`這週達標了，連續 ${s.run} 週`:tr`這週騎了 ${s.count} 天，再 ${NEED-s.count} 天就達標${s.run?tr`，目前連續 ${s.run} 週`:''}`;

// ---- company: speeds to choose from, in km/h, with keys and with a trainer
export const SPEEDS={play:[30,36,42,48],watt:[22,26,30,34]};
// watts that hold this speed on the flat
export const wattsFor=(kmh,kg)=>{const v=kmh/3.6,m=kg+BIKE;return Math.round(v*(m*9.81*.004+.5*1.2*.32*v*v)/.97)};
