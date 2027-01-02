import {tr,rideName} from './i18n.js?v=01021224';
import {NAME} from './name.js?v=01021224';
// A ride on real watts: the road ahead, a record of every second, what it adds up to, a file for other training sites, and the list of earlier rides. Everything stays in this browser.
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,most=a=>a.reduce((m,v)=>Math.max(m,v),0),esc=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
export const clock=t=>{t=Math.round(t);const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=String(t%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${s}`:`${m}:${s}`};

// ---- the road ahead
// slope over the ten metres around s, in percent, in the direction of riding
export const slopeAt=(T,s)=>(T.at(s+5,0).y-T.at(s-5,0).y)*10;
export const hilly=T=>{let a=1e9,b=-1e9;for(let i=0;i<T.n;i+=5){a=Math.min(a,T.y[i]);b=Math.max(b,T.y[i])}return b-a>2.5};
// the climb under the wheels, or the next one within reach: metres until it starts, metres left, average percent. null when the road stays easy
export function climb(T,s,reach=400,min=2){const step=10;let from=null,to=0,rise=0,gap=0;for(let d=0;d<reach||from!==null&&d<from+3000;d+=step){const g=slopeAt(T,s+d+step/2);if(g>=min){if(from===null){from=d;rise=0}gap=0;to=d+step;rise=T.at(s+to,0).y-T.at(s+from,0).y}else if(from!==null){gap+=step;if(gap>30){if(to-from>=40)break;from=null;gap=0;if(d>=reach)break}}}
 return from===null||to-from<40?null:{start:from,left:to-from,avg:rise/(to-from)*100}}
export const climbText=c=>!c?'':c.start<5?tr`上坡還有 ${Math.round(c.left/10)*10} 公尺，${c.avg.toFixed(1)}%`:tr`${Math.round(c.start/10)*10} 公尺後上坡，${c.avg.toFixed(1)}%`;
// one hue, stronger where the road is steeper; going down stays quiet
const shade=g=>g<1?'rgba(238,237,234,.30)':g<3?'#6f97a8':g<6?'#a9cbd8':'#e6f6fc';
const BACK=60,AHEAD=600;
export function drawAhead(c,T,s,finish=Infinity){const x=c.getContext('2d'),W=c.width,H=c.height,N=66,len=BACK+AHEAD,y=[];let lo=1e9,hi=-1e9;for(let i=0;i<=N;i++){y.push(T.at(s-BACK+len*i/N,0).y);lo=Math.min(lo,y[i]);hi=Math.max(hi,y[i])}
 // small bumps stay small: the scale never shows less than 14 m from bottom to top
 const span=Math.max(14,hi-lo),base=H-6,Y=v=>base-10-(v-lo)/span*(H-34),X=i=>W*i/N;x.clearRect(0,0,W,H);
 for(let i=0;i<N;i++){x.fillStyle=shade((y[i+1]-y[i])/(len/N)*100);x.globalAlpha=X(i+1)<=W*BACK/len?.45:1;x.beginPath();x.moveTo(X(i),base);x.lineTo(X(i),Y(y[i]));x.lineTo(X(i+1)+.7,Y(y[i+1]));x.lineTo(X(i+1)+.7,base);x.fill()}x.globalAlpha=1;
 x.lineWidth=3;x.lineJoin='round';x.strokeStyle='#eeedea';x.beginPath();y.forEach((v,i)=>x[i?'lineTo':'moveTo'](X(i),Y(v)));x.stroke();
 if(finish<AHEAD){const fx=W*(BACK+finish)/len;x.fillStyle='#eeedea';x.fillRect(fx,8,3,base-8)}
 const px=W*BACK/len,py=Y(T.at(s,0).y);x.beginPath();x.arc(px,py-1,8,0,7);x.fillStyle='#a9cbd8';x.fill();x.lineWidth=3;x.strokeStyle='#131415';x.stroke()}

// ---- the record
// one row a second: [seconds since the start by the clock on the wall, metres, height, metres per second, watts, cadence, heart rate]. 0 stands for no reading of cadence or heart
export const MIN=60;   // shorter than a minute is not kept
export class Recorder{
 constructor(){this.on=null}
 begin(meta,now=Date.now()){this.on={...meta,at:now,rows:[],secs:0,up:0};this.s=[0,0,0,0,0,0];this.y=null}
 // dt: seconds ridden since the last call; o: {dist, y, v, watts, rpm, bpm}
 add(dt,o,now=Date.now()){const r=this.on;if(!r||!(dt>0))return;const s=this.s;s[0]+=dt;s[1]+=o.watts*dt;if(o.rpm>0){s[2]+=o.rpm*dt;s[3]+=dt}if(o.bpm>0){s[4]+=o.bpm*dt;s[5]+=dt}r.secs+=dt;
  if(this.y!==null&&o.y>this.y)r.up+=o.y-this.y;this.y=o.y;
  if(s[0]<1)return;const n=Math.floor(s[0]),row=[0,Math.round(o.dist*10)/10,Math.round(o.y*10)/10,Math.round(o.v*100)/100,Math.round(s[1]/s[0]),s[3]?Math.round(s[2]/s[3]):0,s[5]?Math.round(s[4]/s[5]):0],end=Math.round((now-r.at)/1000);
  for(let i=n-1;i>=0;i--){const a=[...row];a[0]=end-i;a[1]=Math.max(0,Math.round((o.dist-i*o.v)*10)/10);r.rows.push(a)}
  const over=s[0]-n;this.s=[over,o.watts*over,o.rpm*over,o.rpm>0?over:0,o.bpm*over,o.bpm>0?over:0]}
 // the ride so far, or null when it was too short to keep
 end(done=false){const r=this.on;this.on=null;if(!r||r.secs<MIN||!r.rows.some(a=>a[4]>0))return null;const o={...r,done,secs:Math.round(r.secs),up:Math.round(r.up)};o.sum=sums(o.rows);return o}
}
// best average over n seconds in a row
export function bestOver(w,n){if(w.length<n)return 0;let s=0,b=0;for(let i=0;i<w.length;i++){s+=w[i];if(i>=n)s-=w[i-n];if(i>=n-1&&s>b)b=s}return Math.round(b/n)}
export function sums(rows){const w=rows.map(r=>r[4]),c=rows.map(r=>r[5]).filter(Boolean),h=rows.map(r=>r[6]).filter(Boolean),roll=[];let s=0;for(let i=0;i<w.length;i++){s+=w[i];if(i>=30)s-=w[i-30];if(i>=29)roll.push((s/30)**4)}
 return{dist:rows.at(-1)?.[1]||0,w:Math.round(mean(w)),wmax:most(w),np:w.length>=600?Math.round(mean(roll)**.25):0,kj:Math.round(w.reduce((s,v)=>s+v,0)/1000),best:Object.fromEntries([5,60,300,1200].filter(n=>w.length>=n).map(n=>[n,bestOver(w,n)])),rpm:Math.round(mean(c)),rpmmax:most(c),bpm:Math.round(mean(h)),bpmmax:most(h)}}
export const BESTS={5:tr('5 秒'),60:tr('1 分鐘'),300:tr('5 分鐘'),1200:tr('20 分鐘')};

// ---- a file that Strava, Garmin Connect and the like can read: Training Center XML, watts in Garmin's own extension
export function tcx(r){const at=s=>new Date(r.at+s*1000).toISOString(),q=r.sum,n=(t,v)=>v?`<${t}><Value>${v}</Value></${t}>`:'';
 return`<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:x="http://www.garmin.com/xmlschemas/ActivityExtension/v2">
<Activities><Activity Sport="Biking"><Id>${at(0)}</Id><Lap StartTime="${at(0)}"><TotalTimeSeconds>${r.secs}</TotalTimeSeconds><DistanceMeters>${q.dist}</DistanceMeters><MaximumSpeed>${most(r.rows.map(a=>a[3]))}</MaximumSpeed><Calories>${q.kj}</Calories>${n('AverageHeartRateBpm',q.bpm)}${n('MaximumHeartRateBpm',q.bpmmax)}<Intensity>Active</Intensity>${q.rpm?`<Cadence>${q.rpm}</Cadence>`:''}<TriggerMethod>Manual</TriggerMethod><Track>
${r.rows.map(([t,d,y,v,w,c,h])=>`<Trackpoint><Time>${at(t)}</Time><AltitudeMeters>${y}</AltitudeMeters><DistanceMeters>${d}</DistanceMeters>${n('HeartRateBpm',h)}${c?`<Cadence>${Math.min(254,c)}</Cadence>`:''}<Extensions><x:TPX><x:Speed>${v}</x:Speed><x:Watts>${w}</x:Watts></x:TPX></Extensions></Trackpoint>`).join('\n')}
</Track></Lap><Notes>${esc(title(r))}</Notes></Activity></Activities></TrainingCenterDatabase>
`}
export const title=r=>`${NAME} ${rideName(r.name)}${r.done?'':tr('（沒騎完）')}`;
export const day=r=>{const d=new Date(r.at),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`};
export function download(r){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([tcx(r)],{type:'application/vnd.garmin.tcx+xml'}));a.download=`ride-${day(r).replace(/[: ]/g,'-')}.tcx`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}

