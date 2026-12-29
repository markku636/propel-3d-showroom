// The rider's clothes on the choosing screen: a ready outfit first, then helmet, eyes, hair and build. Every pick shows at once on the rider in the studio and is kept in this browser.
import {OUTFITS,HELMETS,EYES,LENS,SKINS,HAIRS,HAIR,BEARDS,BUILDS,FIRST,read,write,safe,fitted} from './kits.js?v=12292300';
const $=id=>document.getElementById(id);
const dots=(f,label,l)=>`<div class="fin"><span class="lab">${label}</span><div class="dots" role="group" aria-label="${label}" data-f="${f}">${l.map(([n,a,b],i)=>`<button type="button" data-v="${i}" aria-label="${n}" title="${n}"><i style="background:${b?`linear-gradient(120deg,${a} 35%,${b})`:a}"></i></button>`).join('')}</div></div>`;
const words=(f,label,l)=>`<div class="row"><span class="lab">${label}</span><div class="pick" role="group" aria-label="${label}" data-f="${f}">${l.map((n,i)=>`<button type="button" data-v="${i}">${n}</button>`).join('')}</div></div>`;
const FACE=new Set(['helmet','eyes','lens','hair','dye','beard','skin']);   // these are best seen from close by
export class Wardrobe{
 // changed(): the outfit or the open panel changed; aim(near): look at the head or at the whole rider
 constructor(store,changed,aim){Object.assign(this,{store,changed,aim,on:false});this.k=read(this.code=safe(store.get('rider',FIRST)));
  $('w-list').innerHTML=`<div class="outfits" role="group" aria-label="車衣" data-f="outfit">${OUTFITS.map((o,i)=>`<button type="button" data-v="${i}"><i style="background:${i?`linear-gradient(135deg,${o.c[0]} 34%,${o.c[1]} 34% 67%,${o.c[2]} 67%)`:'conic-gradient(#e6e3da,#26344f,#d4649a,#33bdb9,#e6e3da)'}"></i><span>${o.name}<small>${o.note}</small></span></button>`).join('')}</div>`
   +words('helmet','安全帽',HELMETS)+words('eyes','眼鏡',EYES)+dots('lens','鏡片',LENS)+dots('skin','膚色',SKINS.map((c,i)=>['膚色 '+(i+1),c]))+words('hair','髮型',HAIRS)+dots('dye','髮色',HAIR)+words('beard','鬍子',BEARDS)+words('build','身形',BUILDS);
  $('w-list').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const f=b.closest('[data-f]').dataset.f,v=+b.dataset.v;this.set(f==='outfit'?fitted(this.k,v):{...this.k,[f]:v});this.aim(FACE.has(f))};
  $('b-suit').onclick=()=>this.open();$('w-ok').onclick=()=>this.close();$('w-no').onclick=()=>{this.set(read(this.before));this.close()};
  $('w-mix').onclick=()=>{const r=n=>Math.floor(Math.random()*n),k=fitted(this.k,(this.k.outfit+1+r(OUTFITS.length-1))%OUTFITS.length);this.set({...k,lens:r(LENS.length),skin:r(SKINS.length),hair:r(HAIRS.length),dye:r(HAIR.length),beard:r(3)?0:r(BEARDS.length),build:r(BUILDS.length)});this.aim(false)};
  addEventListener('keydown',e=>{if(this.on&&e.code==='Escape'&&!$('garage').hidden)this.close()});this.mark()}
 set(k){this.k=k;this.code=write(k);this.store.set('rider',this.code);this.mark();this.changed()}
 open(){this.before=this.code;this.panel(true);this.aim(false);$('w-list').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 close(){this.panel(false);$('b-suit').focus({preventScroll:true})}
 panel(on){this.on=on;$('g-panel').hidden=on;$('suits').hidden=!on;$('garage').classList.toggle('shopping',on);$('suits').scrollTop=0;this.changed()}
 mark(){for(const g of $('w-list').querySelectorAll('[data-f]'))for(const b of g.children)b.setAttribute('aria-pressed',+b.dataset.v===this.k[g.dataset.f]);
  for(const b of $('w-list').querySelector('[data-f=eyes]').children)b.disabled=this.k.helmet===2;$('w-now').textContent=OUTFITS[this.k.outfit].name}
}
