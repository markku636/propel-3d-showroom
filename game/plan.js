// Structured workouts for riders on real watts: what each one asks for, the clock that runs through it, how well it was held, and the pictures of it. No page here, so a whole workout can also be run without a screen.
// Every step is a share of the watts the rider can hold for an hour. kind: warm, work, rest, ride (long and even), cool, test (as hard as the rider can, so without a number)
import {tr,later} from './i18n.js?v=01020400';
const step=(kind,min,from,to=from,o={})=>({kind,secs:Math.round(min*60),from,to,...o});
// n efforts with easy pedalling between them. set: many short efforts are counted and told as one block
const sets=(n,on,hard,off,easy=.5,set=0)=>Array.from({length:n},(_,i)=>[step('work',on,hard,hard,{n:i+1,of:n,row:set?tr`第 ${set} 組，${n} 趟`:tr`第 ${i+1} 趟`}),...(i<n-1||set?[step('rest',off,easy)]:[])]).flat();
export const PLANS={
 easy:{name:later('輕鬆騎'),goal:tr('恢復或打底，全程能講話'),steps:[step('warm',5,.45,.6),step('ride',20,.65,.65,{row:tr('輕鬆騎')}),step('cool',5,.55,.4)]},
 quick:{name:later('二十分鐘快練'),goal:tr('時間不多的日子'),steps:[step('warm',6,.45,.75),...sets(5,1,1.1,1),step('cool',5,.55,.4)]},
 steady:{name:later('穩定強度'),goal:tr('練長時間穩穩出力，有點喘'),steps:[step('warm',8,.45,.75),...sets(3,8,.88,4,.55),step('cool',5,.55,.4)]},
 limit:{name:later('門檻'),goal:tr('練能維持一小時的功率'),steps:[step('warm',10,.45,.8),...sets(4,5,1,3),step('cool',6,.55,.4)]},
 high:{name:later('高強度'),goal:tr('練心肺的上限，很喘'),steps:[step('warm',10,.45,.8),...sets(5,3,1.15,3),step('cool',8,.55,.4)]},
 burst:{name:later('短衝'),goal:tr('三十秒用力，三十秒放鬆'),steps:[step('warm',10,.45,.8),...sets(10,.5,1.25,.5,.5,1),step('rest',5,.5),...sets(10,.5,1.25,.5,.5,2),step('cool',5,.55,.4)]},
 test:{name:later('功率測試'),goal:tr('盡全力騎二十分鐘，算出你的功率'),steps:[step('warm',10,.45,.75),...sets(3,1,1,1,.5).map(s=>({...s,row:''})),step('rest',5,.5),step('test',20,null,null,{row:tr('全力二十分鐘')}),step('cool',5,.55,.4)]}};
for(const P of Object.values(PLANS)){P.zh=P.name;P.name=tr(P.name)}   // zh: as the records keep it
export const TEST=.95;   // the hour that belongs to twenty minutes flat out, as commonly reckoned
const lasts=p=>p.steps.reduce((s,x)=>s+x.secs,0);
export const minutes=p=>Math.round(lasts(p)/60);
const span=t=>t<60?tr`${t} 秒`:t%60?tr`${Math.floor(t/60)} 分 ${t%60} 秒`:tr`${t/60} 分鐘`;
const clock=t=>{t=Math.max(0,Math.ceil(t-1e-6));return`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`};
// the hard part in a few words, in this rider's own watts
export function gist(p,ftp){const w=p.steps.filter(s=>s.row&&s.kind!=='rest'),a=w[0],n=w.length;return a.kind==='test'?tr('20 分鐘，盡全力'):tr`${n>1?n+tr(' 趟 '):''}${span(a.secs)}，${Math.round(a.from*ftp)} W`}
export const KIND={warm:tr('暖身'),work:tr('出力'),rest:tr('放鬆'),ride:tr('穩穩騎'),cool:tr('緩和'),test:tr('盡全力')};
export const label=s=>s.of?tr`第 ${s.n} 趟，共 ${s.of} 趟`:KIND[s.kind];
// how far from the number still counts as holding it: easy pedalling need not be exact
export const slack=(w,kind)=>['work','ride'].includes(kind)?Math.max(10,w*.06):Math.max(20,w*.2);

