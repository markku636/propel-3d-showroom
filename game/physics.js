// Race rules and movement. No drawing here, so whole races can also be run without a screen. Units: metres, seconds.
import {Track,wrap} from './track.js?v=12290900';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,G=9.81;
export const LEVELS={easy:{name:'輕鬆',pace:.87,assist:.62,effort:.78},mid:{name:'一般',pace:.94,assist:.38,effort:.92},hard:{name:'挑戰',pace:1.01,assist:.12,effort:1.06}};
export const FLAT=14.8,SPRINT=19.2;          // top speed on the flat: 53 km/h pedalling, 69 km/h sprinting
// Riding with a trainer: real watts against slope, tyres and air. m is rider and bike in kg, draft 0 to 1
export const pull=(watts,v,g,m,draft=0)=>watts*.97/(m*Math.max(v,1))-(v>.1||watts>0?G*(g+.004):0)-.5*1.2*.32*(1-.28*draft)*v*v/m;
const BIKE=8;
const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export class Race{
 constructor(key,{laps=2,level='mid',seed=7,rivals=5,rev=false,ride={top:1,push:1,grip:1,rest:1},human=null}={}){this.human=human; // human: {kg, ftp} when the player pedals a trainer
  this.track=new Track(key,rev);this.ride=ride;this.key=key;this.laps=laps;this.level=level;this.rand=rng(seed);this.t=0;this.clock=0;this.phase='grid';this.events=[];this.track.speeds(10.2,6,40);
  const L=LEVELS[level];this.L=L;this.riders=[];
  // grid: two columns behind the line, the player starts fourth
  for(let i=0;i<rivals+1;i++){const s=-3.2-i*2.1,d=i%2?1.25:-1.25;const r={id:i,s:wrap(s,this.track.L),d,prog:s,v:0,x:0,y:0,z:0,h:0,steer:0,lean:0,crank:i*1.1,wheel:0,cad:0,sprint:0,pedal:0,laps:[],lapStart:0,done:0,draft:0,off:false,
    skill:1+(.028-.016*i)+(this.rand()-.5)*.014,line:(this.rand()-.5)*2.4,burst:4+this.rand()*20,vd:0};this.riders.push(r)}
  // drinks on the road: riding through one gives back stamina, and it returns later
  this.drinks=[];const N=Math.round(this.track.L/170);for(let i=0;i<N;i++){const s=wrap((i+.62)*this.track.L/N+(this.rand()-.5)*40,this.track.L),k=this.track.at(s,0).k;this.drinks.push({s,d:Math.max(-1,Math.min(1,-k*60+(this.rand()-.5)*1.7))*(this.track.half-1.9),back:0})}
  this.me=this.riders[Math.min(3,rivals)];const p=this.me;p.player=true;p.power=1;p.skill=1;for(const r of this.riders)this.place(r,0)}
 place(r,extra=0){const o=this.track.at(r.s,r.d);r.x=o.x;r.y=o.y;r.z=o.z;r.h=Math.atan2(o.tz,o.tx)+extra;r.i=Math.round(r.s/this.track.ds)%this.track.n}
 emit(type,o={}){this.events.push({type,...o})}
 start(){this.phase='count';this.t=0;this.beep=4}
 // back on the road where the player left it
 rescue(){const p=this.me;p.d=clamp(p.d,-2,2);p.v=0;p.steer=0;this.place(p)}
 step(dt,inp){
  if(this.phase==='count'){this.t+=dt;const n=3-Math.floor(this.t);if(n<this.beep&&n>=0){this.beep=n;this.emit(n?'beep':'go',{n})}if(this.t>=3){this.phase='race';this.clock=0}else return}
  if(this.phase==='grid')return;if(this.phase==='race')this.clock+=dt;else this.after=(this.after||0)+dt;this.t+=dt;
  const p=this.me;this.player(p,dt,this.phase==='race'?inp:{gas:p.v<6?.4:0,brake:p.v>9?.35:0,left:0,right:0,sprint:0,auto:1});
  for(const r of this.riders)if(!r.player)this.rival(r,dt);
  this.contact(dt);for(const r of this.riders)this.progress(r,dt);
  for(const b of this.drinks){if(b.back>this.t)continue;let ds=b.s-p.s;ds-=Math.round(ds/this.track.L)*this.track.L;if(Math.abs(ds)<.9&&Math.abs(b.d-p.d)<.85){b.back=this.t+14;p.power=Math.min(1,p.power+.38);p.tired=false;if(this.phase==='race'&&!this.human)this.emit('drink')}}
 }
 player(p,dt,inp){const T=this.track,c=T.at(p.s,p.d),half=T.half,H=this.human;if(H)inp=this.steerer(p,inp);const st=clamp((inp.right||0)-(inp.left||0),-1,1);
  // keys are on or off, so the bars move to the new angle over a fraction of a second and return faster
  const rate=(Math.abs(st)<Math.abs(p.steer)||st*p.steer<0)?6.5:3.6;p.steer+=clamp(st-p.steer,-rate*dt,rate*dt);
  p.off=Math.abs(p.d)>half+.25;const wantSprint=inp.sprint&&p.power>.02&&!p.tired;if(p.power<=.02)p.tired=true;if(p.tired&&(p.power>.22||!inp.sprint&&p.power>.08))p.tired=false;
  p.sprint=wantSprint?1:0;p.pedal=(inp.gas||wantSprint)&&!inp.brake?1:0;
  p.power=clamp(p.power+dt*(p.sprint?-.17:((p.pedal?.062:.10)+(p.draft>.3?.05:0))*this.ride.rest),0,1);
  const along=Math.cos(p.h)*c.tx+Math.sin(p.h)*c.tz,grade=c.g*along,top=(p.sprint?SPRINT:FLAT)*this.ride.top+p.draft*1.3;let a=0;
  if(H){const w=inp.watts||0;p.watts=w;p.power=1;p.tired=false;p.sprint=0;p.pedal=w>8?1:0;p.rpm=inp.cadence||0;a=pull(w,p.v,grade,H.kg+BIKE,p.draft)}
  else{if(p.pedal)a+=(p.sprint?5.6:4.3)*this.ride.push*(1-p.v/top)*(typeof inp.gas==='number'&&!p.sprint?inp.gas:1);else a-=.22+.0024*p.v*p.v;
  a-=G*grade*(p.v>.6||p.pedal?1.35:0)}if(inp.brake)a-=9.5*inp.brake*(p.v>0?1:0);if(p.off)a-=Math.max(0,p.v-5.2)*1.7;
  if(!H)a-=.55*Math.abs(p.steer)*clamp(p.v/14,0,1.4);p.v=clamp(p.v+a*dt,0,27);p.braking=!!inp.brake&&p.v>1;
  // turning: tyres hold about 1.15 g sideways on the road and half of that beside it
  const grip=(p.off?6.2:11.4)*this.ride.grip,vv=Math.max(p.v,.1),max=Math.min(1.7,grip/vv)*clamp(p.v/2.2,0,1);let yaw=p.steer*max;
  // help: part of every bend is followed by itself, and a straight bike lines up with the road
  let he=Math.atan2(c.tz,c.tx)-p.h;he=Math.atan2(Math.sin(he),Math.cos(he));const as=inp.auto?1:this.L.assist;if(Math.abs(he)<1.1&&p.v>1)yaw+=clamp(as*(p.v*c.k)+(1-Math.abs(p.steer))*he*as*2.2+(inp.auto?clamp(((inp.lane||0)-p.d)*.12,-.3,.3):0),-max,max)*(st&&Math.sign(st)!==Math.sign(c.k)?.45:1);
  yaw=clamp(yaw,-max*1.05,max*1.05);p.h+=yaw*dt;p.yaw=yaw;p.x+=Math.cos(p.h)*p.v*dt;p.z+=Math.sin(p.h)*p.v*dt;
  this.locate(p);
  // guard rail: slide along it, lose speed according to the angle, and point slightly back at the road
  const lim=T.wall-.42;if(Math.abs(p.d)>lim){const o=T.at(p.s,0),sd=Math.sign(p.d),fwd=Math.cos(p.h)*o.tx+Math.sin(p.h)*o.tz>=0?1:-1,th=Math.atan2(o.tz*fwd,o.tx*fwd);let da=p.h-th;da=Math.atan2(Math.sin(da),Math.cos(da));const into=Math.max(0,Math.sin(da)*sd*fwd);
   p.x+=o.tz*(p.d-sd*lim);p.z-=o.tx*(p.d-sd*lim);p.d=sd*lim;if(into>.02){const hit=into*p.v;p.v*=1-Math.min(.62,into*.95);p.h=th-sd*fwd*Math.min(.10,.03+into*.14);p.steer*=.2;if(hit>1)this.emit('hit',{power:Math.min(1,hit/6)})}else p.v-=Math.min(p.v,2*dt)}
  p.y=T.at(p.s,p.d).y;const want=Math.atan(p.v*yaw/G)*1.0;p.lean+=(want-p.lean)*(1-Math.exp(-dt*7.5))}
 // on a trainer the hands are not on the keys: the bike follows the road, brakes for bends and goes round slower riders. Keys still work
 steerer(p,inp){const T=this.track,safe=T.v[(p.i+Math.round(4+p.v*.5))%T.n];let lane=0,near=16;for(const o of this.riders){if(o===p)continue;let ds=o.prog-p.prog;ds-=Math.round(ds/T.L)*T.L;if(ds>-1&&ds<near&&p.v>o.v+.25&&Math.abs(o.d-p.d)<1.4){near=ds;const side=o.d>0?-1:1;lane=clamp(o.d+side*1.7,-(T.half-.8),T.half-.8)}}
  p.lane=(p.lane||0)+(lane-(p.lane||0))*.02;return{...inp,sprint:0,auto:1,lane:p.lane,brake:Math.max(inp.brake||0,p.v>safe*1.03?clamp((p.v-safe)*.35,.1,1):0)}}
 locate(r){const q=this.track.near(r.x,r.z,r.i);r.i=q.i;let ds=q.s-r.s;ds-=Math.round(ds/this.track.L)*this.track.L;r.prog+=ds;r.s=q.s;r.d=q.d}
 rival(r,dt){const T=this.track,n=T.n,ix=Math.floor(r.s/T.ds)%n,me=this.me,g=T.g[ix];const gap=r.prog-me.prog;
  let pace=this.L.pace*r.skill;if(this.phase==='race'){if(gap>14)pace*=1-Math.min(.13,(gap-14)/480);else if(gap<-22)pace*=1+Math.min(.10,(-gap-22)/600)}
  if(r.done)pace*=.6;
  const left=this.laps*T.L-r.prog;r.burst-=dt;if(r.burst<-5)r.burst=9+this.rand()*16;const go=r.burst<0&&g>-.02||left<170&&left>0;r.sprint+=((go?1:0)-r.sprint)*Math.min(1,dt*3);
  const top=(FLAT+1.0+r.sprint*2.4-g*46)*pace,safe=T.v[(ix+6)%n]*Math.min(1.02,.93+(.07*(pace-.9)/.12)),target=Math.max(3,Math.min(top,safe));
  let dv=target-r.v;
  // against a trainer the others ride on watts too, set around what the player can hold for an hour
  if(this.human){const w=this.human.ftp*this.L.effort*(pace/this.L.pace)**2.5*(1+r.sprint*.25);dv=r.v>safe?safe-r.v:1;r.v=Math.max(0,r.v+(dv<0?Math.max(dv*1.6,-7.5):pull(w,r.v,g,this.human.kg+BIKE,.25))*dt)}
  else r.v=Math.max(0,r.v+clamp(dv*1.6,-7.5,3.6*(1-r.v/22))*dt);r.pedal=dv>-.8?1:0;r.braking=dv<-1.2;
  // line: drift to the inside of the bend that is coming, keep some personal space, go round whoever is in the way
  let k=0;for(let j=4;j<24;j+=5)k+=T.k[(ix+j)%n]/4;let want=clamp(k*95,-1,1)*(T.half-1.5)+r.line*(1-Math.min(1,Math.abs(k)*60));
  for(const o of this.riders){if(o===r)continue;const ds=o.prog-r.prog;const dd=o.d-r.d;if(ds>-1.2&&ds<9&&Math.abs(dd)<1.15&&(r.v>o.v-.4||ds<2)){const side=dd>0?-1:1;let w=o.d+side*1.45;if(Math.abs(w)>T.half-.5)w=o.d-side*1.45;want=w;if(ds<2.6&&ds>0&&Math.abs(dd)<.6)r.v=Math.min(r.v,Math.max(2,o.v-.1));break}}
  want=clamp(want,-(T.half-.55),T.half-.55);const vd=clamp((want-r.d)*1.1,-1.5,1.5)*clamp(r.v/6,0,1);r.vd+=(vd-r.vd)*Math.min(1,dt*4);r.d+=r.vd*dt;
  const adv=r.v*dt/(1-r.d*T.k[ix]);r.prog+=adv;r.s=wrap(r.s+adv,T.L);const o=T.at(r.s,r.d);r.x=o.x;r.y=o.y;r.z=o.z;const nh=Math.atan2(o.tz,o.tx)+Math.atan2(r.vd,Math.max(3,r.v));r.h=nh;
  const lean=Math.atan(clamp(r.v*r.v*o.k,-12,12)/G)+clamp(r.vd*.05,-.1,.1);r.lean+=(lean-r.lean)*Math.min(1,dt*6);r.steer=clamp(o.k*14,-1,1);r.off=false}
 contact(dt){const R=this.riders,p=this.me;p.draft+=(0-p.draft)*Math.min(1,dt*2.2);
  for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j],ds=a.prog-b.prog,L=this.track.L,rs=ds-Math.round(ds/L)*L;if(Math.abs(rs)>12)continue;const dd=a.d-b.d;
   if(a.player||b.player){const o=a.player?b:a,q=(o===a?rs:-rs);if(q>1.5&&q<9.5&&Math.abs(dd)<1.1&&p.v>7)p.draft=Math.min(1,p.draft+dt*3.4)}
   if(Math.abs(rs)<1.65&&Math.abs(dd)<.62){const push=(.62-Math.abs(dd))*Math.min(1,dt*14),sg=dd>=0?1:-1,front=rs>0?a:b,rear=rs>0?b:a;
    for(const[r,m]of[[a,sg],[b,-sg]]){const mv=push*m*.5*(r.player?1:1.2);if(r.player){const o=this.track.at(r.s,0);r.x-=o.tz*mv;r.z+=o.tx*mv;this.locate(r)}else r.d=clamp(r.d+mv,-this.track.half,this.track.half)}
    if(Math.abs(rs)>.9&&rear.v>front.v){const e=rear.v-front.v;rear.v-=e*.8;front.v+=e*.15;if((a.player||b.player)&&e>.8)this.emit('bump',{power:Math.min(1,e/5)})}}}}
 progress(r,dt){const adv=r.v*dt;r.wheel+=adv/.339;const ratio=r.v<5?2.6:r.v<9?3.4:4.25;const cad=r.pedal?(r.player&&this.human&&r.rpm?r.rpm/60*2*Math.PI*dt:adv/(.339*ratio)):0;r.cad=cad/dt;r.crank+=cad;
  if(r.done)return;const clock=this.clock+(this.after||0);const lap=Math.floor(r.prog/this.track.L);if(lap>r.laps.length&&r.prog>0){const over=(r.prog-lap*this.track.L)/Math.max(.5,r.v),at=clock-over;r.laps.push(at-r.lapStart);r.lapStart=at;
   if(r.laps.length>=this.laps){r.done=at;if(r.player){this.phase='done';this.emit('finish',{time:at,rank:this.rank(r)})}}else if(r.player)this.emit('lap',{n:r.laps.length,time:r.laps.at(-1)})}}
 // seconds to the rider in front and behind; null when there is none
 gap(k){const o=this.order(),i=o.indexOf(this.me),r=o[i+k];return r?{r,t:Math.abs(r.prog-this.me.prog)/Math.max(4,(r.v+this.me.v)/2)}:null}
 guess(r){return r.done||this.clock+(this.after||0)+Math.max(0,this.laps*this.track.L-r.prog)/Math.max(6,r.prog/Math.max(1,this.clock+(this.after||0)))}
 order(){return[...this.riders].sort((a,b)=>a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:b.prog-a.prog)}
 rank(r=this.me){return this.order().indexOf(r)+1}
 save(){return{key:this.key,laps:this.laps,level:this.level,t:this.t,clock:this.clock,phase:this.phase,riders:this.riders.map(r=>({...r})),drinks:this.drinks.map(b=>({...b}))}}
 load(o){Object.assign(this,{t:o.t,clock:o.clock,phase:o.phase});o.riders.forEach((r,i)=>Object.assign(this.riders[i],r));if(o.drinks)this.drinks=o.drinks.map(b=>({...b}))}
}
// Drives like a careful person with four keys: used by the tests
export function robot(race,skill=1){const p=race.me,T=race.track,n=T.n,i=p.i,o=T.at(p.s+3+p.v*.55,0);let k=0;for(let j=3;j<18;j+=5)k+=T.k[(i+j)%n]/3;const aim=T.at(p.s+3+p.v*.6,Math.max(-1,Math.min(1,k*80))*1.8);let e=Math.atan2(aim.z-p.z,aim.x-p.x)-p.h;e=Math.atan2(Math.sin(e),Math.cos(e));const safe=T.v[(i+Math.round(4+p.v*.25))%n]*skill;return{left:e<-.045?1:0,right:e>.045?1:0,gas:p.v<safe?1:0,brake:p.v>safe*1.08?1:0,sprint:Math.abs(k)<.006&&p.power>.35&&p.v<safe-2?1:0}}
