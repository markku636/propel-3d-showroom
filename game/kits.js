// What a rider looks like, as one short text: r2 and one letter or digit per choice, in the order of FIELDS, for example r2200012003110000.
// A rider in one of the eight ready sets is written in the older, shorter form (r1 and the fields of OLD), so pages from before 2026-12-30 still show it.
// r3 is for everything that came on 2026-12-31: the seal, three helmets, four colours, matt and pearl. It has two more fields, and pages from before cannot read it, so the others in a room get the closest older rider beside it (older).
// The text is kept in the browser and sent to the others in a room. No page elements and no 3D here.
import {tr} from './i18n.js?v=01021437';
import {colours} from './finish.js?v=01021437';
// ready-made sets, all drawn for this game; the number is also the number of the pattern: name, the four colours (body, second, third, shorts), sleeves (0 short, 1 long), socks, shoes, gloves, what the head wears with it (helmet, eyes, lens)
export const OUTFITS=[
 {name:tr('跟車同色'),note:tr('顏色跟著車架走，胸口斜斜分成兩色'),c:['#e6e3da','#26344f','#a9cbd8','#101114'],sleeve:0,socks:'#ecebe6',shoes:'#ecebe6',gloves:'#131417',head:[1,0,1]},
 {name:tr('夜行'),note:tr('全黑，一條線會隨角度變色'),c:['#0d0e11','#2a2d35','#a3a8b8','#0b0c0e'],sleeve:1,socks:'#0d0e11',shoes:'#0d0e11',gloves:'#0b0c0e',head:[2,0,1]},
 {name:tr('霓虹'),note:tr('像地形圖的細線，晚上會發光'),c:['#121524','#c4507f','#58b4c6','#0d0f19'],sleeve:1,socks:'#121524',shoes:'#121524',gloves:'#0d0f19',head:[2,0,3]},
 {name:tr('熔岩'),note:tr('深灰石紋，下擺透出暗紅'),c:['#1a191c','#a63a20','#e09a4c','#101011'],sleeve:0,socks:'#141012',shoes:'#1a191c',gloves:'#101011',head:[1,0,2]},
 {name:tr('冰川'),note:tr('白到灰藍的小切面'),c:['#eceff1','#4f7f9f','#b4cdd9','#172436'],sleeve:0,socks:'#f0f3f5',shoes:'#f0f3f5',gloves:'#14233d',head:[1,0,3]},
 {name:tr('夕暮'),note:tr('深紫到淡橘的漸層'),c:['#3b2850','#a8566e','#dcab84','#1f1629'],sleeve:0,socks:'#ece6df',shoes:'#ece6df',gloves:'#1f1629',head:[0,1,5]},
 {name:tr('林道'),note:tr('低調的灰綠迷彩'),c:['#5d6652','#363d33','#c3cb8c','#1b1f1a'],sleeve:0,socks:'#363d33',shoes:'#1b1f1a',gloves:'#1b1f1a',head:[0,1,4]},
 {name:tr('閃電'),note:tr('黃黑兩色，一道鋸齒'),c:['#e3bd36','#17181a','#efece3','#111214'],sleeve:0,socks:'#131313',shoes:'#17181a',gloves:'#131313',head:[1,0,0]}];
