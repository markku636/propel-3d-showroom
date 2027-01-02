// Parts to change on the own bike: names, sizes and weights are from Giant's, CADEX's and Shimano's public pages (docs/game.md lists them). Nobody publishes what one part does to the speed, so every effect here is a setting of this game, small on purpose.
// Each part is described on its own; what counts is the difference from the part that the bike comes with. A bike with its own parts rides exactly as it did before there was a choice.
import {tr} from './i18n.js?v=01021229';
import {BIKES} from './paint.js?v=01021229';
import {pull,BIKE,FLAT} from './physics.js?v=01021229';
// by: who makes it. g: grams. air: how much more the air holds rider and bike back, in percent. roll: rolling resistance of the tyres, in percent. grip, rest (stamina coming back), top, push, climb: in percent, more is better. rim: depth in mm. tall: how far a turn of the pedals goes
export const PARTS={
 wheels:{name:tr('輪組'),list:{
  max40:{mark:'max',by:'CADEX',name:'Max 40',spec:tr('框高 40 mm，1249 克'),say:tr('爬坡和加速都好'),g:1249,air:0,push:1.8,climb:9,rim:40},
  max50:{mark:'max',by:'CADEX',name:'Max 50',spec:tr('框高 50 mm，1290 克'),say:tr('同框高裡最輕'),g:1290,air:-1.6,push:1.1,climb:5.5,rim:50},
  ultra50:{mark:'ultra',by:'CADEX',name:'Ultra 50',spec:tr('框高 50 mm，1349 克'),say:tr('平路爬坡都不錯'),g:1349,air:-1.8,rim:50},
  cadex65:{mark:'cadex65',by:'CADEX',name:'65 Disc',spec:tr('框高 65 mm，1501 克'),say:tr('平路很快'),g:1501,air:-3.5,grip:-1.4,push:-.9,climb:-4.5,rim:65},
  c36:{by:'Shimano DURA-ACE',name:'C36',spec:tr('框高 36 mm，1172 克'),say:tr('最輕，爬坡最好'),g:1172,air:.6,push:2.4,climb:11,rim:36},
  c50:{by:'Shimano DURA-ACE',name:'C50',spec:tr('框高 50 mm，1302 克'),say:tr('什麼路都好騎'),g:1302,air:-1.7,push:.9,climb:4.5,rim:50},
  c60:{by:'Shimano DURA-ACE',name:'C60',spec:tr('框高 60 mm，1391 克'),say:tr('平路快又不重'),g:1391,air:-2.9,grip:-1,push:-.4,climb:-1.5,rim:60},
  slr65:{mark:'slr1',by:'Giant',name:'SLR 1 65',spec:tr('框高 65 mm，1639 克'),say:tr('平路最快，最重'),g:1639,air:-3.8,grip:-1.5,push:-1.5,climb:-8,rim:65}}},
 tyres:{name:tr('輪胎'),list:{
  cotton:{name:'CADEX Aero Cotton',spec:tr('棉質胎體，320 TPI'),say:tr('滾得最快，抓地少一點'),roll:-10,grip:-4},
  race:{name:'CADEX Race GC',spec:tr('30 mm，240 TPI'),say:tr('過彎穩，滾得也不慢'),roll:2,grip:1.5},
  gavia:{name:'Giant Gavia Course 0',spec:tr('28 mm，約 330 克'),say:tr('過彎抓得最牢，滾得慢一點'),roll:7,grip:5}}},
 bars:{name:tr('把手'),list:{
  light:{name:tr('CADEX Race 一體式'),spec:tr('256 克'),say:tr('最輕，風阻多一點'),g:256,air:.9,push:.5,climb:4},
  aero:{name:tr('CADEX Aero 一體式'),spec:tr('325 克'),say:tr('輕和破風各一半'),g:325,air:-.2,push:.2,climb:2},
  contact:{name:tr('Contact SLR 1 Aero 一體式'),spec:tr('350 克'),say:tr('風阻最小，重一點'),g:350,air:-.9}}},
 saddle:{name:tr('坐墊'),list:{
  amp:{name:'CADEX AMP 3D',spec:tr('147 克'),say:tr('最輕，體力回得慢一點'),g:147,rest:-4},
  fleet:{name:'Giant Fleet SLR',spec:tr('180 克'),say:tr('重量和舒服各一半'),g:180,rest:0},
  approach:{name:'Giant Approach SL',spec:tr('240 克'),say:tr('坐得最舒服，體力回得快'),g:240,rest:7}}},
 // max: the largest sprocket it can reach, from the makers' pages
 shift:{name:tr('變速器'),list:{
  da:{by:'Shimano',name:'DURA-ACE',spec:tr`最大飛輪 ${34}T`,say:tr('換檔最快，加速最好'),max:34,push:.8,climb:1},
  ultegra:{by:'Shimano',name:'ULTEGRA',spec:tr`最大飛輪 ${34}T`,say:tr('加速和平路都不錯'),max:34,top:.1,push:.5,climb:.6},
  r105:{by:'Shimano',name:'105 Di2',spec:tr`最大飛輪 ${36}T`,say:tr('爬坡最省力'),max:36,push:.1,climb:1.6},
  red:{by:'SRAM',name:'RED AXS',spec:tr`最大飛輪 ${36}T`,say:tr('平路最快'),max:36,top:.3,push:.6,climb:.3},
  force:{by:'SRAM',name:'Force AXS',spec:tr`最大飛輪 ${36}T`,say:tr('什麼路都平均'),max:36,top:.2,push:.3,climb:.9},
  rival:{by:'SRAM',name:'Rival AXS',spec:tr`最大飛輪 ${36}T`,say:tr('爬坡輕鬆，體力回得快一點'),max:36,climb:1.2,rest:1}}},
 gears:{name:tr('齒比'),list:{
  tall:{name:tr('50/37T，飛輪 10-33T'),spec:tr('最重的一檔 5.0'),say:tr('極速最高，起步和爬坡吃力一點'),top:.9,push:-2.5,climb:-9,tall:1.06,big:33},
  mid:{name:tr('52/36T，飛輪 11-34T'),spec:tr('最重的一檔 4.7'),say:tr('極速和爬坡各一半'),top:.3,push:-.5,climb:-3,tall:1.02,big:34},
  low:{name:tr('46/33T，飛輪 10-36T'),spec:tr('最重的一檔 4.6'),say:tr('爬坡和加速輕鬆，極速低一點'),top:0,push:0,climb:0,tall:1,big:36}}}};
