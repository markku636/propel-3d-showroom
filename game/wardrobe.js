// Who rides, on the choosing screen: first the character, a person or the seal, then the helmet, a ready set, the jersey, and the person's looks. Every pick shows at once on the rider in the studio and is kept in this browser.
import {OUTFITS,PATTERNS,SLEEVES,PAINT,HELMETS,SURFACE,VISOR,EYES,LENS,SKINS,HAIRS,HAIR,BEARDS,BUILDS,FIRST,read,write,safe,fitted,setOf,look} from './kits.js?v=12312100';
const $=id=>document.getElementById(id);
const dots=(f,label,l,name=label)=>`<div class="fin"><span class="lab">${label}</span><div class="dots" role="group" aria-label="${name}" data-f="${f}">${l.map(([n,a,b],i)=>`<button type="button" data-v="${i}" aria-label="${n}" title="${n}"><i style="background:${b?`linear-gradient(120deg,${a} 35%,${b})`:a}"></i></button>`).join('')}</div></div>`;
const words=(f,label,l)=>`<div class="row"><span class="lab">${label}</span><div class="pick" role="group" aria-label="${label}" data-f="${f}">${l.map((n,i)=>`<button type="button" data-v="${i}">${n}</button>`).join('')}</div></div>`;
// coloured parts: which one is being coloured, then the two choices that follow something else, then the paints
const PARTS={helmet:[['h0','帽身','跟車衣'],['h1','飾條','同帽身']],jersey:[['c0','主色','原本'],['c1','第二色','原本'],['c2','點綴色','原本']]};
// the pictures of the helmets, the top hat, the person and the seal stand side by side in one file
const face=n=>`<i style="background-position:${n*10}% 0"></i>`,SHOWN=[5,6,7,0,1,2,3,4];
const paints=t=>`<div class="slots" role="group" aria-label="要改哪個顏色" data-s="${t}">${PARTS[t].map(([f,n])=>`<button type="button" data-v="${f}"><i></i><span><small>${n}</small><b></b></span></button>`).join('')}</div><div class="row"><span class="lab">顏色</span><div class="pick" role="group" aria-label="跟著別的顏色" data-c="${t}"><button type="button" data-v="0"></button><button type="button" data-v="1">跟車</button></div></div><div class="dots" role="group" aria-label="顏色" data-c="${t}">${PAINT.map(([n,c],i)=>`<button type="button" data-v="${i+2}" aria-label="${n}" title="${n}"><i style="background:${c}"></i></button>`).join('')}</div>`;
const TABS=[['helmet','安全帽'],['set','整套'],['jersey','車衣'],['person','長相']];
export class Wardrobe{
 // changed(): the outfit or the open panel changed; aim(near): look at the head or at the whole rider; bike(): the code of the bike's finish
 constructor(store,changed,aim,bike=()=>'day'){Object.assign(this,{store,changed,aim,bike,on:false,tab:'set',part:{helmet:'h0',jersey:'c0'},fresh:!store.get('rider','')});this.k=read(this.code=safe(store.get('rider',FIRST)));
  $('w-who').innerHTML=[['車手',9],['海豹',10]].map(([n,p],i)=>`<button type="button" data-v="${i}">${face(p)}<b>${n}</b></button>`).join('');$('o-who').innerHTML=['車手','海豹'].map((n,i)=>`<button type="button" data-v="${i}">${n}</button>`).join('');
  $('w-tabs').innerHTML=TABS.map(([t,n])=>`<button type="button" data-v="${t}">${n}</button>`).join('');
  $('w-list').innerHTML=`<div data-t="set"><div class="outfits" role="group" aria-label="整套造型" data-f="outfit">${OUTFITS.map((o,i)=>`<button type="button" data-v="${i}"><i style="background:${i?`linear-gradient(135deg,${o.c[0]} 34%,${o.c[1]} 34% 67%,${o.c[2]} 67%)`:'conic-gradient(#e6e3da,#26344f,#d4649a,#33bdb9,#e6e3da)'}"></i><span>${o.name}<small>${o.note}</small></span></button>`).join('')}</div></div>`
   +`<div data-t="helmet"><div class="caps" role="group" aria-label="安全帽款式"><button type="button" data-h="8">${face(8)}<span>高帽</span></button>${SHOWN.map(i=>`<button type="button" data-h="${i}">${face(i)}<span>${HELMETS[i]}</span></button>`).join('')}</div>${words('surface','表面',SURFACE)+paints('helmet')}<div id="w-eyes">${words('eyes','眼鏡',EYES)+dots('lens','鏡片',LENS)}</div></div>`
   +`<div data-t="jersey">${words('pattern','圖案',PATTERNS)+paints('jersey')+words('sleeve','袖長',SLEEVES)}</div>`
   +`<div data-t="person">${dots('skin','膚色',SKINS.map((c,i)=>['膚色 '+(i+1),c]))+words('hair','髮型',HAIRS)+dots('dye','髮色',HAIR)+words('beard','鬍子',BEARDS)+words('build','身形',BUILDS)}</div>`

  $('w-tabs').onclick=e=>{const t=e.target.closest('button')?.dataset.v;if(t)this.show(t)};
  $('w-who').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v!==undefined)this.cast(+v)};
  $('o-who').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v===undefined)return;this.open();this.cast(+v)};
  $('w-list').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const g=b.parentElement.dataset,v=b.dataset.v;
   if(b.dataset.h){const h=+b.dataset.h;this.set(h>7?{...this.k,seal:1}:{...this.k,helmet:h,seal:this.k.seal?2:0});return}
   if(g.s){this.part[g.s]=v;this.mark();return}
   const f=g.f||this.part[g.c];this.set(f==='outfit'?fitted(this.k,+v):{...this.k,[f]:+v});if(f==='build')this.aim(false);else if(this.tab==='person')this.aim(true)};
  $('b-suit').onclick=()=>this.open();$('w-ok').onclick=()=>this.close();$('w-no').onclick=()=>{this.set(read(this.before));this.close()};
  $('w-mix').onclick=()=>{this.set(this.mix());if(this.tab==='set'&&!this.k.seal)this.aim(false)};
  addEventListener('keydown',e=>{if(this.on&&e.code==='Escape'&&!$('garage').hidden)this.close()});this.mark()}
 // chance picks what the open part shows; on the first part, everything
 mix(){const r=n=>Math.floor(Math.random()*n),k={...this.k},t=k.seal?'helmet':this.tab,all=t==='set',ink=()=>2+r(PAINT.length),other=(...l)=>{let c;do c=ink();while(l.includes(c));return c};
  if(all||t==='jersey'){k.pattern=(k.pattern+1+r(PATTERNS.length-1))%PATTERNS.length;k.sleeve=r(2);const m=r(3);k.c0=m<2?m:ink();k.c1=m<2?m:other(k.c0);k.c2=m<2?m:other(k.c0,k.c1)}
  if(all||t==='helmet'){k.helmet=(k.helmet+1+r(HELMETS.length-1))%HELMETS.length;k.h0=r(2)?0:ink();k.h1=k.h0&&r(3)?other(k.h0):0;k.surface=r(SURFACE.length);k.eyes=r(EYES.length);k.lens=r(LENS.length);if(k.seal)k.seal=r(5)?2:1}
  if(all||t==='person')Object.assign(k,{skin:r(SKINS.length),hair:r(HAIRS.length),dye:r(HAIR.length),beard:r(3)?0:r(BEARDS.length),build:r(BUILDS.length)});return k}
 set(k){this.k=k;this.code=write(k);this.store.set('rider',this.code);this.mark();this.changed()}
 // the first choice of all: 0 a person, 1 the seal. Each keeps its helmet
 cast(v){if(v===+!!this.k.seal)return;$('suits').scrollTop=0;const h=this.was;this.was=this.k.seal;this.set({...this.k,seal:v?h||1:0});this.aim(false)}
 show(t){this.tab=t;$('suits').scrollTop=0;this.mark();this.aim(t==='helmet'||t==='person')}
 // first: a player who has never been here starts with this choice
 open(first=false){this.before=this.code;this.tab='helmet';$('w-t').textContent=first?'選角色和安全帽':'角色和造型';$('w-no').hidden=first;$('w-ok').textContent=first?'下一步，選車':'完成';this.panel(true);this.mark();this.aim(false);$('w-t').focus({preventScroll:true})}
 close(){this.fresh=false;this.store.set('rider',this.code);this.panel(false);$('b-suit').focus({preventScroll:true})}
 panel(on){this.on=on;$('g-panel').hidden=on;$('suits').hidden=!on;$('garage').classList.toggle('shopping',on);$('suits').scrollTop=0;this.changed()}
 mark(){const k=this.k,n=setOf(k),l=look(this.code,this.bike()),now={h0:l.h[0],h1:l.h[1],c0:l.c[0],c1:l.c[1],c2:l.c[2]},press=(b,on)=>b.setAttribute('aria-pressed',on),list=$('w-list'),seal=!!k.seal,tab=seal?'helmet':this.tab,worn=k.seal===1?8:k.helmet;
  for(const id of['w-who','o-who'])for(const b of $(id).children)press(b,+b.dataset.v===+seal);$('w-tabs').hidden=seal;for(const b of list.querySelector('.caps').children){press(b,+b.dataset.h===worn);if(b.dataset.h==='8')b.hidden=!seal}list.querySelector('[data-f=surface]').parentElement.hidden=worn>7;$('w-eyes').hidden=seal;
  for(const b of $('w-tabs').children)press(b,b.dataset.v===this.tab);for(const d of list.children)d.hidden=d.dataset.t!==tab;
  for(const g of list.querySelectorAll('[data-f]'))for(const b of g.children)press(b,+b.dataset.v===(g.dataset.f==='outfit'?n:k[g.dataset.f]));
  for(const t in PARTS){const f=this.part[t],zero=p=>seal&&t==='helmet'?'原本':p[2],first=zero(PARTS[t].find(p=>p[0]===f));for(const g of list.querySelectorAll(`[data-c=${t}]`))for(const b of g.children){press(b,+b.dataset.v===k[f]);if(b.dataset.v==='0')b.textContent=first}
   PARTS[t].forEach((part,i)=>{const p=part[0],b=list.querySelector(`[data-s=${t}]`).children[i],v=k[p];press(b,p===f);b.querySelector('i').style.background=now[p];b.querySelector('b').textContent=v>1?PAINT[v-2][0]:v?'跟車':zero(part);if(t==='helmet')b.querySelector('small').textContent=worn>7?['帽子','帽帶'][i]:part[1]})}
  for(const b of list.querySelector('[data-f=eyes]').children)b.disabled=VISOR.includes(k.helmet);$('w-now').textContent=worn>7?'高帽':HELMETS[worn]}
}
