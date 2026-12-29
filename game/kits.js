// What a rider looks like, as one short text: r1 and one letter or digit per choice, in the order of FIELDS, for example r1210310000.
// The text is kept in the browser and sent to the others in a room. No page elements and no 3D here.
import {colours} from './finish.js?v=12292400';
// ready-made outfits, all drawn for this game: name, the four colours (body, second, third, shorts), sleeves (0 short, 1 long), socks, shoes, gloves, what the head wears with it (helmet, eyes, lens)
export const OUTFITS=[
 {name:'跟車同色',note:'顏色跟著車架走',c:['#e6e3da','#26344f','#a9cbd8','#101114'],sleeve:0,socks:'#ecebe6',shoes:'#ecebe6',gloves:'#131417',head:[1,0,1]},
 {name:'夜行',note:'全黑，線條會隨角度變色',c:['#0c0d10','#1b1d22','#8d7bd8','#0b0c0e'],sleeve:1,socks:'#0d0e11',shoes:'#0d0e11',gloves:'#0b0c0e',head:[2,0,1]},
 {name:'霓虹',note:'晚上會發光',c:['#14103a','#ff2e93','#22e0ff','#0d0b22'],sleeve:1,socks:'#14103a',shoes:'#15123a',gloves:'#0d0b22',head:[2,0,3]},
 {name:'熔岩',note:'黑岩底，橘紅裂紋',c:['#141012','#e8431a','#ffb02e','#0f0d0e'],sleeve:0,socks:'#141012',shoes:'#e4481f',gloves:'#120f10',head:[1,0,2]},
 {name:'冰川',note:'白底，碎冰切面',c:['#eef2f5','#2f7fc4','#9fd4ee','#0f1c33'],sleeve:0,socks:'#f0f3f5',shoes:'#f0f3f5',gloves:'#14233d',head:[1,0,3]},
 {name:'夕暮',note:'紫到橘的漸層',c:['#3b1c6b','#f0567a','#ffb45c','#20103c'],sleeve:0,socks:'#f0567a',shoes:'#f3ede6',gloves:'#20103c',head:[0,1,5]},
 {name:'林道',note:'迷彩，螢光收邊',c:['#4b5a3c','#232b20','#c9f03a','#171b15'],sleeve:0,socks:'#c9f03a',shoes:'#1a1e17',gloves:'#1a1e17',head:[0,1,4]},
 {name:'閃電',note:'黃底，黑色閃電',c:['#f6c915','#131313','#f4f1e8','#111111'],sleeve:0,socks:'#131313',shoes:'#f6c915',gloves:'#131313',head:[1,0,0]}];
export const HELMETS=['多孔','空力','空力加面罩'],EYES=['大片式','半框'],HAIRS=['短髮','馬尾','辮子','捲髮','剃光'],BEARDS=['不留','短鬍渣','落腮鬍'],BUILDS=['標準','精瘦','壯碩','窄肩'];
export const LENS=[['煙黑','#2b2f36','#6b7079'],['藍紫','#5a35d6','#25c3e8'],['火紅','#e0301e','#ffb12a'],['冰藍','#7fd6ff','#e8fbff'],['翠綠','#0fae6a','#c8f04a'],['玫瑰金','#e58a7c','#ffd9a8']];
export const SKINS=['#e6b899','#d29a75','#b97f58','#95603f','#6d4229','#43281b'],TONES=[0,.17,.36,.58,.80,1];
export const HAIR=[['黑','#0f0d0c'],['深棕','#2e1c12'],['棕','#6a4123'],['金','#c79a52'],['紅棕','#8c3518'],['銀','#b9bcc2'],['湖藍','#1f93a8'],['粉','#d8628f']];
// field, how many choices, and what it is when nothing was chosen; helmet, eyes and lens then follow the outfit
export const FIELDS=[['outfit',OUTFITS.length],['helmet',HELMETS.length],['eyes',EYES.length],['lens',LENS.length],['skin',SKINS.length],['hair',HAIRS.length],['dye',HAIR.length],['beard',BEARDS.length],['build',BUILDS.length]];
export const write=k=>'r1'+FIELDS.map(([f])=>k[f].toString(36)).join('');
// text to rider, or null when anything about it is not right
export function read(code){if(typeof code!=='string'||code.length!==2+FIELDS.length||!code.startsWith('r1'))return null;const k={};for(let i=0;i<FIELDS.length;i++){const v=parseInt(code[i+2],36);if(!(v>=0&&v<FIELDS[i][1]))return null;k[FIELDS[i][0]]=v}return k}
export const fitted=(k,outfit)=>{const[helmet,eyes,lens]=OUTFITS[outfit].head;return{...k,outfit,helmet,eyes,lens}};
const kit=(outfit,skin,hair,dye,beard,build)=>write(fitted({skin,hair,dye,beard,build},outfit));
export const FIRST=kit(0,1,0,1,0,0);
// the five riders of the game's own bunch, and for people in a room who have not chosen anything
export const BUNCH=[kit(7,2,0,0,2,2),kit(4,4,3,0,0,0),kit(3,1,0,4,1,0),kit(6,5,0,0,0,1),kit(5,0,1,3,0,3)],GUESTS=[kit(0,3,3,0,0,0),kit(0,0,1,3,0,3),kit(0,5,0,0,2,2),kit(0,1,2,0,0,3),kit(0,2,0,2,1,1)];
export const safe=(code,other=FIRST)=>read(code)?code:other;
// the colours of a frame that goes with an outfit, for the riders of the bunch
export const frameOf=code=>{const o=OUTFITS[read(code).outfit].c;return[[o[0],o[1]],[o[0],o[1]],[o[1],o[0]],[o[1],o[0]],[o[1],o[0]],[o[1],o[2]],[o[0],o[2]],[o[0],o[1]]][read(code).outfit]};
const shade=(h,f)=>'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(h.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('');
const light=h=>(parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5,7),16)*.11)/255;
// everything the drawing needs to know about one rider. bike = the code of their bike's finish
export function look(code,bike){const k=read(code)||read(FIRST),o=OUTFITS[k.outfit];let{c,socks,shoes,gloves}=o;
 if(k.outfit===0&&bike){const[a,b]=colours(bike).tops,near=Math.abs(light(a)-light(b))<.12?(light(a)>.45?shade(b,.45):'#e9e7e1'):b;c=[a,near,light(a)>.5?shade(near,.8):'#eceae4',c[3]];shoes=light(a)<.12?a:'#ecebe6';socks=light(a)>.5?'#ecebe6':near}
 return{...k,c,socks,shoes,gloves,sleeve:o.sleeve,eyes:k.helmet===2?2:k.eyes,tone:TONES[k.skin],hairColour:HAIR[k.dye][1],...[{sh:1,wa:1,hi:1,gi:1},{sh:.97,wa:.92,hi:.95,gi:.92},{sh:1.07,wa:1.10,hi:1.05,gi:1.13},{sh:.89,wa:.88,hi:1.0,gi:.90}][k.build]}}
