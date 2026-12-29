// What a bike is painted like, as one short text. A factory colour is its own name (day, miami, silver, prism, black); an own design reads bike-type+surface-colours, for example
//   pro-3g-BK003-BU003-GY001   Propel Advanced Pro, TYPE 3, gloss, main colour, second colour, word mark
//   tcr-1m-SD002-GY001         TCR, TYPE 1 (one colour, so no second one), matt
// The colours are those of the showroom's chart. The same text is kept in the browser and can be sent to other riders. No page elements and no 3D here.
import {PAINTS} from '../paint.js?v=0dbe80c4';
import {PRODS,BIKES} from './paint.js?v=12291900';
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),short=id=>id.replace('-','');
export const isPlate=id=>PAINTS[id].kind===4;
// ready-made designs of this game, not the maker's: name and code
export const DESIGNS={
 pro:[['深海夜航','pro-3g-BK003-BU003-GY001'],['熔岩','pro-3g-BK002-OG002-WT001'],['薄荷雪','pro-2g-WT001-GN001-BK001'],['寶石紅','pro-1g-RD002-WT001'],['沙丘','pro-1m-SD003-BK001'],['水銀','pro-1g-EP001-BU003']],
 sl:[['海平線','sl-3g-WT001-BU001-BU002'],['晚霞','sl-1g-CL002-WT001'],['檸檬海','sl-2g-BU002-YL002-WT001'],['消光黑橘','sl-1m-BK001-OG001'],['櫻吹雪','sl-3g-WT003-RD004-BU002'],['電光藍','sl-1g-EP008-WT001']],
 tcr:[['紅白接力','tcr-2g-WT001-RD002-BK001'],['林道','tcr-1m-SD002-GY001'],['古銅','tcr-1g-EP004-WT001'],['北極光','tcr-3g-BK003-GN003-WT001'],['湖畔','tcr-1g-CL004-WT001'],['紫霧','tcr-3g-GY002-EP009-BK001']]};
// text to finish, or null when anything about it is not right: unknown bike or colour, or a mix that the chart does not allow
export function read(code){if(typeof code!=='string'||code.length>32)return null;if(has(PRODS,code))return{code,bike:Object.keys(BIKES).find(b=>BIKES[b].prods.includes(code)),prod:code,type:0,matte:false};
 const m=/^([a-z]+)-([123])([gm])-([A-Z]{2}\d{3})(?:-([A-Z]{2}\d{3}))?-([A-Z]{2}\d{3})$/.exec(code);if(!m||!has(BIKES,m[1])||(m[2]==='1')!==(m[5]===undefined))return null;
 const id=s=>s&&s.slice(0,2)+'-'+s.slice(2),f={code,bike:m[1],prod:null,type:+m[2],matte:m[3]==='m',main:id(m[4]),second:id(m[5]),logo:id(m[6])};return slots(f).every(k=>has(PAINTS,f[k])&&!blocked(f,k,f[k]))?f:null}
export const write=f=>f.prod||[f.bike,f.type+(f.matte?'m':'g'),...slots(f).map(k=>short(f[k]))].join('-');
// always gives a finish that can be shown. bike = the bike it has to be for, if that is known
export const safe=(code,bike)=>{const f=read(code),b=has(BIKES,bike)?bike:null;return f&&(!b||f.bike===b)?code:BIKES[b||'sl'].prods[0]};
// which colours a type has, and the two rules of the chart
export const slots=f=>f.type===1?['main','logo']:['main','second','logo'];
export function blocked(f,slot,id){if(f.type===2&&isPlate(id))return'電鍍系列不能用在 TYPE 2';if(slot==='logo'&&(id===f.main||f.type>1&&id===f.second))return'商標不能和車身同色';return''}
// brings a choice back inside those rules and says what was changed
export function settle(f){const said=[],ch=[];if(f.type===2)for(const[k,d,n]of[['main','WT-001','主色'],['second','BU-003','截色'],['logo','BU-002','商標']])if(isPlate(f[k])){f[k]=d;ch.push(n+'「'+PAINTS[d].name+'」')}if(ch.length)said.push('電鍍系列不能用在 TYPE 2，已改成'+ch.join('、'));
 if(blocked(f,'logo',f.logo)){f.logo=['BK-001','WT-001','BU-003'].find(c=>!blocked(f,'logo',c));said.push('商標不能和車身同色，已改成'+PAINTS[f.logo].name)}return said.length?said.join('。')+'。':''}
// the paints of an own design: main, second, word mark
export const inks=f=>[f.main,f.type>1?f.second:f.main,f.logo].map(k=>PAINTS[k]);
export function nameOf(code){const f=read(code);if(!f)return'';if(f.prod)return PRODS[f.prod][0];const d=DESIGNS[f.bike].find(d=>d[1]===code);return d?d[0]:PAINTS[f.main].name+(f.type>1?'／'+PAINTS[f.second].name:'')}
// plain colours for the simpler bikes in the bunch and for the rider's clothes
const PLAIN={day:['#e4e3e0','#26344f',['#e6e3da','#26344f']],miami:['#eceaec','#d4649a',['#c9607f','#5f9dbf']],silver:['#33bdb9','#c3c7ca',['#3f8f8b','#d9d9d2']],prism:['#e6e9e6','#5a49b8',['#e9e8e4','#4b4289']],black:['#2b2421','#a4a8ae',['#2b2d31','#d8d5cb']]};
const cloth=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),g=(v[0]+v[1]+v[2])/3;return'#'+v.map(x=>Math.round((x+(g-x)*.22)*.94).toString(16).padStart(2,'0')).join('')};
export function colours(code){const f=read(code)??read('day');if(f.prod){const[main,second,tops]=PLAIN[f.prod];return{main,second,type:0,tops}}const[a,b,c]=inks(f),second=(f.type>1?b:c).c;return{main:a.c,second,type:f.type,tops:[cloth(a.c),cloth(second)]}}
