// The paint shop on the choosing screen: the production colours of Giant Taiwan's site, and own colours from the showroom's whole chart. Every pick shows on the bike at once and is kept per bike.
import {tr} from './i18n.js?v=01020954';
import {PAINTS,GROUPS,TYPES,chip} from '../paint.js?v=01020954';
import {PRODS,BIKES} from './paint.js?v=01020954';
import {START,read,write,safe,settle,blocked,slots,nameOf,inks} from './finish.js?v=01020954';
const $=id=>document.getElementById(id),LABEL={main:tr('主色'),second:'',logo:tr('商標')};
// a small round picture of a finish: one colour, a cut, or a fade
function dot(code){const f=read(code);if(f.prod)return PRODS[f.prod][1];const[a,b]=inks(f);return f.type===1?chip(a):f.type===2?`linear-gradient(120deg,${a.c} 58%,${b.c} 58%)`:`linear-gradient(120deg,${a.c} 25%,${b.c} 85%)`}
const button=(code,name)=>`<button type="button" data-code="${code}" aria-label="${name}" title="${name}"><i style="background:${dot(code)}"></i></button>`;
export class Shop{
 // pick.prod holds the finish of the bike in use; changed(live) repaints it, live while the shop is open
 constructor(pick,store,changed){Object.assign(this,{pick,store,changed,on:false,slot:'main'});
  $('o-prod').onclick=e=>{const c=e.target.closest('button')?.dataset.code;if(c&&c!==pick.prod)this.take(c)};
  $('b-shop').onclick=()=>this.open();$('s-ok').onclick=()=>this.close();$('s-no').onclick=()=>{const c=this.before,own=this.beforeOwn;store.set('own-'+pick.bike,own);if(c!==pick.prod)this.take(c,true,false);this.close()};
  $('s-type').innerHTML=[1,2,3].map(t=>`<button type="button" data-v="${t}">${TYPES[t][0]}</button>`).join('');$('s-matte').innerHTML=[tr('亮光'),tr('消光')].map((t,i)=>`<button type="button" data-v="${i}">${t}</button>`).join('');
  $('s-type').onclick=e=>{const v=+e.target.closest('button')?.dataset.v;if(v){this.f.type=v;if(!slots(this.f).includes(this.slot))this.slot='main';this.apply()}};
  $('s-matte').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v){this.f.matte=v==='1';this.apply()}};
  $('s-slots').innerHTML=Object.keys(LABEL).map(k=>`<button type="button" data-v="${k}"><i></i><span><small></small><b></b></span></button>`).join('');$('s-slots').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v){this.slot=v;this.mark()}};
  // the prices in the showroom's chart belong to the real thing and stay out of the game
  $('s-chart').innerHTML=GROUPS.map(([zh,,of])=>[tr(zh),,of]).map(([n,,of])=>`<p class="lab">${n}</p><div class="dots" role="group" aria-label="${n}">${Object.values(PAINTS).filter(of).map(p=>`<button type="button" data-v="${p.id}" aria-label="${tr(p.name)} ${p.id}"><i style="background:${chip(p)}"></i></button>`).join('')}</div>`).join('');
  $('s-chart').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){this.f[this.slot]=b.dataset.v;this.apply()}};
  addEventListener('keydown',e=>{if(this.on&&e.code==='Escape'&&!$('garage').hidden)this.close()})}
 // own colours made earlier for this bike, if there are any
 get own(){const c=this.store.get('own-'+this.pick.bike,''),f=read(c);return f&&!f.prod&&f.bike===this.pick.bike?c:''}
 take(code,live=false,mine=live){const{pick,store}=this;pick.prod=safe(code,pick.bike);store.set('prod-'+pick.bike,pick.prod);store.set('pick',pick);if(mine)store.set('own-'+pick.bike,pick.prod);this.show();this.changed(live)}
 // the row of production colours, then the own colours if there are any, and the name of the one in use. A design from an earlier version of the game counts as own colours.
 show(){const{pick}=this,b=pick.bike,f=read(pick.prod),own=[...new Set([this.own,f.prod?'':pick.prod])].filter(Boolean);$('o-prod').innerHTML=BIKES[b].prods.map(k=>button(k,PRODS[k][0]+tr('，')+PRODS[k][2])).join('')+own.map(c=>button(c,tr('自己的配色，')+nameOf(c))).join('');
  const row=$('o-prod');for(const e of row.children){const on=e.dataset.code===pick.prod;e.setAttribute('aria-pressed',on);if(on&&row.scrollWidth>row.clientWidth)row.scrollLeft+=e.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-44)/2}$('g-paint').innerHTML=`${nameOf(pick.prod)}<small>${f.prod?PRODS[f.prod][2]:tr('自己配色，')+TYPES[f.type][0]+(f.matte?tr('，消光'):'')}</small>`}
 open(){const{pick}=this,f=read(this.before=pick.prod);this.beforeOwn=this.own;this.f=f.prod?read(this.own||START[pick.bike]):f;this.f={second:'BU-003',...Object.fromEntries(Object.entries(this.f).filter(([,v])=>v!==undefined))};this.slot='main';this.on=true;this.panels();if(f.prod)this.apply();else this.mark();$('s-type').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 close(){this.on=false;this.panels();this.show();$('b-shop').focus({preventScroll:true})}
 panels(){$('g-panel').hidden=this.on;$('shop').hidden=!this.on;$('garage').classList.toggle('shopping',this.on);$('shop').scrollTop=0}
 apply(){const said=settle(this.f);$('s-note').textContent=said;this.mark();this.take(write({...this.f,prod:null}),true)}
 mark(){const f=this.f,use=slots(f);LABEL.second=f.type===2?tr('前後截色'):tr('漸層色');for(const b of $('s-type').children)b.setAttribute('aria-pressed',+b.dataset.v===f.type);for(const b of $('s-matte').children)b.setAttribute('aria-pressed',b.dataset.v===(f.matte?'1':'0'));
  for(const b of $('s-slots').children){const k=b.dataset.v,p=PAINTS[f[k]];b.hidden=!use.includes(k);b.setAttribute('aria-pressed',k===this.slot);b.querySelector('i').style.background=chip(p);b.querySelector('small').textContent=LABEL[k];b.querySelector('b').textContent=tr(p.name)}
  for(const b of $('s-chart').querySelectorAll('button')){const id=b.dataset.v,no=blocked(f,this.slot,id);b.disabled=!!no;b.title=tr(PAINTS[id].name)+' '+id+(no?tr('，')+no:'');b.setAttribute('aria-pressed',id===f[this.slot])}}
}
