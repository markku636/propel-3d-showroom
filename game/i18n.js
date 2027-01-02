// Two languages, one source. The code keeps its text in Traditional Chinese, and that text is also the key: en.js holds the English for each. index.html decides the language before anything else loads (the last choice, else the browser's) and leaves it in globalThis.__lang; without a page, as in the tests, it is Chinese.
// A change of language loads the page again, so every line, also those that are made only once, comes out in the new one.
export const LANG=globalThis.__lang==='en'?'en':'zh',missing=new Set();   // missing: what en.js does not know, for the tests
const EN=LANG==='en'?(await import('./en.js?v=01020954')).default:null;
// values can bring their own spaces along, so doubled ones are taken out again
const fill=(s,v)=>s.replace(/\{(\d)\}/g,(_,i)=>v[i]).replace(/ {2,}/g,' ').replace(/ (?=[,.](?: |$))/g,'');
const bare=s=>s.replace(/~\w+$/,'');   // '金~hair': the same word with two meanings
// tr`第 ${n} 圈` looks for '第 {0} 圈'. The English may put the numbers in another order, or be a function of them where one and many differ
export const key=s=>typeof s==='string'?s:s.reduce((a,b,i)=>`${a}{${i-1}}${b}`);
export function tr(s,...v){if(!EN)return bare(typeof s==='string'?s:String.raw({raw:s},...v));const k=key(s),e=EN[k];if(e===undefined){if(/[\u3001-\u9fff\uff00-\uffef]/.test(k))missing.add(k);return bare(fill(k,v))}return typeof e==='function'?e(...v):fill(e,v)}
// text that is kept or sent in Chinese and translated where it is shown: tests/i18n.test.mjs looks for this mark
export const later=(s,...v)=>typeof s==='string'?s:String.raw({raw:s},...v);
// what a ride is called in the records: kept in Chinese, so old and new ones read alike in both languages. '隨意騎，山路', '山路 2 圈，團騎', '課表 門檻'
export const rideName=s=>!EN?s:String(s).split(later('，')).map(p=>{const m=/^(.+) (\d+) 圈$/.exec(p)||/^(課表) (.+)$/.exec(p);return!m?tr(p):m[1]===later('課表')?tr`課表 ${tr(m[2])}`:tr`${tr(m[1])} ${+m[2]} 圈`}).join(', ');
// the words that stand in the page itself
const WORDS=['aria-label','placeholder','alt','title'];
export function page(root=document.body){if(!EN)return;const turn=s=>{const k=s.trim();return k&&/[\u3001-\u9fff\uff00-\uffef]/.test(k)?s.replace(k,()=>tr(k)):s};
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,n=>/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT);while(w.nextNode()){const n=w.currentNode,s=turn(n.data);if(s!==n.data)n.data=s}
 for(const a of WORDS)for(const e of root.querySelectorAll(`[${a}]`)){const was=e.getAttribute(a),s=turn(was);if(s!==was)e.setAttribute(a,s)}}
