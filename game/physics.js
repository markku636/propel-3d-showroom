// Race rules and movement. No drawing here, so whole races can also be run without a screen. Units: metres, seconds.
import {tr} from './i18n.js?v=01020640';
import {Hazards,BANANA} from './hazards.js?v=01020640';
import {Track,wrap} from './track.js?v=01020640';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,G=9.81;
export const LEVELS={easy:{name:tr('輕鬆'),pace:.87,assist:.62,effort:.78},mid:{name:tr('一般'),pace:.94,assist:.38,effort:.92},hard:{name:tr('挑戰'),pace:1.01,assist:.12,effort:1.06}};
export const FLAT=14.8,SPRINT=19.2;          // top speed on the flat: 53 km/h pedalling, 69 km/h sprinting
// Riding behind somebody: the air is already moving, so the same legs give more speed. Full up to SLIP[1] metres behind, gone at SLIP[2]; straight behind is best
// Steering with thumbs or by tilting. turn: how fast the bars go over (keys: 3.6). wide: the angle off the road, in radians, where holding on adds nothing more. back: how strongly the bike lines up again during the `after` seconds since the bars were let go
const EASE={turn:1.9,wide:.7,back:2.6,after:1.1};
const SLIP=[1.5,6,13],TOW=2.6;          // TOW: m/s added to the top speed in full shelter
export const shelter=(gap,side)=>gap<=SLIP[0]||gap>=SLIP[2]?0:clamp((SLIP[2]-gap)/(SLIP[2]-SLIP[1]),0,1)*clamp((1.35-Math.abs(side))/.5,0,1);
// Riding with a trainer: real watts against slope, tyres and air. m is rider and bike in kg, draft 0 to 1
// cda and crr: 1 for the bike as it comes, see parts.js
export const pull=(watts,v,g,m,draft=0,cda=1,crr=1)=>watts*.97/(m*Math.max(v,1))-(v>.1||watts>0?G*(g+.004*crr):0)-.5*1.2*.32*cda*(1-.28*draft)*v*v/m;
// the watts that shelter saves at this speed
export const saved=(v,draft,cda=1)=>.5*1.2*.32*cda*.28*draft*v**3/.97;
const NEAR=40;   // metres from the first to the last rider: closer than that counts as riding together
export const BIKE=8;
// how a rider in a shared race is told to the others
// share: 'w' tells watts, 'kg' tells watts per kilo, 'off' tells neither, nor the cadence. Never both, because together they give away the weight
export const tell=(race,share='w',r=race.me)=>{const o=race.track.at(r.s,0),e=r.h-Math.atan2(o.tz,o.tx),f=(x,k)=>Math.round(x*k)/k,w=race.human?r.watts||0:0;return[f(race.now,1e3),f(r.prog,100),f(r.d,100),f(r.v,100),f(Math.atan2(Math.sin(e),Math.cos(e)),200),f(r.lean,200),f(r.steer,100),(r.pedal?1:0)+(r.sprint>.5?2:0),race.human&&share!=='off'?Math.round(r.rpm||0):0,share==='w'?Math.round(w):0,share==='kg'?f(w/race.human?.kg||0,100):0]};
// prizes for everyone at the end of a shared race: each rider gets at most one, in this order. tally: seconds in front, seconds drafting, top speed, knocks, drinks, shouts, share of the time together, best five seconds in watts, how even the watts were (0 to 100)
const PRIZES=[[tr('衝刺王'),(r,R)=>R.score(r),1],[tr('破風手'),r=>r.tally?.[0],8],[tr('跟車大師'),r=>r.tally?.[1],8],[tr('碰碰車'),r=>r.tally?.[3],3,'play'],[tr('大力士'),r=>r.tally?.[7],100,'watt'],[tr('穩定輸出'),r=>r.tally?.[8],60,'watt'],[tr('啦啦隊長'),r=>r.tally?.[5],3],[tr('水壺收藏家'),r=>r.tally?.[4],2,'play'],[tr('飆速達人'),r=>r.tally?.[2],1]];
// a group ride is judged as one: the share of the time that everyone was close together, as seen by all who finished
export const close=race=>{const a=race.riders.map(r=>r.done?r.tally?.[6]:undefined).filter(Number.isFinite);return Math.round(a.length?a.reduce((s,v)=>s+v,0)/a.length:0)};
export const prizes=race=>{const out=new Map(),R=race.riders.filter(r=>r.done);for(const[name,f,min,kind]of PRIZES){if(kind&&kind!==(race.human?'watt':'play'))continue;let b=null,bv=0;for(const r of R){const v=f(r,race)||0;if(v>=min&&v>bv){b=r;bv=v}}if(b&&!out.has(b))out.set(b,name)}for(const r of R)if(!out.has(r))out.set(r,tr('快樂完騎'));return out};
const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export class Race{
 constructor(key,{laps=2,level='mid',seed=7,rivals=5,rev=false,ride={top:1,push:1,grip:1,rest:1},human=null,slot=null,group=false,pal=0,hazards=false}={}){this.group=group;this.human=human;this.pal=pal;   // pal: m/s of the one other rider, who keeps the player company
   // human: {kg, ftp} when the player rides on real watts
  // slot: place on the grid in a race with other people; then nobody is driven by the computer
  this.track=new Track(key,rev);this.ride=ride;this.key=key;this.laps=laps;this.level=level;this.rand=rng(seed);this.t=0;this.clock=0;this.phase='grid';this.events=[];this.touching=new Set();this.track.speeds(10.2,6,40);
  const L=LEVELS[level];this.L=L;this.riders=[];
  // grid: two columns behind the line, the player starts fourth
  for(let i=0;i<rivals+1;i++)this.riders.push(this.rider(i));if(slot!==null)this.rand=rng(seed+1);   // the drinks of a shared race do not depend on how many ride
  // drinks on the road: riding through one gives back stamina, and it returns later
  this.drinks=[];const N=Math.round(this.track.L/170);for(let i=0;i<N;i++){const s=wrap((i+.62)*this.track.L/N+(this.rand()-.5)*40,this.track.L),k=this.track.at(s,0).k;this.drinks.push({s,d:Math.max(-1,Math.min(1,-k*60+(this.rand()-.5)*1.7))*(this.track.half-1.9),back:0})}
  // things on the road: from the seed alone, and without touching the other numbers drawn from it
  this.hazards=hazards?new Hazards(this.track,seed,{drinks:this.drinks,watts:!!human}):null;
  this.shared=slot!==null;this.me=this.riders[slot??Math.min(3,rivals)];if(this.shared)for(const r of this.riders)if(r!==this.me)this.wire(r);this.sprints=[];this.tally=[0,0,0,0,0,0,0,0,0];this.effort=[0,0,0,0];this.together=[0,0];const p=this.me;p.player=true;p.power=1;p.skill=1;for(const r of this.riders)this.place(r,0)}
 rider(i){const s=-3.2-i*2.1,d=i%2?1.25:-1.25;return{id:i,s:wrap(s,this.track.L),d,prog:s,v:0,x:0,y:0,z:0,h:0,steer:0,lean:0,crank:i*1.1,wheel:0,cad:0,sprint:0,pedal:0,laps:[],lapStart:0,done:0,draft:0,off:false,
    skill:1+(.028-.016*i)+(this.rand()-.5)*.014,line:(this.rand()-.5)*2.4,burst:4+this.rand()*20,vd:0}}
 wire(r){r.net={at:-9,prog:r.prog,d:r.d,v:0,e:0,lean:0,steer:0}}
 // someone else joins a group ride that is under way; drawn from the first word they send
 add(){const r=this.rider(this.riders.length);this.wire(r);this.riders.push(r);this.place(r);return r}
 // this rider enters a race that began `since` seconds ago (3 of them countdown): at the saved place, or behind the last of the others
 enter(since,from){const p=this.me,L=this.track.L;this.start();this.t=Math.max(0,since);if(since<3)return;this.beep=0;this.phase='race';this.clock=since-3;let prog=from?.prog;
  if(prog===undefined){const o=this.riders.filter(r=>r!==p&&!r.out&&!r.done&&r.net.at>=0).sort((a,b)=>a.prog-b.prog)[0];prog=(o?o.prog+o.v*(this.now-o.net.at):0)-7;p.d=o?.d>0?-1.2:1.2;p.v=o?o.v*.8:0}else{p.d=clamp(from.d,-this.track.half,this.track.half);p.v=4}
  p.prog=Math.max(prog,-20);p.s=wrap(p.prog,L);const k=Math.max(0,Math.floor(p.prog/L));p.part=from?.laps?.length!==k;p.laps=p.part?Array(k).fill(Infinity):[...from.laps];p.lapStart=p.part?this.clock:from.lapStart;p.nextSprint=Math.max(0,Math.floor(p.prog/L*this.track.gates+.5));p.power=from?.power??1;if(from?.tally)this.tally=[...from.tally];if(from?.together)this.together=[...from.together];this.place(p)}
 place(r,extra=0){const o=this.track.at(r.s,r.d);r.x=o.x;r.y=o.y;r.z=o.z;r.h=Math.atan2(o.tz,o.tx)+extra;r.i=Math.round(r.s/this.track.ds)%this.track.n}
 // sprint points, half way round each lap, or several in each lap of a long route: the first three across get 3, 2 and 1. gate(k): how far from the start point k lies, in laps
 gate(k){return(k+.5)/this.track.gates}
 cross(r,k,time){const l=this.sprints[k]??=[];if(l.some(o=>o.r===r))return 0;l.push({r,time});l.sort((a,b)=>a.time-b.time);return l.findIndex(o=>o.r===r)+1}
 score(r){return this.sprints?.reduce((s,l)=>{const i=l.findIndex(o=>o.r===r);return s+(i>=0&&i<3?3-i:0)},0)||0}
 get now(){return this.clock+(this.after||0)}
 emit(type,o={}){if(this.tally&&(type==='hit'||type==='bump'||type==='trip'))this.tally[3]++;this.events.push({type,...o})}
 start(){this.phase='count';this.t=0;this.beep=4}
 // back on the road where the player left it
 rescue(){const p=this.me;p.d=clamp(p.d,-2,2);p.v=0;p.steer=0;this.place(p)}
 step(dt,inp){
  if(this.phase==='count'){this.t+=dt;const n=3-Math.floor(this.t);if(n<this.beep&&n>=0){this.beep=n;this.emit(n?'beep':'go',{n})}if(this.t>=3){this.phase='race';this.clock=0}else return}
  if(this.phase==='grid')return;if(this.phase==='race')this.clock+=dt;else this.after=(this.after||0)+dt;this.t+=dt;
  const p=this.me;this.player(p,dt,this.phase==='race'?inp:{gas:p.v<6?.4:0,brake:p.v>9?.35:0,left:0,right:0,sprint:0,auto:1});
  for(const r of this.riders)if(!r.player)r.net?this.remote(r,dt):this.pal?this.company(r,dt):this.rival(r,dt);
  if(this.shared&&this.phase==='race'){const y=this.tally;const on=this.riders.filter(o=>o!==p&&!o.out&&!o.done&&!o.still);if(on.length&&on.every(o=>o.prog<p.prog))y[0]+=dt;if(on.length){const g=this.together;g[1]+=dt;if(Math.max(p.prog,...on.map(o=>o.prog))-Math.min(p.prog,...on.map(o=>o.prog))<=NEAR)g[0]+=dt;y[6]=100*g[0]/g[1]}if(p.draft>.4)y[1]+=dt;y[2]=Math.max(y[2],p.v*3.6);
   if(this.human){const e=this.effort,w=p.watts||0;e[0]+=(w-e[0])*dt/5;if(this.clock>5)y[7]=Math.max(y[7],e[0]);if(this.clock>15){e[1]+=dt;const q=w-e[2];e[2]+=q*dt/e[1];e[3]+=dt*q*(w-e[2]);y[8]=e[2]>20&&e[1]>30?clamp(100*(1-Math.sqrt(e[3]/e[1])/e[2]),0,100):0}}}
  if(this.hazards)this.road(dt);this.contact(dt);for(const r of this.riders){this.wobble(r,dt);this.progress(r,dt)}
  for(const b of this.drinks){if(b.back>this.t)continue;let ds=b.s-p.s;ds-=Math.round(ds/this.track.L)*this.track.L;if(Math.abs(ds)<.9&&Math.abs(b.d-p.d)<.85){b.back=this.t+14;if(this.tally)this.tally[4]++;p.power=Math.min(1,p.power+.38);p.tired=false;if(this.phase==='race'&&!this.human)this.emit('drink')}}
 }
 player(p,dt,inp){const T=this.track,c=T.at(p.s,p.d),half=T.half,H=this.human;if(H)inp=this.steerer(p,inp);const st=clamp((inp.right||0)-(inp.left||0),-1,1),soft=H?0:inp.soft||0,idle=Math.abs(st)<.15;   // soft: 1 for the buttons on the screen, 2 for tilting, which is fine by itself
  // keys are on or off, so the bars move to the new angle over a fraction of a second and return faster
  const rate=(Math.abs(st)<Math.abs(p.steer)||st*p.steer<0)?6.5:soft===1?EASE.turn:3.6;p.steer+=clamp(st-p.steer,-rate*dt,rate*dt);
  p.off=Math.abs(p.d)>half+.25;const wantSprint=inp.sprint&&p.power>.02&&!p.tired;if(p.power<=.02)p.tired=true;if(p.tired&&(p.power>.22||!inp.sprint&&p.power>.08))p.tired=false;
  p.sprint=wantSprint?1:0;p.pedal=(inp.gas||wantSprint)&&!inp.brake?1:0;
  p.power=clamp(p.power+dt*(p.sprint?-.17*(1-.35*p.draft):((p.pedal?.062:.10)+.09*p.draft)*this.ride.rest),0,1);
  const daze=p.daze>0?.4:1;   // after a knock it takes a moment to get going again
  const along=Math.cos(p.h)*c.tx+Math.sin(p.h)*c.tz,grade=c.g*along,top=(p.sprint?SPRINT:FLAT)*this.ride.top+p.draft*(p.sprint?TOW*.6:TOW);let a=0;
  if(H){const w=inp.watts||0;p.watts=w;p.power=1;p.tired=false;p.sprint=0;p.pedal=w>8?1:0;p.rpm=inp.cadence||0;a=pull(w,p.v,grade,H.kg+BIKE+(this.ride.kg||0),p.draft,this.ride.cda,this.ride.crr)}
  else{if(p.pedal)a+=(p.sprint?5.6:4.3)*this.ride.push*(1-p.v/top)*(typeof inp.gas==='number'&&!p.sprint?inp.gas:1)*daze;else a-=.22+.0024*p.v*p.v;
  a-=G*grade*(p.v>.6||p.pedal?1.35:0)*(grade>0?this.ride.climb||1:1)}// riding as a group: whoever has dropped back and keeps pedalling is helped up to the rider in front
  if(this.group&&p.pedal&&!inp.brake){let f=null;for(const o of this.riders)if(o!==p&&!o.out&&!o.done&&!o.still&&(!f||o.prog>f.prog))f=o;const gap=f?f.prog-p.prog:0;p.help=gap>10?clamp((gap-10)/50,0,1):0;a+=p.help*(H?clamp(p.watts/(.5*(H.ftp||150)),.3,1):1)*2.2*clamp((f?f.v+4-p.v:0)/4,0,1)}else p.help=0;
  // close behind a wheel the rider eases off by themselves and stays there; a sprint or a turn of the bars goes past
  const tow=p.tow;if(tow&&!H&&!p.sprint&&tow.r.v>4&&tow.gap<4.2&&Math.abs(tow.side)<.8&&p.v>tow.r.v)a=Math.min(a,Math.max(-6,(tow.r.v-p.v)*2.4+(tow.gap-2.5)*1.2));
  // somebody on the road ahead: the bike slows down by itself, however hard the rider pushes on
  const cap=this.hazards?this.hazards.cap(p):Infinity;p.yields=p.v>cap-.5&&p.v>.3;if(p.v>cap)a=Math.min(a,-9);
  if(inp.brake)a-=9.5*inp.brake*(p.v>0?1:0);if(p.off)a-=Math.max(0,p.v-5.2)*1.7;
  if(!H)a-=.55*Math.abs(p.steer)*clamp(p.v/14,0,1.4);p.v=Math.min(clamp(p.v+a*dt,0,27),Math.max(cap,p.v-30*dt));p.braking=(!!inp.brake||p.yields)&&p.v>1;
  // turning: tyres hold about 1.15 g sideways on the road and half of that beside it
  const grip=(p.off?6.2:11.4)*this.ride.grip,vv=Math.max(p.v,.1),max=Math.min(1.7,grip/vv)*clamp(p.v/2.2,0,1);let yaw=p.steer*max;
  // help: part of every bend is followed by itself, and a straight bike lines up with the road
  let he=Math.atan2(c.tz,c.tx)-p.h;he=Math.atan2(Math.sin(he),Math.cos(he));const as=inp.auto?1:this.L.assist;
  // thumbs on a screen: the further the bike already points away from the road, the less the bars still add, and after letting go it comes back to the road's direction by itself, from any angle
  if(soft){if(p.steer*he<0)yaw*=clamp(1-Math.abs(he)/EASE.wide,0,1);p.turned=idle?Math.max(0,(p.turned||0)-dt):EASE.after;if(Math.abs(he)>=1.1&&p.v>.4&&(idle||st*he>0))yaw=max*(Math.abs(he)>2&&Math.abs(p.d)>1?Math.sign(p.d):Math.sign(he))}   // facing backwards, it turns round on the side of the road that has room
  const back=soft&&idle&&p.turned>0?Math.max(as*2.2,EASE.back):as*2.2;if(Math.abs(he)<1.1&&p.v>1)yaw+=clamp(as*(p.v*c.k)+(1-Math.abs(p.steer))*he*back+(inp.auto?clamp(((inp.lane||0)-p.d)*.12,-.3,.3):0),-max,max)*(st&&Math.sign(st)!==Math.sign(c.k)?.45:1);
  yaw=clamp(yaw,-max*1.05,max*1.05);p.h+=yaw*dt;p.yaw=yaw;p.x+=Math.cos(p.h)*p.v*dt;p.z+=Math.sin(p.h)*p.v*dt;
  this.locate(p);
  // guard rail: slide along it, lose speed according to the angle, and point slightly back at the road
  const lim=T.wall-.42;if(Math.abs(p.d)>lim){const o=T.at(p.s,0),sd=Math.sign(p.d),fwd=Math.cos(p.h)*o.tx+Math.sin(p.h)*o.tz>=0?1:-1,th=Math.atan2(o.tz*fwd,o.tx*fwd);let da=p.h-th;da=Math.atan2(Math.sin(da),Math.cos(da));const into=Math.max(0,Math.sin(da)*sd*fwd);
   p.x+=o.tz*(p.d-sd*lim);p.z-=o.tx*(p.d-sd*lim);p.d=sd*lim;if(into>.02){const hit=into*p.v;p.v*=1-Math.min(.62,into*.95);p.h=th-sd*fwd*Math.min(.10,.03+into*.14);p.steer*=.2;if(hit>1)this.emit('hit',{power:Math.min(1,hit/6)})}else p.v-=Math.min(p.v,2*dt)}
  p.y=T.at(p.s,p.d).y;const want=Math.atan(p.v*yaw/G)*1.0;p.lean+=(want-p.lean)*(1-Math.exp(-dt*7.5))}
 // on a trainer the hands are not on the keys: the bike follows the road, brakes for bends and goes round slower riders. Keys still work
 steerer(p,inp){const T=this.track,safe=T.v[(p.i+Math.round(4+p.v*.5))%T.n]*(this.ride.hold||1);let lane=0,near=16,best=99;for(const o of this.riders){if(o===p||o.out||o.done||o.still)continue;let ds=o.prog-p.prog;ds-=Math.round(ds/T.L)*T.L;const more=p.v-o.v;
   // much the same speed: sit in behind them, out of the wind. Faster: swing out in time
   if(ds>-1&&ds<near&&more>.25&&ds<3.2+more*more*3&&Math.abs(o.d-p.d)<1.4){near=ds;best=0;const side=o.d>0?-1:1;lane=clamp(o.d+side*1.7,-(T.half-.8),T.half-.8)}else if(ds>2&&ds<SLIP[2]&&ds<best&&more>-2.5&&near===16){best=ds;lane=clamp(o.d,-(T.half-1),T.half-1)}}
  if(this.hazards)lane=this.hazards.way(p,lane)??lane;
  p.lane=(p.lane||0)+(lane-(p.lane||0))*.02;return{...inp,sprint:0,auto:1,lane:p.lane,brake:Math.max(inp.brake||0,p.v>safe*1.03?clamp((p.v-safe)*.35,.1,1):0)}}
 locate(r){const q=this.track.near(r.x,r.z,r.i);r.i=q.i;let ds=q.s-r.s;ds-=Math.round(ds/this.track.L)*this.track.L;r.prog+=ds;r.s=q.s;r.d=q.d}
 // someone else's rider: moves on at the last known speed and is drawn gently towards where it must be by now
 hear(i,a){const r=this.riders[i];if(!r?.net||r.out||a[0]<r.net.at)return;if(r.net.at<0&&Math.abs(a[1]-r.prog)>14){r.prog=a[1];r.d=a[2];r.v=a[3];r.s=wrap(r.prog,this.track.L)}const[at,prog,d,v,e,lean,steer,f,rpm]=a;Object.assign(r.net,{at,prog,d,v,e,lean,steer});r.watts=a[9];r.wkg=a[10];r.pedal=f&1;r.sprint=f&2?1:0;r.rpm=rpm}
 remote(r,dt){const T=this.track,n=r.net;if(r.out)return;if(n.at>=0){const old=this.now-n.at,age=clamp(old,0,.8),along=n.v*Math.cos(n.e),want=n.prog+along*age,err=want-r.prog;let adv;r.idle=n.v<.4&&this.phase!=='count'?(r.idle||0)+dt:0;r.still=old>1.6||r.idle>6;   // gone quiet, or standing on the road
   if(old>1.6)r.pedal=0;if(Math.abs(err)>14)adv=err;else adv=clamp((age<.8?along:0)+err*3,Math.min(0,along),34)*dt;
   r.braking=r.v-n.v>.4;r.v+=((old<.9?n.v:0)-r.v)*Math.min(1,dt*(old<.9?9:3));r.prog+=adv;r.s=wrap(r.s+adv,T.L);r.d+=(n.d+(n.v*Math.sin(n.e))*Math.min(age,.3)-r.d)*Math.min(1,dt*8);r.lean+=(n.lean-r.lean)*Math.min(1,dt*9);r.steer+=(n.steer-r.steer)*Math.min(1,dt*9);r.e=(r.e||0)+(n.e-(r.e||0))*Math.min(1,dt*9)}
  this.place(r,r.e||0)}
 // rides beside the player at an even speed, and holds a line in front, so that the player can sit in behind; on real watts at an even effort, so slower uphill. Waits for a player who falls back, and closes a gap in front
 company(r,dt){const T=this.track,me=this.me,ix=Math.floor(r.s/T.ds)%T.n,gap=r.prog-me.prog,safe=T.v[(ix+6)%T.n]*.94,wait=clamp(1-(gap-25)/30,0,1),chase=1+clamp((-gap-12)/60,0,.18),want=Math.min(safe,this.pal*wait*chase);
  if(this.human){const m=this.human.kg+BIKE,p=this.pal*chase,w=p*(m*G*.004+.5*1.2*.32*p*p)/.97*(me.v<.5&&gap>8?0:wait);r.v=Math.max(0,r.v+(r.v>safe?Math.max((safe-r.v)*1.6,-7.5):pull(w,r.v,T.g[ix],m))*dt)}else r.v=Math.max(0,r.v+clamp((want-r.v)*1.4,-6,3.2)*dt);
  r.pedal=r.v>.6&&wait>.2?1:0;r.braking=r.v>safe+.5;const near=gap>2&&gap<SLIP[2]+2?clamp(r.d,-1.25,1.25):Math.abs(gap)<9?(me.d>0?-1.25:1.25):1.25,cap=this.hazards?this.hazards.cap(r):Infinity,vd=clamp(((this.hazards?.way(r,near)??near)-r.d)*.9,-1,1)*clamp(r.v/5,0,1);if(r.v>cap)r.v=Math.max(cap,r.v-13*dt);if(Math.abs(gap)>2.2||Math.abs(me.d-r.d)>1.2)r.vd+=(vd-r.vd)*Math.min(1,dt*3);else r.vd*=.9;
  r.d+=r.vd*dt;const adv=r.v*dt/(1-r.d*T.k[ix]);r.prog+=adv;r.s=wrap(r.s+adv,T.L);const o=T.at(r.s,r.d);r.x=o.x;r.y=o.y;r.z=o.z;r.h=Math.atan2(o.tz,o.tx)+Math.atan2(r.vd,Math.max(3,r.v));const lean=Math.atan(clamp(r.v*r.v*o.k,-12,12)/G);r.lean+=(lean-r.lean)*Math.min(1,dt*6);r.steer=clamp(o.k*14,-1,1);r.off=false}
 rival(r,dt){const T=this.track,n=T.n,ix=Math.floor(r.s/T.ds)%n,me=this.me,g=T.g[ix];const gap=r.prog-me.prog;
  let pace=this.L.pace*r.skill;if(this.phase==='race'){if(gap>14)pace*=1-Math.min(.13,(gap-14)/480);else if(gap<-22)pace*=1+Math.min(.10,(-gap-22)/600)}
  if(r.done)pace*=.6;
  const left=this.laps*T.L-r.prog;r.burst-=dt;if(r.burst<-5)r.burst=9+this.rand()*16;const go=r.burst<0&&g>-.02||left<170&&left>0;r.sprint+=((go?1:0)-r.sprint)*Math.min(1,dt*3);
  const top=(FLAT+1.0+r.sprint*2.4-g*46)*pace,safe=T.v[(ix+6)%n]*Math.min(1.02,.93+(.07*(pace-.9)/.12)),target=Math.max(3,Math.min(top,safe));
  let dv=target-r.v;
  // against a trainer the others ride on watts too, set around what the player can hold for an hour
  if(this.human){const w=this.human.ftp*this.L.effort*(pace/this.L.pace)**2.5*(1+r.sprint*.25);dv=r.v>safe?safe-r.v:1;r.v=Math.max(0,r.v+(dv<0?Math.max(dv*1.6,-7.5):pull(w,r.v,g,this.human.kg+BIKE,.25))*dt)}
  else r.v=Math.max(0,r.v+clamp(dv*1.6,-7.5,3.6*(1-r.v/22)*(r.daze>0?.4:1))*dt);r.pedal=dv>-.8?1:0;r.braking=dv<-1.2;
  // line: drift to the inside of the bend that is coming, keep some personal space, go round whoever is in the way
  let k=0;for(let j=4;j<24;j+=5)k+=T.k[(ix+j)%n]/4;let want=clamp(k*95,-1,1)*(T.half-1.5)+r.line*(1-Math.min(1,Math.abs(k)*60));
  for(const o of this.riders){if(o===r)continue;const ds=o.prog-r.prog;const dd=o.d-r.d;if(ds>-1.2&&ds<9&&Math.abs(dd)<1.15&&(r.v>o.v-.4||ds<2)){const side=dd>0?-1:1;let w=o.d+side*1.45;if(Math.abs(w)>T.half-.5)w=o.d-side*1.45;want=w;if(ds<2.6&&ds>0&&Math.abs(dd)<.75)r.v=Math.min(r.v,Math.max(2,o.v-.1));break}}
  const cap=this.hazards?this.hazards.cap(r):Infinity;if(this.hazards)want=this.hazards.way(r,want)??want;if(r.v>cap){r.v=Math.max(cap,r.v-16*dt);r.braking=true;r.pedal=0}
  want=clamp(want,-(T.half-.55),T.half-.55);let vd=clamp((want-r.d)*1.1,-1.5,1.5)*clamp(r.v/6,0,1);if(me.d>r.d?vd>0:vd<0)if(Math.abs(gap)<2.3&&Math.abs(me.d-r.d)<1.15&&!me.out)vd=0;   // no closing the door on the player
  r.vd+=(vd-r.vd)*Math.min(1,dt*4);r.d+=r.vd*dt;
  const adv=r.v*dt/(1-r.d*T.k[ix]);r.prog+=adv;r.s=wrap(r.s+adv,T.L);const o=T.at(r.s,r.d);r.x=o.x;r.y=o.y;r.z=o.z;const nh=Math.atan2(o.tz,o.tx)+Math.atan2(r.vd,Math.max(3,r.v));r.h=nh;
  const lean=Math.atan(clamp(r.v*r.v*o.k,-12,12)/G)+clamp(r.vd*.05,-.1,.1);r.lean+=(lean-r.lean)*Math.min(1,dt*6);r.steer=clamp(o.k*14,-1,1);r.off=false}
 // the people on the road move, and a rider who rides over something wobbles and loses a little speed. On real watts the bike steers round it by itself, and nothing is taken away
 road(dt){const H=this.hazards,p=this.me,live=this.phase==='race';H.step(this.now,dt,this.riders);
  for(const w of H.walkers){if(Math.abs(H.gap(w.s,p))<.9&&Math.abs(w.d-p.d)<.8){const o=this.track.at(p.s,0),m=(p.d>=w.d?1:-1)*(.8-Math.abs(w.d-p.d))*Math.min(1,dt*12);p.x-=o.tz*m;p.z+=o.tx*m;this.locate(p)}}
  if(!p.yields)p.told=false;else if(live&&!p.told&&p.v<8){p.told=true;this.emit('yield')}
  for(const r of this.riders){if(r.net||r.out||r.done)continue;const o=H.under(r,this.now);if(!o||this.human||!live)continue;const fast=clamp(r.v/16,.2,1),was=r.v,slip=o.kind===BANANA;r.v*=1-(slip?.20:.14)*fast*(r.player&&this.L.assist>.5?.7:1);r.wob={t:0,a:(slip?.24:.13)*fast,m:o.turn>3.14?1:-1};if(r.player){r.daze=Math.max(r.daze||0,.35);this.emit('trip',{kind:o.kind,power:fast*(slip?.7:.5),lost:was-r.v})}}}
 // speed across the road, to the right
 across(r){if(r.net)return r.net.v*Math.sin(r.net.e);if(!r.player)return r.vd;const o=this.track.at(r.s,0);return r.v*Math.sin(r.h-Math.atan2(o.tz,o.tx))}
 contact(dt){const R=this.riders,p=this.me;let slip=0;p.tow=null;
  for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(a.out||b.out||a.still||b.still||a.net&&b.net)continue;const ds=a.prog-b.prog,L=this.track.L,rs=ds-Math.round(ds/L)*L;if(Math.abs(rs)>14)continue;const dd=a.d-b.d,mine=a.player||b.player,pair=i*8+j;
   if(mine){const o=a.player?b:a,q=(o===a?rs:-rs),w=p.v>5&&o.v>3?shelter(q,dd):0;if(w>slip)slip=w;if(q>0&&(!p.tow||q<p.tow.gap)&&Math.abs(dd)<1.35)p.tow={r:o,gap:q,side:dd}}
   if(Math.abs(rs)>1.85||Math.abs(dd)>.75)this.touching.delete(pair);
   if(Math.abs(rs)<1.65&&Math.abs(dd)<.62){const push=(.62-Math.abs(dd))*Math.min(1,dt*14),sg=dd>=0?1:-1,front=rs>0?a:b,rear=rs>0?b:a,e=rear.v-front.v,near=(this.across(b)-this.across(a))*sg,wheel=Math.abs(rs)>.9;
    if(mine&&!this.human&&this.phase==='race'&&!this.touching.has(pair)){
     // into a wheel from behind, or side against side. Only the first moment of a touch counts, until the two have been apart again
     const hard=wheel?clamp((e-.6)/5,0,1):0,soft=clamp((near-.3)/2,0,1),kind=hard>0&&hard>=soft*.8?'wheel':'side',by=kind==='wheel'?rear:this.across(a)*-sg>=this.across(b)*sg?a:b,to=by===a?b:a,power=(kind==='wheel'?hard:soft)*(this.clock<5?.35:1);   // the pack is tight just after the start
     // with a friend, one of the two pages decides and tells the other: the page of whoever runs into the wheel, or of the rider with the lower number
     const o=a.player?b:a,judge=!o.net||this.now-o.net.at<.5&&(kind==='wheel'?by===p:p.id<o.id);
     if(power>0&&judge){this.touching.add(pair);this.knock(by,to,kind,power,true)}}
    for(const[r,m]of[[a,sg],[b,-sg]]){const mv=push*m*.5*(r.player?1:1.2);if(r.player){const o=this.track.at(r.s,0);r.x-=o.tz*mv;r.z+=o.tx*mv;this.locate(r)}else if(!r.net)r.d=clamp(r.d+mv,-this.track.half,this.track.half)}
    // nobody rides through anybody. On a trainer the speed is made by the legs, so there the riders only make room sideways
    if(wheel&&rear.v>front.v&&!this.human){const e=rear.v-front.v;rear.v-=e*.8;front.v+=e*.15}}}
  p.draft+=clamp(slip-p.draft,-dt*.9,dt*2.4)}   // what it gave lasts for a second, enough to swing out and go past
 // by ran into to. Both lose speed, the one who did it more, and both wobble; whoever has just been hit loses nothing more for a second
 knock(by,to,kind,power,mine=false){const W=kind==='wheel',was=this.me.v;for(const r of[by,to]){const o=r===by?to:by,away=r.d>=o.d?1:-1,cut=(W?(r===by?.05+.17*power:.03+.09*power):(r===by?.03+.13*power:.02+.08*power))*(r.player&&this.L.assist>.5?.7:1);
   r.wob={t:0,a:(W?.09+.20*power:.08+.15*power)*(r===by||!W?1:.8),m:W&&r===by?-away:away};if(r.net||this.t<(r.safe||0))continue;r.safe=this.t+1;
   if(W&&r===by)r.v=Math.min(r.v,to.v);if(r.v>3)r.v*=1-cut;r.daze=.3+.6*power;if(r.player){if(Math.abs(r.d+away*.8)<this.track.half)r.h+=away*(.012+.03*power)*(W?.5:1)}else{r.vd+=away*(.3+1.1*power);r.burst=Math.max(r.burst,2)}}
  if(by.player||to.player){const o=by.player?to:by;this.emit('bump',{kind,power,by:by.player,who:o,side:o.d>=this.me.d?1:-1,lost:Math.max(0,was-this.me.v),mine})}}
 // a friend's page saw a touch: shown here to the same riders, and felt when it was mine. Not twice for the same touch
 struck(from,to,kind,power){const a=this.riders[from],b=this.riders[to],p=this.me;if(!a||!b||a===b||this.phase!=='race'||this.human)return;const ds=a.prog-b.prog,L=this.track.L;if(Math.abs(ds-Math.round(ds/L)*L)>9||(a===p||b===p)&&this.t<(p.safe||0))return;this.knock(a,b,kind,clamp(power,0,1))}
 // the wobble after a touch dies away by itself
 wobble(r,dt){if(r.daze>0)r.daze-=dt;const w=r.wob;if(!w){r.sway=r.twist=0;return}w.t+=dt;if(w.t>2){r.wob=null;r.sway=r.twist=0;return}const e=w.a*w.m*Math.exp(-w.t*2.3);r.sway=e*Math.sin(w.t*11);r.twist=-e*1.2*Math.sin(w.t*15+.5)}
 progress(r,dt){const adv=r.v*dt;r.wheel+=adv/.339;const ratio=r.v<5?2.6:r.v<9?3.4:4.25;const cad=r.pedal?(r.player&&this.human&&r.rpm?r.rpm/60*2*Math.PI*dt:adv/(.339*ratio*(r.player&&this.ride.tall||1))):0;r.cad=cad/dt;r.crank+=cad;
  if(r.done||r.net)return;if(this.shared){const L=this.track.L,N=this.track.gates,k=Math.floor(r.prog/L*N-.5);if(k>=0&&k<this.laps*N&&k>=(r.nextSprint||0)){r.nextSprint=k+1;const time=this.clock-(r.prog-this.gate(k)*L)/Math.max(.5,r.v);this.emit('sprint',{k,time,place:this.cross(r,k,time)})}}const clock=this.clock+(this.after||0);const lap=Math.floor(r.prog/this.track.L);if(lap>r.laps.length&&r.prog>0){const over=(r.prog-lap*this.track.L)/Math.max(.5,r.v),at=clock-over;r.laps.push(r.part?Infinity:at-r.lapStart);r.part=false;r.lapStart=at;
   if(r.laps.length>=this.laps){r.done=at;if(r.player){this.phase='done';this.emit('finish',{time:at,rank:this.rank(r)})}}else if(r.player)this.emit('lap',{n:r.laps.length,time:r.laps.at(-1)})}}
 // seconds to the rider in front and behind; null when there is none
 gap(k){const o=this.order(),i=o.indexOf(this.me),r=o[i+k];return r&&!r.out?{r,t:Math.abs(r.prog-this.me.prog)/Math.max(4,(r.v+this.me.v)/2)}:null}
 guess(r){return r.done||(r.out?1e9:0)||this.clock+(this.after||0)+Math.max(0,this.laps*this.track.L-r.prog)/Math.max(6,r.prog/Math.max(1,this.clock+(this.after||0)))}
 order(){return[...this.riders].sort((a,b)=>a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:a.out||b.out?(a.out?1:0)-(b.out?1:0):b.prog-a.prog)}
 rank(r=this.me){return this.order().indexOf(r)+1}
 save(){return{key:this.key,laps:this.laps,level:this.level,t:this.t,clock:this.clock,phase:this.phase,riders:this.riders.map(r=>({...r})),drinks:this.drinks.map(b=>({...b}))}}
 load(o){Object.assign(this,{t:o.t,clock:o.clock,phase:o.phase});o.riders.forEach((r,i)=>Object.assign(this.riders[i],r));if(o.drinks)this.drinks=o.drinks.map(b=>({...b}))}
}
// Drives like a careful person with four keys: used by the tests
export function robot(race,skill=1){const p=race.me,T=race.track,n=T.n,i=p.i,o=T.at(p.s+3+p.v*.55,0);let k=0;for(let j=3;j<18;j+=5)k+=T.k[(i+j)%n]/3;const aim=T.at(p.s+3+p.v*.6,Math.max(-1,Math.min(1,k*80))*1.8);let e=Math.atan2(aim.z-p.z,aim.x-p.x)-p.h;e=Math.atan2(Math.sin(e),Math.cos(e));const safe=T.v[(i+Math.round(4+p.v*.25))%n]*skill;return{left:e<-.045?1:0,right:e>.045?1:0,gas:p.v<safe?1:0,brake:p.v>safe*1.08?1:0,sprint:Math.abs(k)<.006&&p.power>.35&&p.v<safe-2?1:0}}