// ---- earlier rides, newest first. When the browser has no more room the oldest go
// they may fill about half of what a site gets, so that settings and best times still fit
const KEY='ride-rides',KEEP=30,ROOM=2.4e6;let raw,memo;
export const rides=()=>{let t=null;try{t=localStorage.getItem(KEY)}catch{}if(t!==raw||!memo){raw=t;try{const a=JSON.parse(t);memo=Array.isArray(a)?a.filter(r=>r?.sum&&Array.isArray(r.rows)):[]}catch{memo=[]}}return[...memo]};
function write(a){for(;;)try{const t=JSON.stringify(a);if(t.length>ROOM&&a.length>1)throw 0;localStorage.setItem(KEY,t);return true}catch{if(a.length<2)return false;a.pop()}}
export const keep=r=>write([r,...rides().filter(o=>o.at!==r.at)].slice(0,KEEP));
export const forget=at=>{const a=rides().filter(r=>r.at!==at);if(a.length)write(a);else localStorage.removeItem(KEY)};

// ---- pictures of a ride: watts, and heart rate below it with a scale of its own
function strip(rows,k,color,unit,low){const W=360,H=64,n=rows.length,step=Math.max(1,Math.ceil(n/180)),v=[];for(let i=0;i<n;i+=step){const a=rows.slice(i,i+step).map(r=>r[k]);v.push(k===6?(b=>b.length?mean(b):null)(a.filter(Boolean)):mean(a))}
 const have=v.filter(x=>x!==null),hi=Math.max(low?0:50,most(have))*1.04,lo=low?Math.min(...have)*.95:0,X=i=>v.length>1?i/(v.length-1)*W:0,Y=x=>H-2-(x-lo)/(hi-lo||1)*(H-6);let d='',pen=false;v.forEach((x,i)=>{if(x===null){pen=false;return}d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(x).toFixed(1);pen=true});
 return`<div class="strip" data-k="${k}" data-unit="${unit}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${low?'':`<path d="${d}L${W} ${H}L0 ${H}Z" fill="${color}" opacity=".16"/>`}<path d="M0 ${H-1}H${W}" stroke="currentColor" opacity=".25" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><i hidden></i></div>`}
