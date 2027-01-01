// The diary of rides, its weeks and what it says about them
import test from 'node:test';import assert from 'node:assert/strict';
process.env.TZ='Asia/Taipei';
const room=new Map();globalThis.localStorage={max:1e9,getItem:k=>room.get(k)??null,setItem(k,v){if(v.length>this.max)throw new Error('full');room.set(k,v)},removeItem:k=>room.delete(k)};
const {diary,note,drop,ofRide,monday,weeks,spans,verdict,after,menuText,span,top,Panel}=await import('../game/progress.js');const {Recorder,keep}=await import('../game/ride.js');
const T=(...a)=>new Date(...a).getTime(),NOW=T(2026,11,30,22),D=864e5,play=(at,dist=3000,secs=300)=>({at,kind:'p',secs,dist,name:'山路 2 圈',done:true,best:{}}),watt=(at,b,dist=5000)=>({at,kind:'w',secs:900,dist,name:'海岸長路 1 圈',done:true,best:{5:b*2,60:b+40,300:b}}),clean=()=>{room.clear();localStorage.max=1e9};

test('a week begins on Monday at midnight, also over New Year',()=>{assert.equal(monday(NOW),T(2026,11,28));assert.equal(monday(T(2026,11,28)),T(2026,11,28));assert.equal(monday(T(2026,11,27,23,59)),T(2026,11,21));assert.equal(monday(T(2027,0,3,12)),T(2026,11,28))});

test('the two versions are never added together',()=>{clean();note(play(NOW-1e6));note(play(NOW-2e6,2000,200));note(watt(NOW-3e6,200));const a=diary(),p=weeks(a,'p',NOW),w=weeks(a,'w',NOW);assert.equal(p.length,12);assert.deepEqual([p[11].n,p[11].dist,p[11].secs],[2,5000,500]);assert.deepEqual([w[11].n,w[11].dist,w[11].best[300]],[1,5000,200]);assert.equal(p[11].best[300],0);assert.equal(w[10].n,0)});

test('every ride falls into exactly one week, and gaps stay empty',()=>{clean();for(let i=0;i<80;i++)note(play(NOW-i*D));const w=weeks(diary(),'p',NOW);assert.equal(w[11].n,3);assert.ok(w.slice(1,11).every(x=>x.n===7));for(let i=1;i<12;i++)assert.equal(w[i].from,w[i-1].to)});

test('too short or without distance leaves no line; the same start replaces its line',()=>{clean();assert.equal(note(play(NOW,900,40)),true);note(play(NOW,0,90));assert.equal(diary().length,0);note(play(NOW,1000,100));note(play(NOW,2500,240));assert.equal(diary().length,1);assert.equal(diary()[0].dist,2500);drop(NOW);assert.equal(diary().length,0)});

test('full records from before the diary are taken in once, and stay after the record is gone',()=>{clean();const r=new Recorder();const t0=NOW-D;r.begin({name:'山路 3 圈'},t0);for(let t=1;t<=400;t++)r.add(1,{dist:t*8,y:0,v:8,watts:210,rpm:90,bpm:0},t0+t*1000);const o=r.end(true);keep(o);assert.equal(diary().length,1);assert.equal(diary()[0].best[300],210);assert.equal(diary().length,1);room.delete('ride-rides');assert.equal(diary().length,1);assert.ok(Math.abs(diary()[0].dist-3200)<10)});

test('coming back half way counts only what was ridden since',()=>{const rows=Array.from({length:100},(_,i)=>[i,2000+i*8,0,8,200,0,0]);assert.equal(ofRide({at:1,name:'',secs:100,rows,sum:{dist:2792,best:{}}}).dist,792);rows.forEach((r,i)=>r[1]=8+i*8);assert.equal(ofRide({at:1,name:'',secs:100,rows,sum:{dist:800,best:{}}}).dist,800)});

test('28 days against the 28 before, in plain words',()=>{clean();assert.match(verdict([],'w',NOW),/還沒有騎/);note(watt(NOW-2*D,230,9000));assert.match(verdict(diary(),'w',NOW),/沒有紀錄/);note(watt(NOW-30*D,215,6500));const[x,y]=spans(diary(),'w',NOW);assert.deepEqual([x.n,y.n],[1,1]);assert.equal(verdict(diary(),'w',NOW),'最近 28 天比再前 28 天多騎 2.5 公里，5 分鐘最佳功率高 15\u00a0W。');assert.equal(top(diary(),300).best[300],230);assert.equal(top([],5),null)});

test('after a ride: the week, and only real new bests',()=>{clean();const a=watt(NOW-5*D,200),b=watt(NOW-1e6,220);note(a);assert.doesNotMatch(after(a,NOW),/新高/);note(b);assert.equal(after(b,NOW),'本週訓練台版 1 次，共 5.0 公里，15 分。5 分鐘功率新高 220 W，之前是 200 W。1 分鐘功率新高 260 W，之前是 240 W。');note(play(NOW-9e5));assert.match(after(play(NOW-9e5),NOW),/^本週一般版 1 次，共 3\.0 公里，5 分。$/)});

test('a full browser is reported, and nonsense in it is ignored',()=>{clean();note(play(NOW-D));localStorage.max=10;assert.equal(note(play(NOW)),false);localStorage.max=1e9;assert.equal(diary().length,1);room.set('ride-diary','[[1],null,["x","p",9],[5,"q",99,9],[7,"p",99,1000,"<b>",1]]');assert.equal(diary().length,1);assert.equal(diary()[0].name,'<b>');room.set('ride-diary','{');assert.deepEqual(diary(),[]);assert.match(menuText(NOW),/還沒有/);note(watt(NOW-1e5,200));note(play(NOW-1e6));assert.equal(menuText(NOW),'本週訓練台版 1 次，5.0 公里')});

test('three thousand rides at most, in well under a megabyte',()=>{clean();room.set('ride-diary',JSON.stringify(Array.from({length:3100},(_,i)=>[NOW-i*D/4,'w',3600,30000,'翻山長路 3 圈，和朋友比賽',1,900,400,300,250])));note(watt(NOW+1,250));assert.equal(diary().length,3000);assert.equal(diary()[0].at,NOW+1);assert.ok(room.get('ride-diary').length<4e5)});

test('times read well',()=>{assert.equal(span(59*60+40),'1 小時');assert.equal(span(3600+25*60),'1 小時 25 分');assert.equal(span(125),'2 分')});

test('the screen: figures, twelve weeks, names made safe, and choosing',()=>{clean();let click;const el={innerHTML:'',addEventListener:(_,f)=>click=f,querySelector:()=>null},seen=[],p=new Panel(el,k=>seen.push(k)),press=d=>click({target:{closest:()=>({dataset:d})}});p.open();assert.match(el.innerHTML,/還沒有紀錄/);note({...play(Date.now()-1e5),name:'<img>'});for(let i=0;i<9;i++)note(watt(Date.now()-i*7*D-2e5,200+i));p.open();assert.equal(p.kind,'p');assert.doesNotMatch(el.innerHTML,/<img|NaN|undefined|Infinity/);assert.equal((el.innerHTML.match(/data-week/g)||[]).length,12);assert.doesNotMatch(el.innerHTML,/最佳功率/);
 press({kind:'w'});assert.equal(seen.at(-1),'w');assert.match(el.innerHTML,/\d<em>分<\/em>/);press({what:'best'});for(const secs of[5,60,300,1200]){press({secs});assert.doesNotMatch(el.innerHTML,/NaN|undefined|Infinity/)}press({week:weeks(diary(),'w')[9].from});assert.match(el.innerHTML,/前一週/)});
