// Who rides, on the choosing screen: first the rider, a person or the seal, then the hat; after that a ready set, the jersey, and the person's looks. Every pick shows at once on the rider in the studio and is kept in this browser.
import {tr} from './i18n.js?v=01021437';
import {GIFTS,OUTFITS,PATTERNS,SLEEVES,PAINT,HELMETS,SURFACE,VISOR,EYES,LENS,SKINS,HAIRS,HAIR,BEARDS,BUILDS,FIRST,read,write,safe,fitted,setOf,look} from './kits.js?v=01021437';
const $=id=>document.getElementById(id);
const dots=(f,label,l,name=label)=>`<div class="fin"><span class="lab">${label}</span><div class="dots" role="group" aria-label="${name}" data-f="${f}">${l.map(([n,a,b],i)=>`<button type="button" data-v="${i}" aria-label="${n}" title="${n}"><i style="background:${b?`linear-gradient(120deg,${a} 35%,${b})`:a}"></i></button>`).join('')}</div></div>`;
const words=(f,label,l)=>`<div class="row"><span class="lab">${label}</span><div class="pick" role="group" aria-label="${label}" data-f="${f}">${l.map((n,i)=>`<button type="button" data-v="${i}">${n}</button>`).join('')}</div></div>`;
// coloured parts: which one is being coloured, then the two choices that follow something else, then the paints
const PARTS={helmet:[['h0',tr('主色'),tr('跟車衣')],['h1',tr('第二色'),tr('同主色')]],jersey:[['c0',tr('主色'),tr('原本')],['c1',tr('第二色'),tr('原本')],['c2',tr('點綴色'),tr('原本')]]};
// the pictures of the helmets and the top hat stand side by side in one file
const face=n=>`<i style="background-position:${n/11*100}% 0"></i>`,NAMES=[...HELMETS,...GIFTS.map(g=>g.name)],SHOWN=[8,0,5,7,1,6,2,3,4],WHO=[tr('真人'),tr('海豹')];
const paints=t=>`<div class="slots" role="group" aria-label="${tr('要改哪個顏色')}" data-s="${t}">${PARTS[t].map(([f,n])=>`<button type="button" data-v="${f}"><i></i><span><small>${n}</small><b></b></span></button>`).join('')}</div><div class="row"><span class="lab">${tr('顏色')}</span><div class="pick" role="group" aria-label="${tr('跟著別的顏色')}" data-c="${t}"><button type="button" data-v="0"></button><button type="button" data-v="1">${tr('跟車架同色')}</button></div></div><div class="dots" role="group" aria-label="${tr('顏色')}" data-c="${t}">${PAINT.map(([n,c],i)=>`<button type="button" data-v="${i+2}" aria-label="${n}" title="${n}"><i style="background:${c}"></i></button>`).join('')}</div>`;
const TABS=[['who',tr('車手')],['helmet',tr('帽子')],['set',tr('整套')],['jersey',tr('車衣')],['person',tr('長相')]];
// one line under the heading, for each part
const SAY={who:tr('兩個騎起來一樣快，選喜歡的就好。'),helmet:tr('只是外觀，不會變快或變慢。高帽誰都能戴。'),set:tr('車衣、帽子和眼鏡一次換好。'),jersey:tr('圖案和顏色都可以自己搭。'),person:tr('膚色、髮型和身形。')};
export class Wardrobe{
 // changed(): the outfit or the open panel changed; aim(near): look at the head or at the whole rider; bike(): the code of the bike's finish; ridden(): somebody has chosen and may be shown on the bike
 constructor(store,changed,aim,bike=()=>'day',ridden=()=>{},owns=()=>false){Object.assign(this,{store,changed,aim,bike,ridden,owns,on:false,tab:'set',part:{helmet:'h0',jersey:'c0'},fresh:!store.get('rider','')});this.k=read(this.code=safe(store.get('rider',FIRST)));
  $('w-who').innerHTML=WHO.map((n,i)=>`<button type="button" data-v="${i}"><img src="./brand/rider-${i}.webp?v=3" alt="" width="320" height="440"><b>${n}</b></button>`).join('');
  $('w-tabs').innerHTML=TABS.map(([t,n],i)=>`<button type="button" data-v="${t}">${i<2?`<i>${i+1}</i>`:''}<span>${n}</span></button>`).join('');
  $('w-list').innerHTML=`<div data-t="set"><div class="outfits" role="group" aria-label="${tr('整套造型')}" data-f="outfit">${OUTFITS.map((o,i)=>`<button type="button" data-v="${i}"><i style="background:${i?`linear-gradient(135deg,${o.c[0]} 34%,${o.c[1]} 34% 67%,${o.c[2]} 67%)`:'conic-gradient(#e6e3da,#26344f,#d4649a,#33bdb9,#e6e3da)'}"></i><span>${o.name}<small>${o.note}</small></span></button>`).join('')}</div></div>`
   +`<div data-t="helmet"><div class="caps" role="group" aria-label="${tr('帽子')}">${SHOWN.map(i=>`<button type="button" data-h="${i}">${face(i)}<span>${HELMETS[i]}</span></button>`).join('')}${GIFTS.map((g,i)=>`<button type="button" data-h="${i+9}" data-g="${i}">${face(i+9)}<span>${g.name}</span><small></small></button>`).join('')}</div><details id="w-more"><summary></summary>${paints('helmet')+words('surface',tr('質感'),SURFACE)}<div id="w-eyes">${words('eyes',tr('眼鏡'),EYES)+dots('lens',tr('鏡片'),LENS)}</div></details></div>`
   +`<div data-t="jersey">${words('pattern',tr('圖案'),PATTERNS)+paints('jersey')+words('sleeve',tr('袖長'),SLEEVES)}</div>`
   +`<div data-t="person">${dots('skin',tr('膚色'),SKINS.map((c,i)=>[tr`膚色 ${i+1}`,c]))+words('hair',tr('髮型'),HAIRS)+dots('dye',tr('髮色'),HAIR)+words('beard',tr('鬍子'),BEARDS)+words('build',tr('身形'),BUILDS)}</div>`

  $('w-tabs').onclick=e=>{const t=e.target.closest('button')?.dataset.v;if(t)this.show(t)};
  $('w-who').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v!==undefined)this.cast(+v)};
  $('w-list').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const g=b.parentElement.dataset,v=b.dataset.v;
   if(b.dataset.h){const h=+b.dataset.h;this.set(h>8?{...this.k,seal:h-6}:this.k.seal?h>7?{...this.k,seal:1}:{...this.k,helmet:h,seal:2}:{...this.k,helmet:h});return}
   if(g.s){this.part[g.s]=v;this.mark();return}
   const f=g.f||this.part[g.c];this.set(f==='outfit'?fitted(this.k,+v):{...this.k,[f]:+v});if(f==='build')this.aim(false);else if(this.tab==='person')this.aim(true)};
  $('b-suit').onclick=()=>this.open('who');$('b-hat').onclick=()=>this.open('helmet');
  $('w-ok').onclick=()=>{if(this.first&&this.tab==='who'){this.show('helmet');$('w-t').focus({preventScroll:true})}else this.close(this.first||this.code!==this.before)};$('w-no').onclick=()=>{if(this.first){this.show('who');return}this.set(read(this.before));this.close()};
  $('w-mix').onclick=()=>{this.set(this.mix());if(this.tab==='set'&&!this.k.seal)this.aim(false)};
  addEventListener('keydown',e=>{if(this.on&&!this.first&&e.code==='Escape'&&!$('garage').hidden)this.close()});this.mark()}
 // chance picks what the open part shows; on the first part, everything
 mix(){const r=n=>Math.floor(Math.random()*n),k={...this.k},t=this.tab,all=t==='set',ink=()=>2+r(PAINT.length),other=(...l)=>{let c;do c=ink();while(l.includes(c));return c};
  if(all||t==='jersey'){k.pattern=(k.pattern+1+r(PATTERNS.length-1))%PATTERNS.length;k.sleeve=r(2);const m=r(3);k.c0=m<2?m:ink();k.c1=m<2?m:other(k.c0);k.c2=m<2?m:other(k.c0,k.c1)}
  if(all||t==='helmet'){{const n=HELMETS.length-(k.seal?1:0);k.helmet=(k.helmet%n+1+r(n-1))%n}k.h0=r(2)?0:ink();k.h1=k.h0&&r(3)?other(k.h0):0;k.surface=r(SURFACE.length);k.eyes=r(EYES.length);k.lens=r(LENS.length);if(k.seal)k.seal=r(5)?2:1}
  if(all||t==='person')Object.assign(k,{skin:r(SKINS.length),hair:r(HAIRS.length),dye:r(HAIR.length),beard:r(3)?0:r(BEARDS.length),build:r(BUILDS.length)});return k}
 set(k){this.k=k;this.code=write(k);this.store.set('rider',this.code);this.mark();this.changed()}
 // the first choice of all: 0 a person, 1 the seal. Each keeps its hat; the first time, whoever comes takes over a helmet, and the seal its own top hat
 cast(v){if(v===+!!this.k.seal)return;$('suits').scrollTop=0;const h=this.was,k={...this.k};this.was={seal:k.seal,helmet:k.helmet};if(v){k.seal=h?.seal||1;if(k.helmet>7)k.helmet=0;if(h)k.helmet=h.helmet}else{k.seal=0;if(h)k.helmet=h.helmet}this.set(k);this.aim(false)}
 show(t){this.tab=t;$('suits').scrollTop=0;this.mark();this.aim(t==='helmet'||t==='person')}
 // tab: where to begin. first: a player who has never been here is led through two steps, the rider and the hat
 open(tab='who',first=false){this.before=this.code;this.first=first;this.tab=tab;this.panel(true);this.mark();this.aim(tab==='helmet');$('w-t').focus({preventScroll:true})}
 close(show=false){this.fresh=this.first=false;this.store.set('rider',this.code);this.panel(false);$('b-suit').focus({preventScroll:true});if(show)this.ridden()}
 panel(on){this.on=on;$('g-panel').hidden=on;$('suits').hidden=!on;$('garage').classList.toggle('shopping',on);$('suits').scrollTop=0;this.changed()}
 mark(){const k=this.k,n=setOf(k),l=look(this.code,this.bike()),now={h0:l.h[0],h1:l.h[1],c0:l.c[0],c1:l.c[1],c2:l.c[2]},press=(b,on)=>b.setAttribute('aria-pressed',on),list=$('w-list'),seal=!!k.seal,tab=this.tab,first=!!this.first,worn=k.seal===1?8:k.seal>2?k.seal+6:k.helmet;
  for(const b of $('w-who').children)press(b,+b.dataset.v===+seal);$('w-who').hidden=tab!=='who';$('w-kind').hidden=!first||tab!=='who';$('suits').classList.toggle('ask',!$('w-kind').hidden);for(const b of list.querySelector('.caps').children){press(b,+b.dataset.h===worn);const g=GIFTS[b.dataset.g];if(g){const own=this.owns(g);b.hidden=!seal||first;b.disabled=!own;b.lastElementChild.textContent=own?'':tr`要 ${g.need} 個路線章`;b.lastElementChild.hidden=own}}list.querySelector('[data-f=surface]').parentElement.hidden=worn>7;$('w-more').firstElementChild.textContent=seal?tr('改帽子和車衣的顏色'):tr('改顏色和眼鏡');$('w-eyes').hidden=seal;
  for(const[i,b]of[...$('w-tabs').children].entries()){press(b,b.dataset.v===tab);b.hidden=i>1&&(seal||first);b.lastElementChild.textContent=first&&i<2?[tr('選車手'),tr('選帽子')][i]:TABS[i][1]}$('suits').classList.toggle('steps',first);
  $('w-t').textContent=tab==='who'?tr('選擇車手'):tab==='helmet'?tr('選帽子'):TABS.find(q=>q[0]===tab)[1];$('w-say').textContent=SAY[tab];$('w-ok').textContent=!first?tr('完成'):tab==='who'?tr('下一步，選帽子'):tr('選好了，騎騎看');$('w-no').hidden=first&&tab==='who';$('w-no').textContent=first?tr('上一步'):tr('取消');$('w-mix').hidden=tab==='who';for(const d of list.children)d.hidden=d.dataset.t!==tab;
  for(const g of list.querySelectorAll('[data-f]'))for(const b of g.children)press(b,+b.dataset.v===(g.dataset.f==='outfit'?n:k[g.dataset.f]));
  for(const t in PARTS){const f=this.part[t],zero=p=>worn>7&&t==='helmet'||seal&&t==='helmet'?tr('原本'):p[2],first=zero(PARTS[t].find(p=>p[0]===f));for(const g of list.querySelectorAll(`[data-c=${t}]`))for(const b of g.children){press(b,+b.dataset.v===k[f]);if(b.dataset.v==='0')b.textContent=first}
   PARTS[t].forEach((part,i)=>{const p=part[0],b=list.querySelector(`[data-s=${t}]`).children[i],v=k[p];press(b,p===f);b.querySelector('i').style.background=now[p];b.querySelector('b').textContent=v>1?PAINT[v-2][0]:v?tr('跟車'):zero(part);if(t==='helmet')b.querySelector('small').textContent=worn>7?[tr('帽子'),tr('緞帶')][i]:part[1]})}
  for(const b of list.querySelector('[data-f=eyes]').children)b.disabled=VISOR.includes(k.helmet);$('w-now').textContent=tr`${WHO[+seal]}，${NAMES[worn]}`}
}
