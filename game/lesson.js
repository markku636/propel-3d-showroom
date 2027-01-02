// The first ride explains itself: one short line at a time, gone as soon as the rider has done it. What was learned is kept, so nobody reads it twice. No drawing in Lesson, so the tests can ride with it.
// the keys, in the order in which a rider needs them: a row of them stands on the screen while the countdown runs, and the page before the ride lists all
import {tr} from './i18n.js?v=01021240';
export const KEYS=[['↑',tr('踩踏')],['← →',tr('轉彎')],[tr('空白鍵'),tr('衝刺')],['↓',tr('煞車')],['C',tr('換視角')],['P',tr('暫停')]],MORE=[['B',tr('按住回頭看')],['R',tr('重新開始')]];
export const keyRow=l=>l.map(([k,t])=>`<span>${k.split(' ').map(c=>`<kbd>${c}</kbd>`).join('')}${t}</span>`).join('');
export const STEPS=['go','turn','draft','sprint','drink','brake'];
const any=t=>()=>t,by=(o,rest)=>w=>o[w]??rest,screen=tr('車會自己往前騎，你只要轉彎和衝刺');
export const WORDS={
 go:by({keys:tr('按住 ↑ 往前踩'),pad:tr('按住右扳機往前踩')},screen),
 turn:by({keys:tr('按 ← → 轉彎'),pad:tr('用左搖桿轉彎'),tilt:tr('左右傾斜手機轉彎，拿平就會回正')},tr('按住左右箭頭轉彎，放開就會回正')),
 draft:any(tr('跟在前面的車正後方，破風會加速，體力也回得快')),
 sprint:by({keys:tr('直線時按住空白鍵衝刺，會用掉體力'),pad:tr('直線時按住 B 衝刺，會用掉體力')},tr('直線時按住「衝刺」加速，會用掉體力')),
 drink:any(tr('騎過路上的水壺，體力會補回來')),
 brake:by({keys:tr('彎很急，按 ↓ 先煞車'),pad:tr('彎很急，按左扳機先煞車')},tr('彎很急，先按「煞車」'))};
const CUE={turn:['tl','tr'],sprint:['ts'],brake:['tb']};
export class Lesson{
 // done: the steps learned before. way: 'keys', 'pad', 'touch' or 'tilt'
 constructor(done=[]){this.done=new Set(Array.isArray(done)?done.filter(k=>STEPS.includes(k)):[]);this.on=false;this.step='';this.good=0;this.rest=0}
 get over(){return STEPS.every(k=>this.done.has(k))}
 begin(way,on=true){this.way=way;this.on=on&&!this.over;this.step='';this.t=0;this.held=0;this.good=0;this.rest=0;this.tries={};this.found=0}
 get text(){return !this.on?'':this.good>0?tr('做到了'):this.step?WORDS[this.step](this.way):''}
 get cue(){return this.on&&this.step&&!this.good&&(this.way==='touch'||this.way==='tilt'&&this.step!=='turn')?CUE[this.step]||[]:[]}
 // what is worth saying now, in this order; the brake only when a bend comes too fast
 next(r){const p=r.me,T=r.track,left=k=>!this.done.has(k)&&!((this.tries[k]||0)>=(k==='brake'||k==='drink'?3:k==='turn'?2:1)),safe=T.v[(p.i+Math.round(6+p.v*.8))%T.n];
  if(left('brake')&&this.done.has('turn')&&p.v>safe*1.2&&p.v>9)return'brake';
  if(left('go'))return'go';if(r.phase!=='race')return'';if(left('turn'))return'turn';
  if(left('sprint')&&p.power>.45&&p.v>6&&this.straight(r))return'sprint';
  if(left('draft')&&this.ahead(r))return'draft';
  if(left('drink')&&!left('sprint')&&p.power<.7&&this.bottle(r)<70)return'drink';return''}
 straight(r){const T=r.track,p=r.me;for(let j=0;j<60;j+=6)if(Math.abs(T.k[(p.i+Math.round(j/T.ds))%T.n])>.012)return false;return true}
 ahead(r){return r.riders.some(o=>o!==r.me&&!o.out&&!o.done&&o.prog-r.me.prog>2&&o.prog-r.me.prog<32)}
 bottle(r){const L=r.track.L;return Math.min(999,...r.drinks.filter(b=>b.back<=r.t).map(b=>((b.s-r.me.s)%L+L)%L))}
 tick(dt,r,inp){if(!this.on||r.phase==='grid')return;if(r.phase==='done'){this.on=false;return}
  // found out without being told
  if(this.step!=='sprint'&&!this.done.has('sprint')&&r.me.sprint>.5&&(this.found+=dt)>1.5){this.done.add('sprint');this.onlearn?.()}
  if(this.good>0){this.good-=dt;if(this.good<=0){this.good=0;this.step='';this.rest=.5}return}
  if(this.rest>0){this.rest-=dt;return}
  if(!this.step){this.step=this.next(r);this.t=0;this.held=0;this.had=r.me.power;if(!this.step)return}
  const p=r.me,k=this.step;if(r.phase==='race')this.t+=dt;
  const doing={go:p.v>4,turn:Math.abs(p.steer)>.18,draft:p.draft>.4,sprint:p.sprint>.5,brake:!!inp.brake,drink:p.power-this.had>.15}[k];if(doing)this.held+=dt;if(k==='drink')this.had=Math.min(this.had,p.power);
  // reading counts for the lines that have nothing to press
  if(k==='go'&&(this.way==='touch'||this.way==='tilt')?this.t>1.6:this.held>={go:.4,turn:.6,draft:1,sprint:.9,brake:.25,drink:0}[k]&&this.held>0){this.done.add(k);if(k==='go')this.step='';else this.good=1.1;this.onlearn?.();return}
  if(this.t>{go:9,turn:this.way==='touch'||this.way==='tilt'?4:9,draft:11,sprint:8,brake:3,drink:7}[k]){this.tries[k]=(this.tries[k]||0)+1;this.step='';this.rest=1.5}}
}
