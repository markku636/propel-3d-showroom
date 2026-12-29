// The game itself: menu, keys and touch, camera, display, and the loop that ties the race rules to the picture.
import * as THREE from 'three';
import {TRACKS,Track,wrap} from './track.js?v=12290548';
import {Race,LEVELS} from './physics.js?v=12290548';
import {Peloton} from './riders.js?v=12290548';
import {buildWorld} from './world.js?v=12290548';
import {PRODS,BIKES} from './paint.js?v=12290548';
import {Garage} from './garage.js?v=12290548';
import {Sound} from './audio.js?v=12290548';
import {Extras} from './fx.js?v=12290548';
import {Post} from './post.js?v=12290548';
import {Tape} from './tape.js?v=12290548';
import {Replay} from './replay.js?v=12290548';
const $=id=>document.getElementById(id),store={get(k,d){try{return JSON.parse(localStorage.getItem('ride-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ride-'+k,JSON.stringify(v))}catch{}}};
const NAMES=['','阿嵐','小石','橘子','青山','晚風'];
// the shape of a circuit as a small line drawing
const outline=t=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<t.n;i++){a=Math.min(a,t.x[i]);b=Math.max(b,t.x[i]);c=Math.min(c,t.z[i]);d=Math.max(d,t.z[i])}const s=Math.min(54/(b-a),42/(d-c)),p=[];for(let i=0;i<t.n;i+=12)p.push(((t.x[i]-(a+b)/2)*s+29).toFixed(1)+' '+((t.z[i]-(c+d)/2)*s+23).toFixed(1));return`<svg viewBox="0 0 58 46" aria-hidden="true"><path d="M${p.join('L')}Z"/></svg>`};
const touch=matchMedia('(pointer:coarse)').matches||new URLSearchParams(location.search).has('touch');let tier=store.get('tier',null)??(touch?1:2);document.documentElement.classList.toggle('touch',touch);
const OPEN=['mountain','coast','city'];           // circuits that can be ridden
const pick={bike:'sl',track:'mountain',prod:'day',level:'mid',laps:2,mode:'race',...store.get('pick',{})};if(!OPEN.includes(pick.track))pick.track='mountain';if(!BIKES[pick.bike])pick.bike='sl';if(!BIKES[pick.bike].prods.includes(pick.prod))pick.prod=BIKES[pick.bike].prods[0];if(!LEVELS[pick.level])pick.level='mid';if(!['race','trial'].includes(pick.mode))pick.mode='race';if(![1,2,3].includes(pick.laps))pick.laps=2;
const fmt=(t,d=1)=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(d).padStart(3+d,'0')};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),angle=(a,b,t)=>{let d=b-a;d=Math.atan2(Math.sin(d),Math.cos(d));return a+d*t};

// ---- picture
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}catch{$('lt').textContent='這個瀏覽器沒有開啟 3D 功能（WebGL），所以不能玩。';throw new Error('no webgl')}
renderer.toneMapping=THREE.NeutralToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;const post=new Post(renderer);let post2=null;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.12,2500),sound=new Sound();
const pixels=()=>Math.min(devicePixelRatio||1,[1,touch?1.5:1.5,touch?1.75:2][tier]);let quality=pixels(),world=null,peloton=null,race=null,fx=null,mode='load',view=store.get('view',0)%5,garage=null,peek=0;
let resFree=1;   // share of the screen height that the result leaves for the replay
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(quality);renderer.setSize(w,h,false);cam.aspect=w/h;const r=$('menu').getBoundingClientRect();
 // while the menu is open the bike sits in the part of the screen that the menu leaves free
 if(mode==='garage'){const g=garageFree();cam.setViewOffset(w,h,0,Math.round(h/2-(g.top+g.h/2)),w,h)}else if(mode==='menu'&&r.width){const tall=r.top>10;tall?cam.setViewOffset(w,h,0,Math.round((h-r.top)/2),w,h):cam.setViewOffset(w,h,-Math.round(r.right/2),0,w,h)}else if(mode==='result'){const b=$('res').firstElementChild.getBoundingClientRect(),tall=b.width>w*.8;resFree=tall?Math.max(.2,b.top/h):1;tall?cam.setViewOffset(w,h,0,Math.round((h-b.top)/2),w,h):cam.setViewOffset(w,h,b.left<w-b.right?-Math.round(b.right/2):Math.round((w-b.left)/2),0,w,h)}else cam.clearViewOffset();cam.updateProjectionMatrix()}