export const KINDS=Object.keys(PARTS);
// what each bike comes with, as this game counts it. The words are what the garage already says about the bike
const STOCK={sl:{wheels:{mark:'ultra',by:'CADEX',g:1349,air:-1.8,rim:50,spec:tr('CADEX 輪組')},tyres:{},bars:{g:325,air:-.2,push:.2,climb:2},saddle:{g:180},shift:{top:.2,push:.3,climb:.9},gears:{spec:'46/33T',big:36}},
 tcr:{wheels:{mark:'max',by:'CADEX',g:1249,air:0,push:1.8,climb:9,rim:40,spec:'CADEX Max 40'},tyres:{roll:2,grip:1.5},bars:{g:256,air:.9,push:.5,climb:4},saddle:{g:180},shift:{top:.2,push:.3,climb:.9},gears:{spec:'46/33T',big:36}},
 pro:{wheels:{mark:'slr0',g:1440,air:-1.2,rim:50,spec:'Giant SLR 0 50'},tyres:{roll:4,grip:2.5},bars:{g:350,air:-.4,climb:1},saddle:{g:210,rest:3},shift:{top:.2,push:.3,climb:.9},gears:{spec:'48/35T',big:36,top:.1,push:-.2,climb:-1,tall:1.01}}};
// what stands on the rims that a bike comes with: a name from rimmark.js, or nothing
export const stockMark=bike=>STOCK[bike].wheels.mark||'';
export const stockOf=(bike,kind)=>STOCK[bike][kind].spec||tr('車子原本的');
// keeps only what exists; an empty text is the part that came with the bike
export const clean=o=>Object.fromEntries(KINDS.map(k=>[k,typeof o?.[k]==='string'&&Object.hasOwn(PARTS[k].list,o[k])?o[k]:'']));
export const changed=o=>KINDS.filter(k=>o?.[k]).length;
// a derailleur that does not reach the largest sprocket: the part that was not just chosen gives way. Says so in the second value
export function pair(bike,o,kind){const d=PARTS.shift.list[o.shift],g=PARTS.gears.list[o.gears]||STOCK[bike].gears;if(!d||d.max>=g.big)return[o,''];
 return kind==='gears'?[{...o,shift:''},tr`${d.name} 最大到 ${d.max}T，所以變速器換回原廠`]:[{...o,gears:'mid'},tr`${d.name} 最大到 ${d.max}T，所以齒比一起換成 52/36T，飛輪 11-34T`]}