const STOP=8,TRACE=240;   // seconds without pedalling before the clock waits; points in the line of what was ridden
export class Session{
 // ftp(): watts for an hour, asked again and again because the rider may change it on the way
 constructor(key,ftp){this.key=key;this.plan=PLANS[key];this.ftp=typeof ftp==='function'?ftp:()=>ftp;this.total=lasts(this.plan);this.t=0;this.i=0;this.pct=100;this.state='ready';this.avg=0;this.idle=0;this.events=[];let at=0;this.at=this.plan.steps.map(s=>{const a=at;at+=s.secs;return a});this.got=this.plan.steps.map(()=>({t:0,w:0,want:0,judged:0,hit:0}));this.trace=Array.from({length:TRACE},()=>[0,0]);this.done=false}
 get step(){return this.plan.steps[this.i]}
 get left(){return Math.max(0,this.at[this.i]+this.step.secs-this.t)}
 get rest(){return Math.max(0,this.total-this.t)}
 // watts asked for in step i, `into` seconds after its start; null when the step has no number
 want(i=this.i,into=this.t-this.at[i]){const s=this.plan.steps[i];return s.from===null?null:Math.round(this.ftp()*this.pct/100*(s.from+(s.to-s.from)*Math.min(1,Math.max(0,into/s.secs))))}
 // time passes and the rider pedals. The clock starts with the first turn of the pedals and waits when they stop
 pedal(dt,watts){if(this.done||!(dt>0))return;this.avg+=(watts-this.avg)*(1-Math.exp(-dt/3));
  if(this.state!=='on'){if(watts<=15)return;this.avg=watts;this.idle=0;this.events.push({type:this.state==='ready'?'begin':'again'});this.state='on'}
  this.idle=watts>8?0:this.idle+dt;if(this.idle>=STOP){this.state='wait';this.events.push({type:'wait'});return}
  while(dt>0&&!this.done){const s=this.step,g=this.got[this.i],was=this.left,d=Math.min(dt,was),w=this.want();
   g.t+=d;g.w+=watts*d;if(w!==null){g.want+=w*d;
    // the first seconds of a step are for getting there
    if(this.t-this.at[this.i]>=(this.i?Math.min(8,s.secs*.25):15)){g.judged+=d;if(Math.abs(this.avg-w)<=slack(w,s.kind))g.hit+=d}}
   const p=this.trace[Math.min(TRACE-1,Math.floor(this.t/this.total*TRACE))];p[0]+=watts*d;p[1]+=d;
   for(let n=3;n>0;n--)if(was>n&&was-d<=n)this.events.push({type:'tick',n});
   this.t+=d;dt-=d;if(was-d<1e-6)this.next(false)}}
 // on to the next step, by itself or because the rider wants to
 next(skip=true){if(this.done)return;if(skip)this.got[this.i].skip=true;this.t=this.at[this.i]+this.step.secs;if(this.i===this.plan.steps.length-1){this.done=true;this.state='done';this.events.push({type:'end'});return}this.i++;this.events.push({type:'step'})}
 harder(by){this.pct=Math.min(130,Math.max(70,this.pct+by));return this.pct}
 // what to do now: 1 push harder, -1 ease off, 0 good. By how much, on the average of the last few seconds
 get say(){const w=this.want();if(w===null)return{dir:0,by:0};const d=w-this.avg;return Math.abs(d)<=slack(w,this.step.kind)?{dir:0,by:0}:{dir:Math.sign(d),by:Math.round(Math.abs(d))}}
 // share of the judged time that the number was held, in percent; null before there is anything to judge
 get score(){const j=this.got.reduce((s,g)=>s+g.judged,0);return j<5?null:Math.round(this.got.reduce((s,g)=>s+g.hit,0)/j*100)}
 // the hard parts one by one: what was asked and what was ridden
 get rows(){const m=new Map();this.plan.steps.forEach((s,i)=>{const g=this.got[i];if(!s.row||s.kind==='rest'||g.t<1)return;const r=m.get(s.row)||{name:s.row,t:0,w:0,want:0,test:s.kind==='test'};r.t+=g.t;r.w+=g.w;r.want+=g.want;m.set(s.row,r)});return[...m.values()].map(r=>({name:r.name,secs:Math.round(r.t),watts:Math.round(r.w/r.t),want:r.test?null:Math.round(r.want/r.t)}))}
 // after a test ridden to its end: the watts for an hour that it points to
 get found(){const i=this.plan.steps.findIndex(s=>s.kind==='test'),g=this.got[i];return i>=0&&!g.skip&&g.t>=this.plan.steps[i].secs-1?Math.round(g.w/g.t*TEST):0}
}
// the best twenty minutes among earlier rides, when they point to more than the rider has filled in
export function better(rides,ftp){const w=Math.round(rides.reduce((m,r)=>Math.max(m,r.sum?.best?.[1200]||0),0)*TEST);return w>ftp*1.03?w:0}