addEventListener('resize',size);const setPixels=()=>{quality=top_=pixels();size()};
// the part of the screen the choosing screen leaves for the bike
function garageFree(){const H=innerHeight,p=$('g-panel').getBoundingClientRect(),v=$('g-views').getBoundingClientRect(),t=innerWidth<=560?$('garage').querySelector('header').getBoundingClientRect().bottom:Math.min(46,H*.07),b=innerWidth<=560?v.top:p.top;return{top:t,h:Math.max(80,b-t),w:innerWidth,H}}
async function getJSON(url,onto){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);if(!r.body||!onto)return r.json();const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;onto(n)}return JSON.parse(await new Blob(parts).text())}
let wanting=0,folk=null;
async function setTrack(k){const my=++wanting;$('go').disabled=true;$('go').textContent='正在鋪路';await new Promise(r=>setTimeout(r,30));const w=await buildWorld(new Track(k),{renderer,url:`./scene-${k}.json?v=12290548`,low:touch||tier<1,fine:!touch&&tier>1,people:await folk});if(my!==wanting){w.dispose();return}
 world?.dispose();world=w;cam.near=.12;cam.far=2500;scene.add(w.group);scene.environment=w.env;scene.environmentIntensity=w.envI;scene.fog=w.fog;mapBase=null;newRace();$('go').disabled=false;$('go').textContent='開始比賽'}
// time trial: alone on the road, against a tape of the own best run on this circuit and number of laps
let tape=null,rival=null;const trial=()=>pick.mode==='trial',tapeKey=()=>`tape-${pick.track}-${pick.laps}`;
function newRace(){race=new Race(pick.track,{laps:pick.laps,level:pick.level,rivals:trial()?0:5,seed:trial()?11:Date.now()%1e6,ride:BIKES[pick.bike].ride});{let n=1;for(const r of race.riders)r.name=r.player?0:n++}prev=race.riders.map(snap);camYaw=race.me.h;lastRank=race.rank();replay.clear();tape=trial()?new Tape():null;rival=trial()?Tape.from(store.get(tapeKey(),null)):null;peloton?.show(trial()?(rival?1:0):5,trial());fx?.clear();showLap()}

// ---- menu
const seg=(id,items,key,cb)=>{const el=$(id);el.innerHTML=items.map(([v,t,s,sw,off])=>`<button type="button" data-v="${v}" ${off?'disabled':''} ${sw&&key==='prod'?`aria-label="${t}" title="${t}"`:''}>${sw?(key==='prod'?`<i style="background:${sw}"></i>`:sw+`<b>${t}</b>`):t}${s?`<small>${s}</small>`:''}</button>`).join('');const mark=()=>{for(const b of el.children)b.setAttribute('aria-pressed',b.dataset.v===String(pick[key]))};mark();
 el.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const v=key==='laps'?+b.dataset.v:b.dataset.v;if(pick[key]===v)return;pick[key]=v;mark();store.set('pick',pick);best();cb?.(v)}};
