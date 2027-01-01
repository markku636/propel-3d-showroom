// What may lie or walk on the road: a few small stones and bananas, and now and then somebody who crosses. Everything follows from the seed of the race and its clock, so that friends in a room and everyone in the challenge of the day meet the same things at the same moment. No drawing here.
// The promise of this file: nobody is ever ridden into. Riders slow down by themselves for a person on their line, and a person stops for a rider who can no longer do so.
const clamp=(x,a,b)=>x<a?a:x>b?b:x,rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const STONE=0,BANANA=1,LOOKS=5;       // look 0 is the old lady, who walks slowest
const ROOM=2.2,SLOW=7;                       // metres kept in front of a person, and how hard a rider brakes for one (m/s2)
export class Hazards{
 constructor(T,seed,{drinks=[],watts=false}={}){this.T=T;this.watts=watts;const rand=rng(seed*31+977),L=T.L,ds=T.ds,near=(a,b)=>{const q=Math.abs(a-b);return Math.min(q,L-q)};
  const calm=(s,back)=>{for(let j=-back;j<16;j+=4)if(Math.abs(T.k[((Math.round((s+j)/ds))%T.n+T.n)%T.n])>.011)return false;return true},taken=[];
  // a free place: in sight early enough, clear of the start and of everything else
  const spot=(back,gap)=>{for(let i=0;i<60;i++){const s=130+rand()*(L-200);if(calm(s,back)&&drinks.every(b=>near(b.s,s)>14)&&taken.every(q=>near(q,s)>gap)){taken.push(s);return s}}return null};
  this.edge=Math.min(T.half+.8,T.wall-.4);this.walkers=[];this.items=[];
  for(let i=0,N=Math.max(2,Math.round(L/800));i<N;i++){const s=spot(44,70),look=i%4===0?0:1+Math.floor(rand()*(LOOKS-1)),speed=look?1.25+rand()*.35:.85;const w={s,side:rand()<.5?-1:1,t0:5+rand()*30,every:22+rand()*16,look,speed,cyc:0,u:0,off:0,d:0,walking:false};if(s!==null){w.d=-w.side*this.edge;this.walkers.push(w)}}
  for(let i=0,N=Math.round(L/290);i<N;i++){const s=spot(26,34);if(s!==null)this.items.push({s,d:(rand()*2-1)*(T.half-.9),kind:rand()<.58?STONE:BANANA,size:.85+rand()*.3,turn:rand()*6.283,back:0})}}
 gap(s,r){const L=this.T.L,q=s-r.s;return q-Math.round(q/L)*L}
 dir(w){return w.cyc%2?-w.side:w.side}
 // the people, at this moment of the race: each crosses at set times, waits at the edge while somebody is coming, and stands still for a rider who can no longer stop
 step(t,dt,riders){const span=2*this.edge;for(const w of this.walkers){const dur=span/w.speed,c=Math.floor((t-w.t0)/w.every);
   // on to the next crossing, always from the side where the last one ended
   if(w.u>=dur&&c>w.cyc){w.cyc+=c-w.cyc+1>>1<<1;w.cyc--;w.u=0}
   const dir=this.dir(w),due=t>=w.t0+w.cyc*w.every&&w.u<dur;w.walking=due&&!riders.some(r=>{if(r.out||r.done)return false;const q=this.gap(w.s,r);if(!w.u)return q>-2&&q<(this.watts?Math.max(40,r.v*8):r.v*1.9+6);
     const side=(r.d-w.d)*dir;return r.v>1.5&&q>-2.4&&q<Math.max(4,r.v*.95)&&side>(q<r.v*.45+2?0:1)&&side<1.25+w.speed*clamp(q/r.v,0,1)});if(w.walking)w.u=Math.min(dur,w.u+dt);
   // a friend on another computer may see this a moment later: then the person steps out of the way
   let off=0;for(const r of riders)if(!r.out&&!r.done){const q=this.gap(w.s,r),e=w.d-w.off-r.d,k=r.net?1.1:.9;if(q>-1.6&&q<(r.net?Math.max(2,r.v*.5):1.8)&&Math.abs(e)<k)off=(e<0?-1:1)*(k-Math.abs(e))}
   w.off+=(off-w.off)*Math.min(1,dt*7);w.d=dir*(-this.edge+w.u*w.speed)+w.off}}
 // the speed at which this rider can still stop for whoever is on their line; Infinity when the road is free
 cap(r){let v=Infinity;for(const w of this.walkers){const q=this.gap(w.s,r);if(q<-.6||q>48||Math.abs(w.d)>this.T.half+.55&&!w.walking)continue;const then=clamp(w.d+(w.walking?this.dir(w)*w.speed*Math.min(3,q/Math.max(r.v,3)):0),-this.edge,this.edge),a=Math.min(w.d,then)-.95,b=Math.max(w.d,then)+.95;
   if(r.d>a&&r.d<b)v=Math.min(v,Math.sqrt(2*SLOW*Math.max(0,q-ROOM)))}return v}
 // where to ride to keep clear of things ahead: a place across the road, or null
 way(r,want=r.d){let at=null,best=34;for(const o of this.items){if(o.back>this.t)continue;const q=this.gap(o.s,r);if(q>1&&q<best&&Math.abs(o.d-want)<.95){best=q;const s=o.d>0?-1:1,h=this.T.half-.6;at=clamp(Math.abs(want-o.d)<.15?o.d+s*1.1:o.d+Math.sign(want-o.d)*1.1,-h,h);if(Math.abs(at-o.d)<.9)at=o.d+s*1.1}}
  for(const w of this.walkers){const q=this.gap(w.s,r);if(q<1||q>best||!w.walking)continue;const then=w.d+this.dir(w)*w.speed*Math.min(4,q/Math.max(r.v,4));if(Math.abs(then-want)<1.5){best=q;const h=this.T.half-.6,behind=then-this.dir(w)*1.7;at=clamp(behind,-h,h)}}return at}
 // what this rider has just ridden over, or nothing
 under(r,t){this.t=t;for(const o of this.items){if(o.back>t)continue;if(Math.abs(this.gap(o.s,r))<.5&&Math.abs(o.d-r.d)<.40){o.back=t+20;return o}}return null}
}
