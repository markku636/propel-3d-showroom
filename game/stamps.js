// The stamp book: one round stamp, drawn for this game, for every road that was ridden to the end. Kept in this browser only.
import {tr} from './i18n.js?v=01021437';
import {TRACKS} from './track.js?v=01021437';
import {GIFTS} from './kits.js?v=01021437';
export const ROADS=['mountain','coast','city','mountainL','coastL','cityL','blueL','yangjinL','northL'];
// what each stamp shows, in lines on a 64 x 64 ground; f: filled
const W='<path d="M12 44q4-3 8 0t8 0 8 0 8 0 8 0"/><path d="M17 49q4-3 8 0t8 0 8 0 6 0"/>',ART={
 mountain:'<path d="M12 45 26 23l7 10 5-7 14 19z"/><path d="m22 29 4 3 4-3"/><circle cx="43" cy="19" r="4"/>',
 coast:W+'<path d="M31 39V17c8 5 11 12 11 19H31M28 36c0-6-3-10-8-14v14zM20 39h24l-3 4H24z"/>',
 city:'<path d="M14 46V31h9v15M23 46V20h10v26M33 46V27h8v19M41 46V34h9v12M11 46h42"/><path class="f" d="M26 24h1.8v2.4H26zM29.600 24h1.800v2.400h-1.800zM26 30h1.800v2.400H26zM29.600 36h1.800v2.400h-1.800zM36 31h1.800v2.400H36zM36 37h1.800v2.400H36zM17 35h1.800v2.400H17zM44 38h1.800v2.400H44z"/>',
 mountainL:'<path d="M10 38 27 14l10 13 5-7 13 18"/><path d="m21.500 22 5 4 5.500-5"/><path d="M19 52h18c6.500 0 6.500-7.500 0-7.500h-9c-5 0-5-6 0-6h7"/>',
 coastL:W+'<path d="M35 41h16V31l-6-4-7 2z"/><path d="M41 27l1-9h4l1 9M40 18h8l-4-5zM42 22.500h4.500"/><path d="m14 26 3 2 3-2M22 19l3 2 3-2"/>',
 cityL:W+'<path d="M10 37h44M21 40V17M43 40V17"/><path d="M10 31c6-2 9-7 11-13 3 9 7 14 11 14s8-5 11-14c2 6 5 11 11 13M27 30v7M32 32v5M37 30v7"/>',
 blueL:'<path d="M21 51V22c0-9 13-9 13 0M17 51h8"/><path d="M30 22h8l-1.500 4h-5z"/><path class="f" d="M32.500 27.500h3v2h-3z"/><path d="M28.500 31l-3 4M34 32.500V37M39.500 31l3 4"/><path d="M33 51c3-5 12-5 11-10M42 51c3-3 8-5 9-9"/><path d="M46 15v4M44 17h4M51 25v3M49.500 26.500h3"/>',
 yangjinL:'<path d="M10 42h44M13 42c4-22 34-22 38 0M20 42V31M26 42V27M32 42V25.500M38 42V27M44 42V31"/><path d="M26 19c-3-3 3-4 0-8M34 18c-3-3 3-4 0-8"/><path d="M17 49q7-3 15 0t15 0"/>',
 northL:W+'<path d="M12 41c-1-12 5-21 14-22 10 0 16 8 16 22h-7c0-8-2-13-7-13s-8 5-8 13z"/><path d="M47 41v-9M42.500 31c0-7 9.500-7 9.500 0q-5 2-9.500 0z"/>'};
// each road has its own ink, all of them muted
const INK={mountain:'#9dbb9a',coast:'#8fbccb',city:'#b9a6cf',mountainL:'#8fb58a',coastL:'#7fb0cc',cityL:'#a99bd0',blueL:'#86a6e0',yangjinL:'#d2a08a',northL:'#cdb98c'};
const clean=o=>o&&typeof o==='object'?Object.fromEntries(ROADS.filter(k=>Number.isFinite(o[k]?.n)&&o[k].n>0).map(k=>[k,{n:Math.floor(o[k].n),at:+o[k].at||0}])):{};
// roads finished before there was a book still count: a best time for them is in the browser. keys: names of what is kept there
export const older=keys=>ROADS.filter(k=>keys.some(s=>new RegExp(`^ride-(best|trial)-${k}(-b)?(-w\\w*)?$`).test(s)));
export class Book{
 constructor(store,keys=()=>[]){this.store=store;this.have=clean(store.get('stamps',null));if(!store.get('stamps',null)){for(const k of older(keys()))this.have[k]={n:1,at:0};store.set('stamps',this.have)}}
 get count(){return ROADS.filter(k=>this.have[k]).length}
 // one more ride to the end of this road; true when it is the first
 add(k,at=Date.now()){if(!ROADS.includes(k))return false;this.have=clean({...this.have,...this.store.get('stamps',{})});const o=this.have[k],first=!o;this.have[k]={n:(o?.n||0)+1,at:o?.at||at};this.store.set('stamps',this.have);return first}
 // the hats that this many stamps have brought, the newest one if the last stamp brought it, and what the next one takes
 has(g){return this.count>=g.need}
 get fresh(){return GIFTS.find(g=>g.need===this.count)}
 get next(){const g=GIFTS.find(g=>g.need>this.count);return g?tr`再 ${g.need-this.count} 個章，海豹就能戴${g.name}。`:tr('三頂新帽子都拿到了，在「換帽子」裡。')}
 get text(){return tr`路線章 ${this.count}/${ROADS.length}`}
 html(){return`<div class="s-head"><h3>${tr('路線章')}</h3><span class="n">${this.count}/${ROADS.length}</span></div><p class="lab">${this.count<ROADS.length?tr('每條路線騎完一次，就會蓋一個章。'):tr('九條路線都騎完了。')}${this.next}</p><ul class="stamps">${ROADS.map(k=>{const o=this.have[k];return`<li class="${o?'on':''}">${stamp(k,!!o)}<b>${TRACKS[k].name}</b><small>${o?tr`騎完 ${o.n} 次`:tr('還沒騎完')}</small></li>`}).join('')}</ul>`}}
// one stamp: pressed a little askew, each at its own angle, in its own ink; one that is still to be had is only a faint drawing
export const stamp=(k,on=true)=>{const t=[-7,5,-3,8,-9,4,-5,6,-4][ROADS.indexOf(k)];return`<svg class="stamp${on?'':' no'}" viewBox="0 0 64 64" aria-hidden="true" style="${on?`--ink:${INK[k]};`:''}--t:${on?t:0}deg"><circle class="ring" cx="32" cy="32" r="30"/><circle class="thin" cx="32" cy="32" r="27"/><g transform="translate(32 32) scale(1.1) translate(-32 -32)">${ART[k]}</g></svg>`};