seg('o-track',Object.entries(TRACKS).map(([k,t])=>{const T=new Track(k);return[k,t.name,(T.L/1000).toFixed(1)+' 公里',outline(T)]}),'track',k=>setTrack(k).catch(fail));
const BAR=['極速','加速','過彎','體力恢復'];
function bikeInfo(){const b=BIKES[pick.bike];$('g-spec').textContent=b.spec;$('bars').innerHTML=BAR.map((n,i)=>`<dt>${n}</dt><dd><i style="width:${b.bars[i]}%"></i></dd>`).join('');seg('o-prod',b.prods.map(k=>[k,PRODS[k][0],'',PRODS[k][1]]),'prod',repaint);$('g-paint').textContent=PRODS[pick.prod][0]}
const repaint=()=>{$('g-paint').textContent=PRODS[pick.prod][0];peloton?.paint(pick.prod);garage?.paint(pick.prod)};
let wasBike=pick.bike;seg('o-bike',Object.entries(BIKES).map(([k,b])=>[k,b.name]),'bike',()=>{store.set('prod-'+wasBike,pick.prod);wasBike=pick.bike;const l=BIKES[pick.bike].prods,o=store.get('prod-'+pick.bike,'');pick.prod=l.includes(o)?o:l[0];store.set('pick',pick);bikeInfo();repaint();world&&newRace()});bikeInfo();
seg('o-level',Object.entries(LEVELS).map(([k,l])=>[k,l.name]),'level',()=>world&&newRace());
{const el=$('o-tier');el.innerHTML=['低','中','高'].map((t,i)=>`<button type="button" data-v="${i}">${t}</button>`).join('');const mark=()=>{for(const b of el.children)b.setAttribute('aria-pressed',+b.dataset.v===tier)};mark();el.onclick=e=>{const b=e.target.closest('button');if(!b||+b.dataset.v===tier)return;const was=tier;tier=+b.dataset.v;store.set('tier',tier);plain=lean=false;setPixels();mark();if(!touch||(was<1)!==(tier<1))setTrack(pick.track).catch(fail)}}
seg('o-mode',[['race','和五人比賽'],['trial','計時，和自己的影子比']],'mode',()=>world&&newRace());
seg('o-laps',[1,2,3].map(n=>[n,n+' 圈']),'laps',()=>world&&newRace());
const recKey=()=>`${trial()?'trial':'best'}-${pick.track}`;
function best(){const r=store.get(recKey(),{}),tot=r['t'+pick.laps];$('best').innerHTML=r.lap?`最佳單圈 <b>${fmt(r.lap,2)}</b>${tot?`　${pick.laps} 圈最佳 <b>${fmt(tot,2)}</b>`:''}`:'這條賽道還沒有成績。'}best();
function fail(e){console.error(e);$('load').hidden=false;$('load').classList.remove('gone');$('lt').textContent='沒有載入成功，請重新整理頁面。'}
function open(m){mode=m;$('menu').hidden=m!=='menu';$('garage').hidden=m!=='garage';if(garage)garage.active=m==='garage';$('hud').hidden=['menu','load','garage','result'].includes(m);$('pad').hidden=!(touch&&m==='race');$('pause').hidden=m!=='pause';$('res').hidden=m!=='result';peek=0;for(const k in key)key[k]=0;for(const b of $('pad').children)b.classList.remove('on');size();if(m!=='garage'){cam.near=.12;cam.far=2500}cam.updateProjectionMatrix();if(m==='menu')best()}
// a short dip to the ground colour between screens
let veilT=0;function via(f){if(testing||matchMedia('(prefers-reduced-motion:reduce)').matches){f();return}clearTimeout(veilT);$('veil').classList.add('on');veilT=setTimeout(()=>{f();requestAnimationFrame(()=>requestAnimationFrame(()=>$('veil').classList.remove('on')))},290)}
function start(){if(!world||mode==='load')return;sound.wake();newRace();open('race');race.start();say();if(trial()&&!rival)say('先留下一次成績，下次就能和自己的影子比',5200);$('view').focus({preventScroll:true})}
function toMenu(){newRace();open('menu')}
$('go').onclick=()=>{sound.wake();via(start)};$('next').onclick=()=>via(()=>{open('menu')});$('back').onclick=()=>via(()=>open('garage'));
const markView=n=>{for(const b of $('g-views').children)b.setAttribute('aria-pressed',b.dataset.view===n)};markView();$('g-views').onclick=e=>{const v=e.target.closest('button')?.dataset.view;if(v){garage.view(v);markView(v)}};
$('p-on').onclick=()=>{open('race');$('view').focus()};$('p-re').onclick=$('r-re').onclick=start;$('p-menu').onclick=$('r-menu').onclick=()=>via(toMenu);
const VIEWN=['追車','近距離','車側','車前回看','第一人稱'];let cut=0;
const pause=()=>{if(mode==='race'&&race.phase!=='done')open('pause')},setView=v=>{view=v;store.set('view',view);cut=1;say(VIEWN[view]+'視角',1200)},nextView=()=>setView((view+1)%5),mute=()=>{const on=sound.toggle();$('b-snd').textContent=on?'聲音':'靜音';say(on?'聲音打開了':'聲音關掉了',1200)};
$('b-pause').onclick=pause;$('b-view').onclick=nextView;$('b-snd').onclick=mute;$('b-snd').textContent=sound.on?'聲音':'靜音';

// ---- keys and touch
const key={left:0,right:0,gas:0,brake:0,sprint:0},MAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',Space:'sprint',ShiftLeft:'sprint',ShiftRight:'sprint'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=MAP[e.code];if(mode==='race'){if(k){key[k]=1;e.preventDefault();return}if(e.repeat)return;if(e.code==='KeyR'){e.preventDefault();start()}else if(e.code==='KeyC')nextView();else if(/^Digit[1-5]$/.test(e.code))setView(+e.code[5]-1);else if(e.code==='KeyB')peek=1;else if(e.code==='KeyM')mute();else if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();pause()}return}
 if(e.repeat)return;if(e.code==='Enter'&&!document.activeElement?.closest('button')){if(mode==='garage')$('next').click();else if(mode==='menu')$('go').click()}if(mode==='pause'){if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();open('race')}else if(e.code==='KeyR')start()}else if(mode==='result'&&e.code==='KeyR')start()});