// ---- pictures. One hue, stronger where it is harder, as in the picture of the road ahead
const shade=x=>x===null?'none':x<.6?'rgba(238,237,234,.30)':x<.8?'#6f97a8':x<1.05?'#a9cbd8':'#e6f6fc';
const W=360,TOP=1.4;
// the workout as blocks from left to right. s: a session, for its line of ridden watts and the place it has reached
export function picture(p,H=56,s=null){const all=lasts(p),X=t=>(t/all*W).toFixed(2),Y=x=>(H-1-x/TOP*(H-3)).toFixed(1);let at=0,b='';for(const q of p.steps){const x0=X(at),x1=X(at+=q.secs),a=q.from??1,z=q.to??1;b+=`<path d="M${x0} ${H-1}V${Y(a)}L${x1} ${Y(z)}V${H-1}Z" fill="${shade(q.from===null?null:(a+z)/2)}"${q.from===null?' stroke="#e6f6fc" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"':''}/>`}
 return`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${b}${s?`<rect class="gone" x="0" y="0" width="0" height="${H}"/><path class="rode" fill="none" vector-effect="non-scaling-stroke"/><path class="here" vector-effect="non-scaling-stroke"/>`:''}</svg>`}
// brings the line and the place up to date in a picture made with a session
export function trace(el,s,H=56,end=false){const f=s.ftp(),Y=w=>(H-1-Math.min(TOP,w/f)/TOP*(H-3)).toFixed(1),x=s.t/s.total*W;let d='',pen=false;s.trace.forEach(([w,t],i)=>{if(!t){pen=false;return}d+=(pen?'L':'M')+((i+.5)/TRACE*W).toFixed(1)+' '+Y(w/t);pen=true});el.querySelector('.rode').setAttribute('d',d||'M0 0');el.querySelector('.gone').setAttribute('width',end?0:x.toFixed(2));el.querySelector('.here').setAttribute('d',end?'M0 0':`M${x.toFixed(2)} 0V${H}`)}
// what is told when a step begins
export const told=s=>{const w=s.want(),q=s.step;return tr`${label(q)}，${w===null?tr('盡你所能，配速要撐得完'):q.from===q.to?w+' W':tr`${s.want(s.i,0)} 到 ${s.want(s.i,q.secs)} W`}，${span(q.secs)}`};
export const coming=s=>{const q=s.plan.steps[s.i+1];if(!q)return tr('這是最後一段');const w=s.want(s.i+1,0);return tr`接下來 ${KIND[q.kind]} ${clock(q.secs)}${w===null?'':tr`，${w} W`}`};
export{clock as short,span};