// patterns that belong to no set
const MORE=[{c:['#e6e3da','#e6e3da','#26344f','#101114'],sleeve:0,socks:'#ecebe6',shoes:'#ecebe6',gloves:'#131417'},{c:['#1c2a47','#eceae4','#b04a4a','#101114'],sleeve:0,socks:'#f0efea',shoes:'#f0efea',gloves:'#131417'}];
export const PATTERNS=[tr('斜紋'),tr('蜂巢'),tr('流線'),tr('裂紋'),tr('碎冰'),tr('漸層'),tr('迷彩'),tr('閃電'),tr('素色'),tr('橫條')],SLEEVES=[tr('短袖'),tr('長袖')];
// what a coloured part can be: 0 the pattern's own colour (on a helmet: as the jersey, or one colour), 1 the bike's, then these
export const PAINT=[[tr('黑'),'#131417'],[tr('白'),'#f0efea'],[tr('灰'),'#8b9096'],[tr('酒紅'),'#6d1730'],[tr('紅'),'#d3202c'],[tr('橘'),'#f0641e'],[tr('黃'),'#f6c915'],[tr('螢光黃'),'#c9f03a'],[tr('綠'),'#1d8a4e'],[tr('湖綠'),'#2ab8a6'],[tr('天藍'),'#5fb4e6'],[tr('藍'),'#1f5fc4'],[tr('深藍'),'#16264a'],[tr('紫'),'#6a35c2'],[tr('粉紅'),'#f0567a'],[tr('沙'),'#c9b08a'],[tr('冰河藍'),'#a8c4d2'],[tr('沙漠玫瑰'),'#c58a80'],[tr('鼠尾草'),'#93a287'],[tr('香檳'),'#d8c7a6']];
export const HELMETS=[tr('通風款'),tr('流線款'),tr('面罩款'),tr('長尾款'),tr('帽簷款'),tr('輕便款'),tr('光滑款'),tr('圓頂款'),tr('高帽')],VISOR=[2,3],SURFACE=[tr('亮光'),tr('霧面'),tr('珍珠')],HAT=['#132747','#2fb56c'],EYES=[tr('大片式'),tr('半框'),tr('不戴')],HAIRS=[tr('短髮'),tr('馬尾'),tr('辮子'),tr('捲髮'),tr('剃光')],BEARDS=[tr('不留'),tr('短鬍渣'),tr('落腮鬍')],BUILDS=[tr('標準'),tr('精瘦'),tr('壯碩'),tr('窄肩')];
export const LENS=[[tr('煙黑'),'#2b2f36','#6b7079'],[tr('藍紫'),'#5a35d6','#25c3e8'],[tr('火紅'),'#e0301e','#ffb12a'],[tr('冰藍'),'#7fd6ff','#e8fbff'],[tr('翠綠'),'#0fae6a','#c8f04a'],[tr('玫瑰金'),'#e58a7c','#ffd9a8']];
export const SKINS=['#e6b899','#d29a75','#b97f58','#95603f','#6d4229','#43281b'],TONES=[0,.17,.36,.58,.80,1];
export const HAIR=[[tr('黑'),'#0f0d0c'],[tr('深棕'),'#2e1c12'],[tr('棕'),'#6a4123'],[tr('金~hair'),'#c79a52'],[tr('紅棕'),'#8c3518'],[tr('銀'),'#b9bcc2'],[tr('湖藍'),'#1f93a8'],[tr('粉'),'#d8628f']];
// hats that route stamps bring (stamps.js) and only the seal wears, with how many stamps each one takes; their number in the field `seal` is 3, 4 and 5 (hats.js draws them)
export const GIFTS=[{key:'straw',name:tr('草帽'),need:3},{key:'wreath',name:tr('花圈'),need:6},{key:'crown',name:tr('小皇冠'),need:9}];
// field and how many choices it has
const P=PAINT.length+2,P2=18,H2=5,FACE=[['eyes',EYES.length],['lens',LENS.length],['skin',SKINS.length],['hair',HAIRS.length],['dye',HAIR.length],['beard',BEARDS.length],['build',BUILDS.length]];
export const FIELDS=[['pattern',PATTERNS.length],['c0',P],['c1',P],['c2',P],['sleeve',SLEEVES.length],['helmet',HELMETS.length],['h0',P],['h1',P],...FACE],OLD=[['outfit',OUTFITS.length],['helmet',3],...FACE],
 // surface: gloss, matt, pearl. seal: 0 a person, 1 the seal in its top hat, 2 the seal in a helmet, 3 to 5 the seal in a hat it was given (hats.js); it keeps the choices of the person it stands in for
 NEW=[...FIELDS,['surface',SURFACE.length],['seal',6]],OLDER=FIELDS.map(([f,n])=>[f,f==='helmet'?H2:/^[ch]\d$/.test(f)?P2:n]);
// a set puts its pattern, colours, sleeves and what the head wears on a rider; face, hair and build stay
export const fitted=(k,outfit)=>{const o=OUTFITS[outfit],[helmet,eyes,lens]=o.head,c=outfit?0:1;return{...k,pattern:outfit,c0:c,c1:c,c2:c,sleeve:o.sleeve,h0:0,h1:0,helmet,eyes,lens}};
// the set that jersey and helmet colours still are, or -1 once something about them was changed
export const setOf=k=>{const o=OUTFITS[k.pattern],c=k.pattern?0:1;return o&&k.c0===c&&k.c1===c&&k.c2===c&&k.sleeve===o.sleeve&&!k.h0&&!k.h1?k.pattern:-1};
const text=(k,l)=>l.map(([f])=>k[f].toString(36)).join('');
export const write=k=>{if(k.seal||k.surface||OLDER.some(([f,n])=>k[f]>=n))return'r3'+text({surface:0,seal:0,...k},NEW);const outfit=setOf(k);return outfit>=0&&k.helmet<3?'r1'+text({...k,outfit},OLD):'r2'+text(k,FIELDS)};
// text to rider, or null when anything about it is not right
export function read(code){const l=typeof code!=='string'?null:code.startsWith('r1')?OLD:code.startsWith('r2')?OLDER:code.startsWith('r3')?NEW:null;if(!l||code.length!==2+l.length)return null;const k={};for(let i=0;i<l.length;i++){const v=parseInt(code[i+2],36);if(!(v>=0&&v<l[i][1]))return null;k[l[i][0]]=v}
 if(l===NEW)return k;k.surface=k.seal=0;if(l===OLDER)return k;const{outfit,helmet,eyes,lens,...rest}=k;return{...fitted(rest,outfit),helmet,eyes,lens}}