addEventListener('keyup',e=>{if(e.code==='KeyB')peek=0;const k=MAP[e.code];if(k){key[k]=0;if(mode==='race')e.preventDefault()}});
addEventListener('blur',()=>{for(const k in key)key[k]=0;peek=0;pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
for(const[id,k]of[['tl','left'],['tr','right'],['tb','brake'],['ts','sprint']]){const b=$(id),set=v=>e=>{e.preventDefault();key[k]=v;b.classList.toggle('on',!!v);if(v)try{b.setPointerCapture(e.pointerId)}catch{}};b.addEventListener('pointerdown',set(1));for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,set(0));b.addEventListener('contextmenu',e=>e.preventDefault())}
{const b=$('b-back');b.addEventListener('pointerdown',e=>{e.preventDefault();peek=1;try{b.setPointerCapture(e.pointerId)}catch{}});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>peek=0);b.addEventListener('contextmenu',e=>e.preventDefault())}
addEventListener('pointerdown',()=>sound.wake());document.addEventListener('gesturestart',e=>e.preventDefault());

// ---- display
let sayT=0;function say(t,ms=0,warn){const el=$('say');el.hidden=!t;if(t)el.textContent=t;el.classList.toggle('warn',!!warn);sayT=ms?performance.now()+ms:0}
const put=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
let mapBase=null,lastRank=0,wrong=0;
function drawMap(){const c=$('map'),x=c.getContext('2d'),T=race.track,W=c.width;if(!mapBase){let a=1e9,b=-1e9,d=1e9,f=-1e9;for(let i=0;i<T.n;i++){a=Math.min(a,T.x[i]);b=Math.max(b,T.x[i]);d=Math.min(d,T.z[i]);f=Math.max(f,T.z[i])}const s=(W-44)/Math.max(b-a,f-d);mapBase={s,ox:W/2-(a+b)/2*s,oz:W/2-(d+f)/2*s,p:new Path2D()};for(let i=0;i<=T.n;i+=3){const k=i%T.n;mapBase.p[i?'lineTo':'moveTo'](T.x[k]*s+mapBase.ox,T.z[k]*s+mapBase.oz)}mapBase.p.closePath()}
 const{s,ox,oz,p}=mapBase;x.clearRect(0,0,W,W);x.lineJoin='round';x.shadowColor='rgba(8,10,14,.6)';x.shadowBlur=14;x.lineWidth=10;x.strokeStyle='rgba(8,10,14,.55)';x.stroke(p);x.shadowBlur=0;x.lineWidth=4.5;x.strokeStyle='#eeedea';x.stroke(p);const X=T.x[0]*s+ox,Z=T.z[0]*s+oz;x.lineWidth=3.5;x.strokeStyle='#eeedea';x.beginPath();x.moveTo(X-T.tz[0]*13,Z+T.tx[0]*13);x.lineTo(X+T.tz[0]*13,Z-T.tx[0]*13);x.stroke();
 if(rival&&rival.now){const g=rival.now;x.beginPath();x.arc(g.x*s+ox,g.z*s+oz,6.5,0,7);x.lineWidth=3;x.strokeStyle='#a9cbd8';x.stroke()}for(const r of[...race.riders].reverse().sort((a,b)=>(a.player?1:0)-(b.player?1:0))){x.beginPath();x.arc(r.x*s+ox,r.z*s+oz,r.player?10:5.5,0,7);x.fillStyle=r.player?'#a9cbd8':'#eeedea';x.fill();x.lineWidth=2.5;x.strokeStyle='#131415';x.stroke()}}