const WHAT=['g','air','roll','grip','rest','top','push','climb'];
// the difference from the bike as it comes, for one kind of part or for all of them
export function differ(bike,o,kinds=KINDS){const d=Object.fromEntries(WHAT.map(k=>[k,0]));for(const k of kinds){const p=PARTS[k].list[o[k]],s=STOCK[bike][k];if(p)for(const w of WHAT)d[w]+=(p[w]||0)-(s[w]||0)}return d}
// what the race is told. top, push, grip and rest multiply the figures of the bike, climb multiplies the slope when it goes up: these are for riding with keys, touch or a controller.
// kg, cda, crr and hold are for real watts: weight as it is, air, tyres, and how fast the bike takes the bends by itself
export function effect(bike,o){const d=differ(bike,o),kg=d.g/1000,list=k=>PARTS[k].list[o[k]]||STOCK[bike][k];return{top:1-d.air*.0024-d.roll*.0006+d.top/100,push:1-kg*.02-d.roll*.0008+d.push/100,grip:1+d.grip/100,rest:1+d.rest/100,climb:1+kg*.05-d.climb/100+d.roll*.0008,kg,cda:1+d.air/100,crr:1+d.roll/100,hold:Math.sqrt(1+d.grip/100),tall:list('gears').tall||1,rim:o.wheels?list('wheels').rim:0,mark:list('wheels').mark||''}}
// speeds with keys in km/h: on the flat, and up 5 percent. The same sums as in Race.player
export const played=(ride,e,slope)=>FLAT*ride.top*e.top*(1-9.81*slope*1.35*e.climb/(4.3*ride.push*e.push))*3.6;
const PLAIN={top:1,push:1,climb:1};
export const mount=(ride,e)=>({...ride,...Object.fromEntries(['top','push','grip','rest'].map(k=>[k,ride[k]*e[k]])),climb:e.climb,kg:e.kg,cda:e.cda,crr:e.crr,hold:e.hold,tall:e.tall});
// steady speed in km/h on this slope (0.05 is 5 percent) with real watts
export function steady(watts,kg,slope,e={kg:0,cda:1,crr:1}){let a=1,b=30;for(let i=0;i<40;i++){const v=(a+b)/2;if(pull(watts,v,slope,kg+BIKE+e.kg,0,e.cda,e.crr)>0)a=v;else b=v}return a*3.6}
// in words, for riding with keys, against the bike as it comes: only what changes, the best first
export function tell(ride,e,none=PLAIN){const pc=(a,b)=>Math.round((a/b-1)*1000)/10,l=[[tr('平路'),pc(played(ride,e,0),played(ride,none,0))],[tr('爬坡'),pc(played(ride,e,.05),played(ride,none,.05))],[tr('加速'),pc(e.push,1)],[tr('過彎'),pc(e.grip,1)],[tr('體力恢復'),pc(e.rest,1)]].filter(([,v])=>Math.abs(v)>=.1);return l.sort((a,b)=>b[1]-a[1]).map(([n,v])=>`${n} ${v>0?'+':'−'}${Math.abs(v).toFixed(1)}%`)}