// the closest rider that a page from before 2026-12-31 can draw
export const older=code=>{const k=read(code);if(!k)return code;const o={...k,surface:0,seal:0,helmet:[0,1,2,3,4,0,1,0,0][k.helmet]};for(const f of['c0','c1','c2','h0','h1'])if(o[f]>=P2)o[f]=[12,16,4,17][o[f]-P2];return write(o)};
const kit=(outfit,skin,hair,dye,beard,build)=>write(fitted({skin,hair,dye,beard,build},outfit));
export const FIRST=kit(0,1,0,1,0,0);
// the five riders of the game's own bunch, and for people in a room who have not chosen anything
export const BUNCH=[kit(7,2,0,0,2,2),kit(4,4,3,0,0,0),kit(3,1,0,4,1,0),kit(6,5,0,0,0,1),kit(5,0,1,3,0,3)],GUESTS=[kit(0,3,3,0,0,0),kit(0,0,1,3,0,3),kit(0,5,0,0,2,2),kit(0,1,2,0,0,3),kit(0,2,0,2,1,1)];
export const safe=(code,other=FIRST)=>read(code)?code:other;
// the colours of a frame that goes with an outfit, for the riders of the bunch
export const frameOf=code=>{const o=OUTFITS[read(code).pattern].c;return[[o[0],o[1]],[o[0],o[1]],[o[1],o[0]],[o[1],o[0]],[o[1],o[0]],[o[1],o[2]],[o[0],o[2]],[o[0],o[1]]][read(code).pattern]};
const shade=(h,f)=>'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(h.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('');
const light=h=>(parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5,7),16)*.11)/255;
// the bike's own three colours for clothes, light and dark kept apart
const ofBike=bike=>{const[a,b]=colours(bike).tops,near=Math.abs(light(a)-light(b))<.12?(light(a)>.45?shade(b,.45):'#e9e7e1'):b;return[a,near,light(a)>.5?shade(near,.8):'#eceae4']};
// everything the drawing needs to know about one rider. bike = the code of their bike's finish
export function look(code,bike){const k=read(code)||read(FIRST),o=OUTFITS[k.pattern]??MORE[k.pattern-OUTFITS.length],B=bike?ofBike(bike):OUTFITS[0].c,paint=v=>PAINT[v-2][1];let{socks,shoes,gloves}=o;
 const c=[k.c0,k.c1,k.c2].map((v,i)=>v>1?paint(v):v?B[i]:o.c[i]);c.push(o.c[3]);if(k.pattern===8&&!k.c1)c[1]=c[0];   // a plain jersey has plain sleeves until they get a colour of their own
 // in other colours than the pattern's own, shorts and gloves go black, and socks and shoes follow the jersey
 if(k.c0||k.c1||k.c2){const[a,b]=c;c[3]='#101114';gloves='#131417';shoes=light(a)<.12?a:'#ecebe6';socks=light(a)>.5?'#ecebe6':b}
 const tall=k.helmet===8,h0=k.h0>1?paint(k.h0):k.h0?B[0]:c[0],h1=k.h1>1?paint(k.h1):k.h1?B[1]:h0;
 if(k.seal){const a=k.h0?h0:HAT[0],b=k.h1?h1:HAT[1];return{...k,c,socks,shoes,gloves,hat:1,h:[a,b],eyes:3,hair:4,beard:0,tone:TONES[k.skin],hairColour:HAIR[k.dye][1],sh:1,wa:1,hi:1,gi:1}}
 return{...k,c,socks,shoes,gloves,hat:tall||k.h0||k.h1?1:0,h:tall?[k.h0?h0:HAT[0],k.h1?h1:HAT[1]]:[h0,h1],eyes:VISOR.includes(k.helmet)?2:k.eyes>1?3:k.eyes,tone:TONES[k.skin],hairColour:HAIR[k.dye][1],...[{sh:1,wa:1,hi:1,gi:1},{sh:.97,wa:.92,hi:.95,gi:.92},{sh:1.07,wa:1.10,hi:1.05,gi:1.13},{sh:.89,wa:.88,hi:1.0,gi:.90}][k.build]}}