function showLap(){put('lap',Math.min(race.laps,race.me.laps.length+1)+'/'+race.laps);put('g-up','');put('g-dn','');put('of',trial()?'':'/'+race.riders.length)}
function hud(now){const p=race.me;put('kmh',String(Math.round(p.v*3.6)));put('time',fmt(race.clock));const rk=race.rank();if(trial()){const g=rival&&race.phase!=='grid'&&race.phase!=='count'&&race.clock>1.5?(race.phase==='done'?race.me.done:race.clock)-rival.when(p.prog):null;put('rank',g===null?'計時':(g>0?'+':'−')+Math.abs(g).toFixed(1));put('of',g===null?'':' 秒');put('g-up',rival?'影子 '+fmt(rival.total,2):'')}else put('rank',String(rk));put('lapt',race.phase==='race'&&p.laps.length?`這圈 ${fmt(race.clock-p.lapStart)}`:'');
 if(rk<lastRank&&race.phase==='race')sound.event({type:'pass'});lastRank=rk;if(!trial())for(const[id,k,w]of[['g-up',-1,'前'],['g-dn',1,'後']]){const g=race.phase==='race'&&race.clock>4?race.gap(k):null;put(id,g?`${w} ${NAMES[g.r.name]} ${g.t.toFixed(1)} 秒`:'')}const pw=$('power');pw.firstElementChild.style.transform=`scaleX(${p.power.toFixed(3)})`;pw.classList.toggle('tired',!!p.tired);put('pw',p.tired?'沒力了，先喘一下':p.draft>.4?'跟車省力中':'體力');
 // going the wrong way for more than a second
 const T=race.track,i=p.i,back=Math.cos(p.h)*T.tx[i]+Math.sin(p.h)*T.tz[i]<-.3&&p.v>1&&race.phase==='race';wrong=back?wrong+1:0;if(wrong>50){if(wrong===51)say('方向反了',0,true)}else if($('say').classList.contains('warn'))say();if(sayT&&now>sayT)say();drawMap()}
let bigT=0;function big(t){$('big').textContent=t;bigT=performance.now()+900}
function events(){for(const e of race.events){sound.event(e);if(e.type==='beep')big(e.n);if(e.type==='go')big('GO');if(e.type==='drink')say('補到水，體力回來了',1300);if(e.type==='hit'){const m=race.me,sd=Math.sign(m.d),o=race.track.at(m.s,m.d+sd*.35);fx.puff(1,o.x,o.y+.6,o.z,Math.cos(m.h)*m.v,Math.sin(m.h)*m.v,4+Math.round(e.power*16))}if(e.type==='hit')shake=Math.min(1,shake+.25+e.power*.8);if(e.type==='bump')shake=Math.min(1,shake+.2);if(e.type==='lap'){showLap();const last=race.me.laps.length===race.laps-1;say(`第 ${e.n} 圈 ${fmt(e.time,2)}${last?'　最後一圈':''}`,2600)}if(e.type==='finish'){finishAt=performance.now();fx.burst(race.track);record();big(trial()?(news.includes('total')?'新紀錄':'完成'):e.rank===1?'第一名':`第 ${e.rank} 名`)}}race.events.length=0}
let finishAt=0,news=[];
function record(){const p=race.me,r=store.get(recKey(),{}),lap=Math.min(...p.laps),k='t'+race.laps;news=[];if(!r.lap||lap<r.lap){r.lap=lap;news.push('lap')}if(!r[k]||p.done<r[k]){r[k]=p.done;news.push('total');if(tape)store.set(tapeKey(),tape.pack(p.done))}store.set(recKey(),r)}
function result(){const p=race.me,rank=race.rank();$('r-title').textContent=trial()?(news.includes('total')?(rival?`比上次快 ${(rival.total-p.done).toFixed(2)} 秒`:'第一筆成績'):`比最佳慢 ${(p.done-(rival?.total??p.done)).toFixed(2)} 秒`):rank===1?'你贏了':`第 ${rank} 名`;$('r-sum').innerHTML=`<div>總時間${news.includes('total')?'，新紀錄':''}<span class="n">${fmt(p.done,2)}</span></div><div>最快單圈${news.includes('lap')?'，新紀錄':''}<span class="n">${fmt(Math.min(...p.laps),2)}</span></div>`;
 $('r-list').innerHTML=trial()?p.laps.map((t,i)=>`<li class="${t===Math.min(...p.laps)?'me':''}"><span class="n">${i+1}</span><span>第 ${i+1} 圈</span><span class="n">${fmt(t,2)}</span></li>`).join(''):[...race.riders].sort((a,b)=>race.guess(a)-race.guess(b)).map((r,i)=>`<li class="${r.player?'me':''}"><span class="n">${i+1}</span><span>${r.player?'你':NAMES[r.name]}</span><span class="n">${r.player?fmt(r.done,2):(q=>(r.done?'':'約 ')+(q>=0?'+':'−')+Math.abs(q).toFixed(1))(race.guess(r)-p.done)}</span></li>`).join('');replay.start(performance.now());open('result')}

