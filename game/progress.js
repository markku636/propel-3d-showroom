// Progress: one short line for every ride, kept for years, and what they add up to week by week. Everything stays in this browser.
// The two versions are never added together: 'w' is a ride on real watts, 'p' is a ride with touch, keyboard or controller.
import {tr,rideName} from './i18n.js?v=01020400';
import {rides,clock} from './ride.js?v=01020400';
const KEY='ride-diary',KEEP=3000,DAY=864e5,esc=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`),num=v=>Number.isFinite(v)&&v>0?v:0,sum=(a,f)=>a.reduce((s,o)=>s+f(o),0);
export const SECS=[5,60,300,1200],NAMES={5:tr('5 秒'),60:tr('1 分鐘'),300:tr('5 分鐘'),1200:tr('20 分鐘')},KIND={w:tr('訓練台版'),p:tr('一般版')};
export const MIN=60;   // shorter than a minute is not kept, like the full record

// ---- the diary, newest first. Written as rows: [start, kind, seconds, metres, name, finished, best watts over 5 s, 1, 5 and 20 minutes]
const row=e=>[e.at,e.kind,Math.round(e.secs),Math.round(e.dist),e.name,e.done?1:0,...e.kind==='w'?SECS.map(n=>e.best[n]||0):[]];
const entry=a=>Array.isArray(a)&&Number.isFinite(a[0])&&(a[1]==='w'||a[1]==='p')&&num(a[2])?{at:a[0],kind:a[1],secs:num(a[2]),dist:num(a[3]),name:String(a[4]??''),done:!!a[5],best:Object.fromEntries(SECS.map((n,i)=>[n,num(a[6+i])]).filter(b=>b[1]))}:null;
let raw,memo;
function load(){let t=null;try{t=localStorage.getItem(KEY)}catch{}if(t!==raw||!memo){raw=t;try{const a=JSON.parse(t);memo=Array.isArray(a)?a.map(entry).filter(Boolean):[]}catch{memo=[]}}return memo}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a.sort((x,y)=>y.at-x.at).slice(0,KEEP).map(row)));return true}catch{return false}}
// a full record on real watts, as one line. Someone who came back to a room half way starts counting from there
export const ofRide=r=>{const from=r.rows[0]?.[1]||0;return{at:r.at,kind:'w',secs:r.secs,dist:Math.max(0,r.sum.dist-(from>30?from:0)),name:r.name,done:!!r.done,best:{...r.sum.best}}};
// all lines. Full records that have no line yet, from before there was a diary, get one
export function diary(){const a=load(),have=new Set(a.map(e=>e.at)),more=rides().filter(r=>!have.has(r.at)).map(ofRide);if(!more.length)return[...a];const all=[...more,...a].sort((x,y)=>y.at-x.at);save([...all]);return all}
// adds a line, or replaces the one that began at the same moment. false: the browser has no room
export const note=e=>!(e.secs>=MIN&&e.dist>0)||save([e,...diary().filter(o=>o.at!==e.at)]);
export const drop=at=>save(diary().filter(e=>e.at!==at));

// ---- sums
export const monday=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7).getTime()};
const back=(t,n)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-7*n).getTime()};   // by the calendar, since a week with a clock change is not 7 x 24 h
export const total=a=>({n:a.length,dist:sum(a,e=>e.dist),secs:sum(a,e=>e.secs),best:Object.fromEntries(SECS.map(n=>[n,Math.max(0,...a.map(e=>e.best[n]||0))]))});
// the last n weeks of one version, oldest first, the running week last
export const weeks=(a,kind,now=Date.now(),n=12)=>Array.from({length:n},(_,i)=>{const from=back(monday(now),n-1-i),to=back(from,-1);return{from,to,...total(a.filter(e=>e.kind===kind&&e.at>=from&&e.at<to))}});
// the last 28 days against the 28 before them: a running week would always look worse than a full one
export const spans=(a,kind,now=Date.now())=>[0,1].map(i=>total(a.filter(e=>e.kind===kind&&e.at<=now-i*28*DAY&&e.at>now-(i+1)*28*DAY)));
export const top=(a,n)=>a.reduce((m,e)=>(e.best[n]||0)>(m?.best[n]||0)?e:m,null);

// ---- words
const km=m=>(m/1000).toFixed(1),date=t=>{const d=new Date(t);return`${d.getMonth()+1}/${d.getDate()}`},full=t=>`${new Date(t).getFullYear()}/${date(t)}`;
export const span=s=>{const m=Math.round(s/60),h=Math.floor(m/60);return h?tr`${h} 小時${m%60?tr` ${m%60} 分`:''}`:tr`${m} 分`};
// what the last 28 days say, in one sentence
export function verdict(a,kind,now=Date.now()){const[x,y]=spans(a,kind,now);if(!x.n)return tr('最近 28 天還沒有騎。');if(!y.n)return tr('再往前的 28 天沒有紀錄。多騎幾週，這裡就會告訴你差多少。');const d=Math.round((x.dist-y.dist)/100)/10,out=[d?d>0?tr`多騎 ${d} 公里`:tr`少騎 ${-d} 公里`:tr('騎得一樣遠')];
 if(kind==='w'){const n=[300,60,1200,5].find(n=>x.best[n]&&y.best[n]);if(n){const w=x.best[n]-y.best[n];out.push(tr`${NAMES[n]}最佳功率${w?w>0?tr`高 ${w}\u00a0W`:tr`低 ${-w}\u00a0W`:tr('一樣')}`)}}return tr`最近 28 天比再前 28 天${out.join(tr('，'))}。`}
// for the result page, once the line is in: the week so far, and any stretch that was never ridden harder
export function after(e,now=Date.now()){const all=diary().filter(o=>o.kind===e.kind),w=total(all.filter(o=>o.at>=monday(now))),old=all.filter(o=>o.at<e.at),best=SECS.filter(n=>e.best[n]).map(n=>[n,top(old,n)?.best[n]||0]).filter(([n,b])=>b&&e.best[n]>b).reverse().slice(0,2);
 return tr`本週${KIND[e.kind]} ${w.n} 次，共 ${km(w.dist)} 公里，${span(w.secs)}。`+best.map(([n,b])=>tr`${NAMES[n]}功率新高 ${e.best[n]} W，之前是 ${b} W。`).join('')}
export function menuText(now=Date.now()){const a=diary();if(!a.length)return tr('還沒有紀錄');const k=a[0].kind,w=a.filter(e=>e.kind===k&&e.at>=monday(now));return w.length?tr`本週${KIND[k]} ${w.length} 次，${km(sum(w,e=>e.dist))} 公里`:tr`上次 ${date(a[0].at)}，${km(a[0].dist)} 公里`}

// ---- the screen
const WHAT={dist:tr('里程'),secs:tr('時間'),best:tr('最佳功率')};
const nice=v=>{const p=10**Math.floor(Math.log10(v));return[1,1.5,2,3,4,5,6,8,10].map(k=>k*p).find(k=>k>=v*.999)};
export class Panel{
 // el: where to draw; onkind: told which version is on show
 constructor(el,onkind){Object.assign(this,{el,onkind,kind:null,what:'dist',secs:null,at:null});el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
   if(d.del){if(d.sure){drop(+d.del);this.show();this.onkind?.(this.kind)}else{d.sure=1;b.textContent=tr('再按一次就刪除')}return}
   if(d.kind){this.kind=d.kind;this.at=null}else if(d.what)this.what=d.what;else if(d.secs)this.secs=+d.secs;else if(d.week)this.at=+d.week;else return;
   const same=['kind','what','secs','week'].find(k=>d[k]);this.show();el.querySelector(`[data-${same}="${d[same]}"]`)?.focus({preventScroll:true});if(d.kind)this.onkind?.(this.kind)})}
 open(){this.kind=diary()[0]?.kind||'p';this.at=null;this.show();this.onkind?.(this.kind)}
 show(now=Date.now()){const a=diary(),k=this.kind??='p',mine=a.filter(e=>e.kind===k),W=weeks(a,k,now),watts=k==='w',what=watts?this.what:this.what==='best'?'dist':this.what,pick=(key,list,on)=>`<div class="pick" role="group" aria-label="${{kind:tr('版本'),what:tr('看哪一項'),secs:tr('多長的功率')}[key]}">${list.map(([v,t])=>`<button type="button" data-${key}="${v}" aria-pressed="${String(v)===String(on)}">${t}</button>`).join('')}</div>`;
  const n=this.secs??=[300,60].find(n=>mine.some(e=>e.best[n]))||60,i=Math.max(0,W.findIndex(w=>w.from===(this.at??W.at(-1).from))),w=W[i],p=i?W[i-1]:weeks(a,k,now,13)[0],head=pick('kind',Object.entries(KIND),k);
  if(!mine.length){this.el.innerHTML=head+`<p class="lab">${watts?tr('還沒有紀錄。用真實功率騎滿一分鐘就會留下來。'):tr('還沒有紀錄。騎滿一分鐘就會留下來，沒騎完也算。')}</p>`;return}
  const last=i===W.length-1,fig=(t,v,u,o)=>`<div>${t}<span class="n">${v}${u?`<em>${u}</em>`:''}</span><small>${last?tr('上週'):tr('前一週')} ${o}</small></div>`,big=s=>span(s).replace(/ ?(\D+?) ?(?=\d|$)/g,'<em>$1</em>');
  const best=watts?fig(tr`${NAMES[n]}最佳`,w.best[n]||'–',w.best[n]?'W':'',p.best[n]?p.best[n]+' W':tr('沒有')):'';
  this.el.innerHTML=head+`<div class="week"><p class="lab">${tr`${date(w.from)} 到 ${date(w.to-DAY/2)}${last?tr('，本週到目前為止'):''}`}</p><div class="sum">${fig(tr('里程'),km(w.dist),tr('公里'),km(p.dist))}${fig(tr('時間'),big(w.secs),'',span(p.secs))}${fig(tr('次數'),w.n,tr('次'),p.n)}${best}</div></div>`
   +`<div class="turn">${pick('what',Object.entries(WHAT).filter(([v])=>watts||v!=='best'),what)}${what==='best'?pick('secs',SECS.map(s=>[s,NAMES[s]]),n):''}</div>`+this.chart(W,what,n,i)
   +`<div class="vs"><p>${verdict(a,k,now)}</p>${this.table(a,mine,k,now)}</div>`
   +(watts?'':`<div class="plays"><p class="lab">${tr('最近的騎乘')}</p>${mine.slice(0,20).map(e=>`<div><span>${date(e.at)}　${esc(rideName(e.name))}${e.done?'':tr('（沒騎完）')}<small>${tr`${km(e.dist)} 公里　${clock(e.secs)}`}</small></span><button type="button" class="text" data-del="${e.at}" aria-label="${tr`刪除 ${date(e.at)} ${esc(rideName(e.name))}`}">${tr('刪除')}</button></div>`).join('')}</div>`)}
 // twelve weeks: columns for distance and time, points on a line for watts, whose scale does not begin at zero so that a small gain can be seen
 chart(W,what,n,sel){const v=W.map(w=>what==='best'?w.best[n]:what==='dist'?w.dist/1000:w.secs/60),have=v.filter(Boolean),line=what==='best',text=(x,i)=>!x?tr('沒有騎'):line?`${x} W`:what==='dist'?tr`${km(W[i].dist)} 公里`:span(W[i].secs);let lo=0,hi=1;
  if(have.length){hi=Math.max(...have);if(line){lo=Math.min(...have);const gap=Math.max(20,hi-lo);lo=Math.max(0,Math.floor((lo-gap*.35)/10)*10);hi=Math.ceil((hi+gap*.2)/10)*10}else hi=nice(hi)}
  const Y=x=>(x-lo)/(hi-lo)*100,unit=x=>line?`${x} W`:what==='dist'?tr`${x} 公里`:span(x*60),pts=v.map((x,i)=>x?[(i+.5)/W.length*100,100-Y(x)]:null).filter(Boolean);
  return`<div class="weeks${line?' line':''}" role="group" aria-label="${tr`最近 12 週的${line?NAMES[n]:''}${WHAT[what]}，按一週看數字`}"><span class="hi">${have.length?unit(hi):''}</span>${line&&have.length?`<span class="lo">${unit(lo)}</span>`:''}<div class="plot">${line?`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map(p=>p.map(c=>c.toFixed(2)).join()).join(' ')}"/></svg>`:''}${W.map((w,i)=>`<button type="button" data-week="${w.from}" aria-pressed="${i===sel}" aria-label="${tr`${date(w.from)} 起的一週，${text(v[i],i)}`}" title="${tr`${date(w.from)} 起：${text(v[i],i)}`}">${v[i]?`<i style="${line?'bottom':'height'}:${Y(v[i]).toFixed(1)}%">${i===sel?`<b class="${i<2?'l':i>W.length-3?'r':''}">${text(v[i],i)}</b>`:''}</i>`:''}</button>`).join('')}</div><div class="days" aria-hidden="true">${W.map((w,i)=>`<span>${i===W.length-1?tr('本週'):(W.length-1-i)%3===0?date(w.from):''}</span>`).join('')}</div></div>`}
 table(a,mine,k,now){const[x,y]=spans(a,k,now),r=(t,f,o)=>`<tr><th scope="row">${t}</th><td>${f(x)}</td><td>${f(y)}</td>${k==='w'?`<td>${o||''}</td>`:''}</tr>`;
  return`<table><thead><tr><td></td><th scope="col">${tr('近 28 天')}</th><th scope="col">${tr('再前 28 天')}</th>${k==='w'?`<th scope="col">${tr('歷來最佳')}</th>`:''}</tr></thead><tbody>${r(tr('里程'),s=>tr`${km(s.dist)} 公里`)}${r(tr('時間'),s=>s.n?span(s.secs):'–')}${r(tr('次數'),s=>tr`${s.n} 次`)}${k==='w'?SECS.map(n=>{const t=top(mine,n);return t?r(NAMES[n],s=>s.best[n]?s.best[n]+' W':'–',`${t.best[n]} W<small>${full(t.at)}</small>`):''}).join(''):''}</tbody></table>`}
}