export function chart(r){const q=r.sum;return`<div class="ridechart" data-at="${r.at}"><p><span>${tr('功率 ')}<small>${tr`平均 ${q.w} W，最高 ${q.wmax} W`}</small></span><output></output></p>${strip(r.rows,4,'#a9cbd8','W',false)}${q.bpm?`<p><span>${tr('心率 ')}<small>${tr`平均 ${q.bpm}，最高 ${q.bpmmax}`}</small></span><output></output></p>${strip(r.rows,6,'#e08374','bpm',true)}`:''}</div>`}
export const bests=r=>Object.entries(r.sum.best).map(([n,w])=>tr`最佳 ${BESTS[n]} <b>${w} W</b>`).join('　');
// pointing at a picture shows that second in both
export function hover(el,find){const f=e=>{const box=e.target.closest?.('.ridechart');for(const c of el.querySelectorAll('.ridechart')){const strips=[...c.querySelectorAll('.strip')],outs=c.querySelectorAll('output'),r=c===box&&e.type!=='pointerleave'?find(+c.dataset.at):null;if(!r){strips.forEach((s,i)=>{s.lastElementChild.hidden=true;outs[i].textContent=''});continue}
  const b=(strips.find(s=>s.offsetWidth)||strips[0]).getBoundingClientRect(),u=Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),row=r.rows[Math.round(u*(r.rows.length-1))];strips.forEach((s,i)=>{s.lastElementChild.hidden=false;s.lastElementChild.style.left=u*100+'%';const v=row[+s.dataset.k];outs[i].textContent=`${clock(Math.round(u*r.secs))}　${v||s.dataset.k==='4'?v:'–'} ${s.dataset.unit}`})}};el.addEventListener('pointermove',f);el.addEventListener('pointerdown',f);el.addEventListener('pointerleave',f)}