// ---- camera
let camYaw=0,shake=0,camPos=new THREE.Vector3(),look=new THREE.Vector3(),fov=62,roll=0,wasPeek=0,sideCam=1;const tmp=new THREE.Vector3();
const replay=new Replay();
function camera(r,dt,now){if(mode==='result'&&replay.on){replay.camera(cam,race.track,resFree,(x,z)=>world.ground(x,z));return}const fx=Math.cos(r.h),fz=Math.sin(r.h);if(mode==='menu'){const a=now*.00016+.6,d=innerWidth<innerHeight?4.6:3.5;cam.position.set(r.x+Math.cos(a)*d,r.y+1.15+.25*Math.sin(now*.0002),r.z+Math.sin(a)*d);look.set(r.x,r.y+.78,r.z);cam.fov=innerWidth<innerHeight?44:40;cam.up.set(0,1,0);cam.lookAt(look);cam.updateProjectionMatrix();return}
 const T=race.track,sp=clamp(r.v/20,0,1.25),end=race.phase==='done'?clamp((now-finishAt)/2600,0,1):0,v=end?0:view,snapTo=cut||peek!==wasPeek;cut=0;wasPeek=peek;camYaw=snapTo?r.h:angle(camYaw,r.h,1-Math.exp(-dt*(v===4?30:v===2||v===3?7:5.2)));const cx=Math.cos(camYaw),cz=Math.sin(camYaw),gr=r.grade||0;let want=[66,64,68,58,78][v]+sp*[15,14,13,6,12][v]+(r.sprint>.5?4:0),tilt=.16;
 // keeps a camera position over the road side of the barriers and above the ground
 const keep=(x,y,z,up=.5)=>{const q=T.near(x,z,race.me.i,24),lim=T.wall-.35,o=Math.abs(q.d)>lim?T.at(q.s,Math.sign(q.d)*lim):null;if(o){x=o.x;z=o.z}const g=Math.max(world.ground(x,z),T.at(q.s,clamp(q.d,-lim,lim)).y)+up;cam.position.set(x,Math.max(y,g),z)};
 const eye=()=>{const hx=-.10,hy=1.50,s=Math.sin(r.lean);cam.position.set(r.x+fx*hx-fz*s*hy,r.y+hy*Math.cos(r.lean),r.z+fz*hx+fx*s*hy)};
 if(peek&&!end){ // from just behind the saddle, looking back down the road
  keep(r.x-fx*.95,r.y+1.55,r.z-fz*.95,.8);look.set(r.x-fx*9,r.y+.75-gr*9,r.z-fz*9);want=66;tilt=0}
 else if(v===4){eye();look.set(r.x+fx*8,r.y-.55+gr*8,r.z+fz*8);tilt=.55}
 else if(v===3){const d=3.5+sp*.5;keep(r.x+cx*d-cz*.75,r.y+1.35+gr*d,r.z+cz*d+cx*.75);look.set(r.x-cx*1.6,r.y+.86-gr*1.6,r.z-cz*1.6);tilt=0}
 else if(v===2){const want_=race.me.d>1.4?-1:race.me.d<-1.4?1:sideCam<0?-1:1;sideCam=snapTo?want_:lerp(sideCam,want_,1-Math.exp(-dt*1.6));const up_=innerWidth<innerHeight,o=(up_?4.3:2.35)*sideCam,b=(up_?1.1:2.05)+(1-Math.abs(sideCam))*1.6,af=up_?.3:5.5;keep(r.x-cx*b-cz*o,r.y+1.22-gr*b,r.z-cz*b+cx*o);look.set(r.x+cx*af-cz*o*.12,r.y+.82+gr*af,r.z+cz*af+cx*o*.12)}
 else{const back=(v===1?2.55:4.1)+sp*.55,up=v===1?1.42:1.95;let ox=cx,oz=cz;if(end){const a=camYaw+end*end*(3-2*end)*2.5;ox=Math.cos(a);oz=Math.sin(a)}keep(r.x-ox*back,r.y+up-gr*back,r.z-oz*back);const ah=lerp(5,8,sp)*(1-end);look.set(r.x+cx*ah,r.y+(v===1?1.12:1.05)+gr*ah,r.z+cz*ah);if(end){want=52;tilt=0}}
 roll=lerp(roll,r.lean*tilt,1-Math.exp(-dt*(v===4?9:5)));if(snapTo)fov=want;
 shake*=Math.exp(-dt*6);if(shake>.01){cam.position.y+=Math.sin(now*.09)*.05*shake;cam.position.x+=Math.sin(now*.071)*.05*shake}
 fov=lerp(fov,innerWidth<innerHeight?want+8:want,1-Math.exp(-dt*4));cam.fov=fov;cam.up.set(-cz*Math.sin(roll),Math.cos(roll),cx*Math.sin(roll));cam.lookAt(look);cam.updateProjectionMatrix()}

