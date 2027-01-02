// The workout on the screen: the list to choose from, the panel while riding, and what it came to. The rules are in plan.js.
import {tr} from './i18n.js?v=01021216';
import {PLANS,Session,minutes,gist,better,picture,trace,label,coming,told,short,span} from './plan.js?v=01021216';
const $=id=>document.getElementById(id),put=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
export class Coach{
 // gear: {ftp}; save(): keeps it; rides(): earlier rides; on: {change(), say(text, ms), sound(type), blur()}
 constructor(store,gear,save,rides,on){Object.assign(this,{gear,save,rides,on,store});this.key=store.get('plan','quick');if(!PLANS[this.key])this.key='quick';this.now=null;
  $('b-plan').onclick=()=>this.open();$('k-close').onclick=()=>$('plans').close();$('plans').addEventListener('close',()=>on.change());
  $('k-list').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;this.key=k;store.set('plan',k);this.show()};
  $('k-ftp').onchange=()=>{const v=Math.round(+$('k-ftp').value);this.set(v||gear.ftp)};$('t-ftp').addEventListener('change',()=>this.show());$('k-use').onclick=()=>this.set(+$('k-use').dataset.w);
  $('n-less').onclick=()=>this.harder(-5);$('n-more').onclick=()=>this.harder(5);$('n-skip').onclick=()=>this.skip();$('r-ftp').onclick=()=>{this.set(+$('r-ftp').dataset.w);$('r-ftp').disabled=true;$('r-ftp').textContent=tr`已改成 ${gear.ftp} W`};
  this.show()}
 set(w){this.gear.ftp=Math.min(500,Math.max(50,w));this.save();$('t-ftp').value=this.gear.ftp;this.show()}
 open(){this.show();$('plans').showModal();$('k-list').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})}
 show(){const p=PLANS[this.key],f=this.gear.ftp,b=better(this.rides(),f);put('b-plan',tr`${p.name}，${minutes(p)} 分鐘`);$('k-ftp').value=f;$('k-use').hidden=!b;$('k-use').dataset.w=b;put('k-use',b?tr`你最近最好的 20 分鐘推算是 ${b} W，用這個`:'');
  $('k-list').innerHTML=Object.entries(PLANS).map(([k,p])=>`<button type="button" data-k="${k}" aria-pressed="${k===this.key}"><span><b>${p.name}</b><small>${p.goal}</small></span><span>${tr`<b>${minutes(p)} 分鐘</b>`}<small>${gist(p,f)}</small></span>${picture(p,44)}</button>`).join('')}
 get about(){const p=PLANS[this.key];return tr`${p.goal}。照你的 <b>${this.gear.ftp} W</b> 安排，時間到就結束，賽道會一直繞。上下坡不影響要踩的瓦數。${{on:tr('訓練台會自己調到那個瓦數。'),off:tr('要訓練台自己調阻力，可以到「訓練台」的騎乘設定打開。')}[this.on.hold()]||''}`}
 // a new ride: with a workout, or without one
 begin(on){this.now=on?new Session(this.key,()=>this.gear.ftp):null;$('plan').hidden=!on;document.documentElement.classList.toggle('planned',on);if(on){$('n-pic').innerHTML=picture(this.now.plan,56,this.now);this.drawn=0}return this.now}
 harder(by){const s=this.now;if(!s||s.done)return;const was=s.pct;s.harder(by);this.on.say(s.pct===was?by>0?tr`強度最高到 ${s.pct}%`:tr`強度最低到 ${s.pct}%`:tr`強度 ${s.pct}%`,1500);this.on.blur()}
 skip(){const s=this.now;if(!s||s.done||s.state==='ready')return;s.next();this.on.blur()}
 // time passes; true when the workout has just come to its end
 ride(dt,watts){const s=this.now;s.pedal(dt,watts);let end=false;for(const e of s.events.splice(0)){if(e.type==='tick')this.on.sound('beep');if(e.type==='begin'||e.type==='step'){this.on.sound('go');this.on.say(told(s),4200)}if(e.type==='wait')this.on.say(tr('課表先停住，開始踩就繼續'),0);if(e.type==='again')this.on.say(tr('繼續'),1500);if(e.type==='end')end=true}return end}
 hud(now){const s=this.now;if(now-this.drawn<200)return;this.drawn=now;const q=s.step,w=s.want(),d=s.say,free=w===null,easy=!['work','ride'].includes(q.kind),still=s.state==='ready'||s.state==='wait';
  put('n-name',still?(s.state==='ready'?tr('開始踩就開始計時'):tr('停住了，開始踩就繼續')):label(q));put('n-left',short(s.left));put('n-w',free?tr('全力'):String(w));$('n-unit').hidden=free;
  const dir=still||free?0:d.dir;$('plan').dataset.dir=still||free?'':dir;put('n-say',still?'':free?tr`現在平均 ${Math.round(s.avg)} W`:dir>0?tr`再加 ${d.by} W`:dir<0?(easy?tr`放輕鬆，少 ${d.by} W`:tr`輕一點，少 ${d.by} W`):tr('剛好'));
  // the mark shows the average of the last few seconds; the number asked for is in the middle
  $('n-bar').style.visibility=free?'hidden':'';if(!free){const lim=Math.max(40,w*.35);$('n-mark').style.left=`${50+50*Math.min(1,Math.max(-1,(s.avg-w)/lim))}%`;const k=({work:1,ride:1}[q.kind]?Math.max(10,w*.06):Math.max(20,w*.2))/lim*50;$('n-ok').style.left=50-k+'%';$('n-ok').style.width=2*k+'%'}
  put('n-next',coming(s));put('n-pct',s.pct+'%');trace($('n-pic'),s)}
 get time(){const s=this.now;return`${short(Math.floor(s.t))} / ${short(s.total)}`}
 get share(){const v=this.now.score;return v===null?'–':v+'%'}
 // the result: how it went as a whole, then the hard parts one by one
 result(work){const s=this.now,part=Math.round(s.t/s.total*100),found=s.found;$('r-title').textContent=s.done?tr('課表完成'):tr`騎了 ${part}%`;
  $('r-sum').innerHTML=`<div>${s.plan.name}<span class="n">${short(s.t)}</span></div><div>${tr('達標的時間')}<span class="n">${this.share}</span></div>`+(work.t>5?`<div>${tr`平均功率，最高 ${Math.round(work.top)}`}<span class="n">${Math.round(work.w/work.t)} W</span></div>`:'')+(work.ht>5?`<div>${tr`平均心率，最高 ${work.htop}`}<span class="n">${Math.round(work.h/work.ht)}</span></div>`:'');
  $('r-plan').hidden=false;$('r-pic').innerHTML=picture(s.plan,72,s);trace($('r-pic'),s,72,true);
  $('r-ftp').hidden=!found||found===this.gear.ftp;$('r-ftp').disabled=false;$('r-ftp').dataset.w=found;put('r-found',found?tr`二十分鐘平均的 95% 是 ${found} W，可以當作你能維持一小時的功率。`:s.pct!==100?tr`最後的強度是 ${s.pct}%。`:'');$('r-found').hidden=!$('r-found').textContent;if(found)$('r-ftp').textContent=tr`改用 ${found} W 安排課表`;
  $('r-list').innerHTML=s.rows.map(r=>`<li><span>${r.name}<small>${span(r.secs)}${r.want===null?'':tr`，目標 ${r.want} W`}</small></span><span class="n">${r.watts} W</span></li>`).join('')}
}