// ---- the panel in the garage
const $=id=>document.getElementById(id);
export class Fitting{
 // on.changed(): the choice is another one; on.rider(): {kg, watts} for the example with a trainer
 constructor(pick,store,on){Object.assign(this,{pick,store,on,shown:false});
  // a wheel seen from the side, its rim drawn a little deeper than it is, to tell them apart
  const ring=d=>`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" class="t"/><circle cx="32" cy="32" r="${(29-d*.07).toFixed(1)}" stroke-width="${(d*.14).toFixed(1)}"/>${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,r=29-d*.14;return`<path d="M32 32L${(32+Math.cos(a)*r).toFixed(1)} ${(32+Math.sin(a)*r).toFixed(1)}"/>`}).join('')}</svg>`;
  this.ring=ring;$('f-tabs').innerHTML=KINDS.map(k=>`<button type="button" data-k="${k}">${PARTS[k].name}</button>`).join('');$('f-tabs').onclick=e=>{const b=e.target.closest('button');if(b)this.turn(b.dataset.k)};
  const card=(k,v,p)=>`<button type="button" data-v="${v}">${k==='wheels'?`<span class="ring">${ring(p?p.rim:0)}</span>`:''}<b>${p?p.name:tr('原廠')}</b><small>${!p?'':k==='wheels'?tr`${p.rim} mm，${p.g} 克`:p.spec}</small><small>${p?p.say:''}</small></button>`;
  $('f-list').innerHTML=KINDS.map(k=>{const l=Object.entries(PARTS[k].list);let by='';return`<div role="group" aria-label="${PARTS[k].name}" data-k="${k}"${k==='wheels'?' class="rims"':k==='shift'?' class="rims plain"':''}>${card(k,'',null)}${l.map(([v,p])=>(p.by&&p.by!==by?`<h3>${by=p.by}</h3>`:'')+card(k,v,p)).join('')}</div>`}).join('');
  $('f-list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.closest('[data-k]').dataset.k;if(this.now[k]===b.dataset.v)return;const[o,note]=pair(this.pick.bike,{...this.now,[k]:b.dataset.v},k);this.set(o);$('f-note').textContent=note};
  $('b-parts').onclick=()=>this.open();$('f-ok').onclick=()=>this.close();$('f-old').onclick=()=>{$('f-note').textContent='';this.set(clean())};addEventListener('keydown',e=>{if(this.shown&&e.code==='Escape'&&!$('garage').hidden)this.close()})}
 get now(){return clean(this.store.get('parts-'+this.pick.bike,null))}
 set(o){this.store.set('parts-'+this.pick.bike,o);this.mark();this.on.changed()}
 turn(k){this.kind=k;for(const b of $('f-tabs').children)b.setAttribute('aria-pressed',b.dataset.k===k);for(const g of $('f-list').children)g.hidden=g.dataset.k!==k;$('fits').scrollTop=$('f-list').scrollTop=0;$('f-note').textContent='';this.on.side?.(k);$('f-list').querySelector(`[data-k=${k}] [aria-pressed=true]`)?.scrollIntoView({block:'nearest'})}
 get effect(){return effect(this.pick.bike,this.now)}
 open(){this.panel(true);this.mark();this.turn('wheels');$('f-t').focus({preventScroll:true})}
 close(){this.panel(false);this.on.side?.('');$('b-parts').focus({preventScroll:true})}
 panel(on){this.shown=on;$('g-panel').hidden=on;$('fits').hidden=!on;$('garage').classList.toggle('shopping',on);$('f-list').scrollTop=0;$('fits').scrollTop=0;this.on.moved?.()}
 mark(){const o=this.now,bike=this.pick.bike,n=changed(o),e=this.effect,{kg,watts}=this.on.rider(),l=tell(BIKES[bike].ride,e),s=[steady(watts,kg,0),steady(watts,kg,0,e),steady(watts,kg,.05),steady(watts,kg,.05,e)].map(v=>v.toFixed(1));
  for(const g of $('f-list').children){const k=g.dataset.k,first=g.firstElementChild;first.querySelector('small').textContent=stockOf(bike,k);if(k==='wheels'){const s=STOCK[bike].wheels;first.querySelector('.ring').innerHTML=this.ring(s.rim);first.querySelector('small').textContent=tr`${s.spec}，框高 ${s.rim} mm`}for(const b of g.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===o[k])}
  for(const b of $('f-tabs').children)b.classList.toggle('new',!!o[b.dataset.k])
  $('f-play').textContent=n?l.join(tr('，'))||tr('和原廠一樣'):tr('全部是原廠零件');$('f-watt').textContent=tr`${watts} W 平路 ${s[1]} km/h，5% 上坡 ${s[3]} km/h`+(n?tr`（原廠 ${s[0]} 和 ${s[2]}）`:'');$('f-old').disabled=!n}
}