const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;   // no motion blur for people who ask for less movement
const cam2=new THREE.PerspectiveCamera(70,2,.12,1200);
function aheadView(r){const b=$('ahead').getBoundingClientRect(),fx=Math.cos(r.h),fz=Math.sin(r.h),g=r.grade||0;cam2.aspect=b.width/b.height;cam2.updateProjectionMatrix();cam2.position.set(r.x+fx*.9,r.y+1.5,r.z+fz*.9);cam2.lookAt(r.x+fx*12,r.y+.7+g*12,r.z+fz*12);const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.autoClear=false;renderer.setScissorTest(true);const y=innerHeight-b.bottom;renderer.setViewport(b.left,y,b.width,b.height);renderer.setScissor(b.left,y,b.width,b.height);renderer.clear();if(tier&&!plain){post2??=Object.assign(new Post(renderer),{ao:false});post2.render(scene,cam2,{exposure:world.exposure*(world.night?1.45:1.9),night:world.night,w:b.width*quality,h:b.height*quality})}else renderer.render(scene,cam2);renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.autoClear=true;renderer.shadowMap.autoUpdate=auto}

// ---- loop: rules run in fixed steps of 1/120 s, the picture shows the point in between
const FIX=1/120,snap=r=>({x:r.x,y:r.y,z:r.z,h:r.h,lean:r.lean,crank:r.crank,wheel:r.wheel,steer:r.steer});let prev=[],acc=0,last=0,slow=0,fast=0;const shown=Array.from({length:6},()=>({}));
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000,t1=performance.now();last=now;if(document.hidden)return;const dt=Math.min(.1,raw);if(mode==='garage'){garage.frame(cam,dt,garageFree());if(!skip||drawn++%skip===0)garage.render(cam);return}if(!race||!world)return;
 if(mode==='race'||mode==='result'){acc+=dt;const inp={...key};if(touch)inp.gas=key.brake?0:1;let i=0;while(acc>=FIX&&i++<14){prev=race.riders.map(snap);race.step(FIX,auto?auto(race):inp);if(tape&&race.phase==='race')tape.add(race.clock,race.me);acc-=FIX}if(i>=14)acc=0;events()}
 const t=clamp(acc/FIX,0,1),T=race.track;race.riders.forEach((r,i)=>{const a=prev[i],o=shown[i];for(const k of['x','y','z','lean','crank','wheel','steer'])o[k]=lerp(a[k],r[k],t);o.h=angle(a.h,r.h,t);o.v=r.v;o.sprint=r.sprint;o.pedal=r.pedal;o.barAngle=o.steer*lerp(.34,.05,clamp(r.v/9,0,1));const g=T.at(r.s,0);o.grade=g.g*(Math.cos(r.h)*g.tx+Math.sin(r.h)*g.tz);o.lean=o.lean+g.bank*.6;const tk=r.v>16&&!r.pedal||r.v>18.5&&r.sprint<.5?1:0;r.tk=lerp(r.tk||0,tk,1-Math.exp(-dt*3));o.tuck=r.tk;o.cheer=race.phase==='done'&&r.done&&(r.player?race.rank()<=3:race.order()[0]===r)?1:0;o.look=clamp((r.player?r.yaw||0:0)*.35,-.5,.5)});
 const me=race.riders.indexOf(race.me);if(mode==='race'&&race.phase!=='count')replay.add(now,shown,race.riders.length,me);if(mode==='result')replay.play(now,shown);const list=[shown[me],...shown.filter((_,i)=>i!==me&&i<race.riders.length)];if(rival&&mode!=='result')list.push(rival.at(race.phase==='race'?race.clock:race.phase==='done'?race.me.done+race.after:0,T,shown[1]));peloton.firstPerson(view===4&&!peek&&mode!=='menu'&&!(race.phase==='done'));peloton.update(list,dt,now/1000);camera(shown[me],dt,now);fix?.(cam);peloton.fade(cam,list,dt,view<2&&!peek&&race.phase!=='done'?cam.position.distanceTo(tmp.set(shown[me].x,shown[me].y+1,shown[me].z))*.70:.95);const inset=view===3&&!peek&&mode!=='menu'&&race.phase!=='done';if($('ahead').hidden===inset)$('ahead').hidden=!inset;fx.frame(race,list,cam,mode==='pause'?0:dt,now,{night:world.night,low:touch||tier<1,tags:!trial()&&mode==='race'&&race.phase!=='done',h:innerHeight*quality/(2*Math.tan(cam.fov*Math.PI/360))});
 world.tick(cam,tmp.set(shown[me].x+Math.cos(shown[me].h)*(mode==='menu'?0:9),shown[me].y,shown[me].z+Math.sin(shown[me].h)*(mode==='menu'?0:9)),now/1000);if(bigT&&now>bigT){$('big').textContent='';bigT=0}
 if(mode!=='menu')hud(now);const nearStart=Math.min(race.me.s,T.L-race.me.s);sound.frame(race.me,dt,{quiet:mode!=='race',crowd:mode==='pause'?0:clamp(1-nearStart/70,0,1),sea:pick.track==='coast'&&mode!=='pause'?1:0});
 if(mode==='race'&&race.phase==='done'&&now-finishAt>3400)result();
 cpu=cpu*.95+(performance.now()-t1)*.05;if(!skip||drawn++%skip===0){renderer.toneMappingExposure=world.exposure;if(tier&&!plain){post.ao=tier>1&&!lean;post.render(scene,cam,{exposure:world.exposure*(world.night?1.45:1.9),night:world.night,time:now/1000,blur:calm||mode!=='race'&&!(mode==='result'&&replay.on)?0:Math.min(2.4,.55/60/Math.max(.004,raw))})}else renderer.render(scene,cam);if(inset)aheadView(shown[me])}
 // when frames take too long the picture gets a little coarser, and sharper again once there is room
 if(mode==='race'&&raw<.2&&!testing){slow=raw>1/42?slow+1:Math.max(0,slow-.5);fast=raw<1/57?fast+1:0;if(slow>45&&tier>1&&!lean){lean=true;slow=0}else if(slow>45&&quality<=.75&&tier&&!plain){plain=true;slow=0}else if(slow>45&&quality>.65){quality=Math.max(.65,quality*.82);slow=0;fast=0;size();top_=quality*1.15}else if(fast>900&&quality<Math.min(top_,devicePixelRatio)){quality=Math.min(top_,quality*1.1);fast=0;size()}}}
let plain=false,lean=false,top_=quality,auto=null,skip=0,drawn=0,cpu=0,testing=false,fix=null;   // skip: the tests run on a computer without a graphics card and draw only some of the frames

// ---- boot, and keep a running race when the page is replaced by a newer version
window.claude?.hot?.snapshot?.(()=>race&&mode==='race'&&race.phase==='race'?{pick,race:race.save()}:{pick});
async function boot(data){try{if(data?.pick)Object.assign(pick,data.pick);folk=getJSON('./people.json?v=12290548');const logos=getJSON('./logos.json?v=12290548'),models=await getJSON('./models.json?v=12290548',n=>{$('bar').style.width=Math.min(80,n/1.15e6*80)+'%'});$('lt').textContent='正在鋪路';peloton=new Peloton(scene,models,6,await logos,renderer);await Promise.race([document.fonts?.load('500 46px "Noto Sans TC"',NAMES.join('')),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});fx=new Extras(scene,NAMES.slice(1));await peloton.paint(pick.prod);garage=new Garage(renderer,$('view'),models,await logos,touch||tier<1);garage.onhand=()=>markView();await garage.paint(pick.prod);$('bar').style.width='100%';open('garage');setTrack(pick.track).then(()=>{if(data?.race){race.load(data.race);prev=race.riders.map(snap);open('pause')}}).catch(fail);Promise.all([getJSON('./garage.json?v=12290548'),getJSON('./surface.json?v=12290548')]).then(([j,k])=>garage.finer(j,k)).catch(e=>console.warn('finer model',e));last=performance.now();requestAnimationFrame(frame);$('load').classList.add('gone');setTimeout(()=>$('load').hidden=true,800)}catch(e){fail(e)}}
const hot=window.claude?.hot;hot?.ready?hot.ready(boot):boot(hot?.data);
// for the automatic tests
window.__ride={set fix(f){fix=f},get garage(){return garage},set peek(v){peek=v},set skip(n){skip=n;testing=true},get cpu(){return cpu},setQuality(q){quality=top_=q;size()},get race(){return race},get mode(){return mode},get quality(){return quality},renderer,cam,start,open,set auto(f){auto=f},set view(v){view=v},pick,key};
