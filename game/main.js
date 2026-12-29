// The game itself: menu, keys and touch, camera, display, and the loop that ties the race rules to the picture.
import * as THREE from 'three';
import {TRACKS,Track,wrap} from './track.js?v=12290305';
import {Race,LEVELS} from './physics.js?v=12290305';
import {Peloton} from './riders.js?v=12290305';
import {buildWorld} from './world.js?v=12290305';
import {PRODS} from './paint.js?v=12290305';
import {Sound} from './audio.js?v=12290305';
const $=id=>document.getElementById(id),store={get(k,d){try{return JSON.parse(localStorage.getItem('ride-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ride-'+k,JSON.stringify(v))}catch{}}};
const NAMES=['','阿嵐','小石','橘子','青山','晚風'];
const SW={mountain:'linear-gradient(#8fb9e6 30%,#7f9a8c 45%,#5f7d3e 62%,#4b4d50 64%)',coast:'linear-gradient(#a9c8ea 38%,#1f7f93 40%,#2f9aa3 62%,#dcc39a 66%)',city:'linear-gradient(#1b2850 35%,#c98f4c 48%,#2b2f45 58%,#14182a)'};
const touch=matchMedia('(pointer:coarse)').matches||new URLSearchParams(location.search).has('touch'),low=touch;document.documentElement.classList.toggle('touch',touch);
const OPEN=['mountain','coast','city'];           // circuits that can be ridden
const pick={track:'mountain',prod:'day',level:'mid',laps:2,...store.get('pick',{})};if(!OPEN.includes(pick.track))pick.track='mountain';if(!PRODS[pick.prod])pick.prod='day';if(!LEVELS[pick.level])pick.level='mid';if(![1,2,3].includes(pick.laps))pick.laps=2;
const fmt=(t,d=1)=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(d).padStart(3+d,'0')};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),angle=(a,b,t)=>{let d=b-a;d=Math.atan2(Math.sin(d),Math.cos(d));return a+d*t};

// ---- picture
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}catch{$('lt').textContent='這個瀏覽器沒有開啟 3D 功能（WebGL），所以不能玩。';throw new Error('no webgl')}
renderer.toneMapping=THREE.NeutralToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.12,2500),sound=new Sound();
let quality=Math.min(devicePixelRatio||1,touch?1.6:1.75),world=null,peloton=null,race=null,mode='load',view=store.get('view',0)%3,panel=0;
function size(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(quality);renderer.setSize(w,h,false);cam.aspect=w/h;const r=$('menu').getBoundingClientRect();
 // while the menu is open the bike sits in the part of the screen that the menu leaves free
 if(mode==='menu'&&r.width){const tall=r.top>10;tall?cam.setViewOffset(w,h,0,Math.round((h-r.top)/2),w,h):cam.setViewOffset(w,h,-Math.round(r.right/2),0,w,h)}else cam.clearViewOffset();cam.updateProjectionMatrix()}
addEventListener('resize',size);
async function getJSON(url,onto){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);if(!r.body||!onto)return r.json();const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;onto(n)}return JSON.parse(await new Blob(parts).text())}
let wanting=0;
async function setTrack(k){const my=++wanting;$('go').disabled=true;$('go').textContent='正在鋪路';await new Promise(r=>setTimeout(r,30));const w=await buildWorld(new Track(k),{renderer,url:`./scene-${k}.json?v=12290305`,low});if(my!==wanting){w.dispose();return}
 world?.dispose();world=w;scene.add(w.group);scene.environment=w.env;scene.environmentIntensity=w.envI;scene.fog=w.fog;renderer.toneMappingExposure=w.exposure;mapBase=null;newRace();$('go').disabled=false;$('go').textContent='開始比賽'}
function newRace(){race=new Race(pick.track,{laps:pick.laps,level:pick.level,seed:Date.now()%1e6});prev=race.riders.map(snap);camYaw=race.me.h;lastRank=race.rank();showLap()}

// ---- menu
const seg=(id,items,key,cb)=>{const el=$(id);el.innerHTML=items.map(([v,t,s,sw,off])=>`<button type="button" data-v="${v}" ${off?'disabled':''}>${sw?`<i style="background:${sw}"></i>`:''}${t}${s?`<small>${s}</small>`:''}</button>`).join('');const mark=()=>{for(const b of el.children)b.setAttribute('aria-pressed',b.dataset.v===String(pick[key]))};mark();
 el.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const v=key==='laps'?+b.dataset.v:b.dataset.v;if(pick[key]===v)return;pick[key]=v;mark();store.set('pick',pick);best();cb?.(v)}};
seg('o-track',Object.entries(TRACKS).map(([k,t])=>[k,t.name,OPEN.includes(k)?(new Track(k).L/1000).toFixed(1)+' 公里':'製作中',SW[k],!OPEN.includes(k)]),'track',k=>setTrack(k).catch(fail));
seg('o-prod',Object.entries(PRODS).map(([k,p])=>[k,p[0],'',p[1]]),'prod',k=>peloton?.paint(k));
seg('o-level',Object.entries(LEVELS).map(([k,l])=>[k,l.name]),'level',()=>world&&newRace());
seg('o-laps',[1,2,3].map(n=>[n,n+' 圈']),'laps',()=>world&&newRace());
const recKey=()=>`best-${pick.track}`;
function best(){const r=store.get(recKey(),{}),tot=r['t'+pick.laps];$('best').innerHTML=r.lap?`最佳單圈 <b>${fmt(r.lap,2)}</b>${tot?`　${pick.laps} 圈最佳 <b>${fmt(tot,2)}</b>`:''}`:'這條賽道還沒有成績。'}best();
function fail(e){console.error(e);$('load').hidden=false;$('lt').textContent='沒有載入成功，請重新整理頁面。'}
function open(m){mode=m;$('menu').hidden=m!=='menu';$('hud').hidden=m==='menu'||m==='load';$('pad').hidden=!(touch&&m==='race');$('pause').hidden=m!=='pause';$('res').hidden=m!=='result';for(const k in key)key[k]=0;for(const b of $('pad').children)b.classList.remove('on');size();if(m==='menu')best()}
function start(){if(!world||mode==='load')return;sound.wake();newRace();open('race');race.start();say();$('view').focus({preventScroll:true})}
function toMenu(){newRace();open('menu');$('go').focus({preventScroll:true})}
$('go').onclick=start;$('p-on').onclick=()=>{open('race');$('view').focus()};$('p-re').onclick=$('r-re').onclick=start;$('p-menu').onclick=$('r-menu').onclick=toMenu;
const pause=()=>{if(mode==='race'&&race.phase!=='done')open('pause')},nextView=()=>{view=(view+1)%3;store.set('view',view);say(['後方視角','貼地視角','第一人稱'][view],1200)},mute=()=>{const on=sound.toggle();$('b-snd').textContent=on?'聲音':'靜音';say(on?'聲音打開了':'聲音關掉了',1200)};
$('b-pause').onclick=pause;$('b-view').onclick=nextView;$('b-snd').onclick=mute;$('b-snd').textContent=sound.on?'聲音':'靜音';

// ---- keys and touch
const key={left:0,right:0,gas:0,brake:0,sprint:0},MAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',Space:'sprint',ShiftLeft:'sprint',ShiftRight:'sprint'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=MAP[e.code];if(mode==='race'){if(k){key[k]=1;e.preventDefault();return}if(e.repeat)return;if(e.code==='KeyR'){e.preventDefault();start()}else if(e.code==='KeyC')nextView();else if(e.code==='KeyM')mute();else if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();pause()}return}
 if(e.repeat)return;if(mode==='pause'){if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();open('race')}else if(e.code==='KeyR')start()}else if(mode==='result'&&e.code==='KeyR')start()});
addEventListener('keyup',e=>{const k=MAP[e.code];if(k){key[k]=0;if(mode==='race')e.preventDefault()}});
addEventListener('blur',()=>{for(const k in key)key[k]=0;pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
for(const[id,k]of[['tl','left'],['tr','right'],['tb','brake'],['ts','sprint']]){const b=$(id),set=v=>e=>{e.preventDefault();key[k]=v;b.classList.toggle('on',!!v);if(v)try{b.setPointerCapture(e.pointerId)}catch{}};b.addEventListener('pointerdown',set(1));for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,set(0));b.addEventListener('contextmenu',e=>e.preventDefault())}
addEventListener('pointerdown',()=>sound.wake());document.addEventListener('gesturestart',e=>e.preventDefault());

// ---- display
let sayT=0;function say(t,ms=0,warn){const el=$('say');el.hidden=!t;if(t)el.textContent=t;el.classList.toggle('warn',!!warn);sayT=ms?performance.now()+ms:0}
const put=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
let mapBase=null,lastRank=0,wrong=0;
function drawMap(){const c=$('map'),x=c.getContext('2d'),T=race.track,W=c.width;if(!mapBase){let a=1e9,b=-1e9,d=1e9,f=-1e9;for(let i=0;i<T.n;i++){a=Math.min(a,T.x[i]);b=Math.max(b,T.x[i]);d=Math.min(d,T.z[i]);f=Math.max(f,T.z[i])}const s=(W-44)/Math.max(b-a,f-d);mapBase={s,ox:W/2-(a+b)/2*s,oz:W/2-(d+f)/2*s,p:new Path2D()};for(let i=0;i<=T.n;i+=3){const k=i%T.n;mapBase.p[i?'lineTo':'moveTo'](T.x[k]*s+mapBase.ox,T.z[k]*s+mapBase.oz)}mapBase.p.closePath()}
 const{s,ox,oz,p}=mapBase;x.clearRect(0,0,W,W);x.lineJoin='round';x.lineWidth=17;x.strokeStyle='rgba(6,12,28,.6)';x.stroke(p);x.lineWidth=8;x.strokeStyle='#fff';x.stroke(p);const X=T.x[0]*s+ox,Z=T.z[0]*s+oz;x.lineWidth=6;x.strokeStyle='#1257ff';x.beginPath();x.moveTo(X-T.tz[0]*13,Z+T.tx[0]*13);x.lineTo(X+T.tz[0]*13,Z-T.tx[0]*13);x.stroke();
 for(const r of[...race.riders].reverse().sort((a,b)=>(a.player?1:0)-(b.player?1:0))){x.beginPath();x.arc(r.x*s+ox,r.z*s+oz,r.player?13:8,0,7);x.fillStyle=r.player?'#ffc21a':'#e8452c';x.fill();x.lineWidth=3;x.strokeStyle='#0b1220';x.stroke()}}
function showLap(){put('lap',Math.min(race.laps,race.me.laps.length+1)+'/'+race.laps);put('of','/'+race.riders.length)}
function hud(now){const p=race.me;put('kmh',String(Math.round(p.v*3.6)));put('time',fmt(race.clock));const rk=race.rank();put('rank',String(rk));put('lapt',race.phase==='race'&&p.laps.length?`這圈 ${fmt(race.clock-p.lapStart)}`:'');
 if(rk<lastRank&&race.phase==='race')sound.event({type:'pass'});lastRank=rk;const pw=$('power');pw.firstElementChild.style.transform=`scaleX(${p.power.toFixed(3)})`;pw.classList.toggle('tired',!!p.tired);put('pw',p.tired?'沒力了，先喘一下':p.draft>.4?'跟車省力中':'體力');
 // going the wrong way for more than a second
 const T=race.track,i=p.i,back=Math.cos(p.h)*T.tx[i]+Math.sin(p.h)*T.tz[i]<-.3&&p.v>1&&race.phase==='race';wrong=back?wrong+1:0;if(wrong>50){if(wrong===51)say('方向反了',0,true)}else if($('say').classList.contains('warn'))say();if(sayT&&now>sayT)say();drawMap()}
let bigT=0;function big(t){$('big').textContent=t;bigT=performance.now()+900}
function events(){for(const e of race.events){sound.event(e);if(e.type==='beep')big(e.n);if(e.type==='go')big('GO');if(e.type==='hit')shake=Math.min(1,shake+.25+e.power*.8);if(e.type==='bump')shake=Math.min(1,shake+.2);if(e.type==='lap'){showLap();const last=race.me.laps.length===race.laps-1;say(`第 ${e.n} 圈 ${fmt(e.time,2)}${last?'　最後一圈':''}`,2600)}if(e.type==='finish'){finishAt=performance.now();big(e.rank===1?'第一名':`第 ${e.rank} 名`);record()}}race.events.length=0}
let finishAt=0,news=[];
function record(){const p=race.me,r=store.get(recKey(),{}),lap=Math.min(...p.laps),k='t'+race.laps;news=[];if(!r.lap||lap<r.lap){r.lap=lap;news.push('lap')}if(!r[k]||p.done<r[k]){r[k]=p.done;news.push('total')}store.set(recKey(),r)}
function result(){const p=race.me,rank=race.rank();$('r-title').textContent=rank===1?'你贏了':`第 ${rank} 名`;$('r-sum').innerHTML=`<div>總時間${news.includes('total')?'，新紀錄':''}<span class="n">${fmt(p.done,2)}</span></div><div>最快單圈${news.includes('lap')?'，新紀錄':''}<span class="n">${fmt(Math.min(...p.laps),2)}</span></div>`;
 $('r-list').innerHTML=race.order().map((r,i)=>`<li class="${r.player?'me':''}"><span class="n">${i+1}</span><span>${r.player?'你':NAMES[r.name]}</span><span class="n">${r.done?(r.player?fmt(r.done,2):(r.done>=p.done?'+':'−')+Math.abs(r.done-p.done).toFixed(1)):'還在騎'}</span></li>`).join('');open('result')}

// ---- camera
let camYaw=0,shake=0,camPos=new THREE.Vector3(),look=new THREE.Vector3(),fov=62,roll=0;const tmp=new THREE.Vector3();
function camera(r,dt,now){const fx=Math.cos(r.h),fz=Math.sin(r.h);if(mode==='menu'){const a=now*.00016+.6,d=innerWidth<innerHeight?4.6:3.5;cam.position.set(r.x+Math.cos(a)*d,r.y+1.15+.25*Math.sin(now*.0002),r.z+Math.sin(a)*d);look.set(r.x,r.y+.78,r.z);cam.fov=innerWidth<innerHeight?44:40;cam.up.set(0,1,0);cam.lookAt(look);cam.updateProjectionMatrix();return}
 const sp=clamp(r.v/20,0,1.25);camYaw=angle(camYaw,r.h,1-Math.exp(-dt*(view===2?30:5.2)));const cx=Math.cos(camYaw),cz=Math.sin(camYaw),end=race.phase==='done'?clamp((now-finishAt)/2600,0,1):0;let want=[66,70,78][view]+sp*[15,19,12][view]+(r.sprint>.5?4:0);
 if(view===2&&!end){const hx=.36,hy=1.43;const s=Math.sin(r.lean);tmp.set(r.x+fx*hx-fz*s*hy,r.y+hy*Math.cos(r.lean)+fx*0,r.z+fz*hx+fx*s*hy);cam.position.copy(tmp);look.set(r.x+fx*12,r.y+.75+(r.grade||0)*12,r.z+fz*12);roll=lerp(roll,r.lean*.55,1-Math.exp(-dt*9))}
 else{const back=(view===1?2.9:4.1)+sp*.55,up=(view===1?.78:1.95);let ox=cx,oz=cz;if(end){const a=camYaw+end*end*(3-2*end)*2.5;ox=Math.cos(a);oz=Math.sin(a)}cam.position.set(r.x-ox*back,r.y+up-(r.grade||0)*back,r.z-oz*back);const g=world.ground(cam.position.x,cam.position.z)+.5;if(cam.position.y<g)cam.position.y=g;const ah=end?1:lerp(5,8,sp);look.set(r.x+cx*ah*(1-end),r.y+(view===1?.95:1.05)+(r.grade||0)*ah,r.z+cz*ah*(1-end));roll=lerp(roll,r.lean*.16*(1-end),1-Math.exp(-dt*5));if(end)want=52}
 shake*=Math.exp(-dt*6);if(shake>.01){cam.position.y+=Math.sin(now*.09)*.05*shake;cam.position.x+=Math.sin(now*.071)*.05*shake}
 fov=lerp(fov,innerWidth<innerHeight?want+8:want,1-Math.exp(-dt*4));cam.fov=fov;cam.up.set(-Math.sin(camYaw)*Math.sin(roll),Math.cos(roll),Math.cos(camYaw)*Math.sin(roll));cam.lookAt(look);cam.updateProjectionMatrix()}

// ---- loop: rules run in fixed steps of 1/120 s, the picture shows the point in between
const FIX=1/120,snap=r=>({x:r.x,y:r.y,z:r.z,h:r.h,lean:r.lean,crank:r.crank,wheel:r.wheel,steer:r.steer});let prev=[],acc=0,last=0,slow=0,fast=0;const shown=Array.from({length:6},()=>({}));
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000,t1=performance.now();last=now;if(!race||!world||document.hidden)return;const dt=Math.min(.1,raw);
 if(mode==='race'||mode==='result'){acc+=dt;const inp={...key};if(touch)inp.gas=key.brake?0:1;let i=0;while(acc>=FIX&&i++<14){prev=race.riders.map(snap);race.step(FIX,auto?auto(race):inp);acc-=FIX}if(i>=14)acc=0;events()}
 const t=clamp(acc/FIX,0,1),T=race.track;race.riders.forEach((r,i)=>{const a=prev[i],o=shown[i];r.name??=i<race.riders.indexOf(race.me)?i+1:i;for(const k of['x','y','z','lean','crank','wheel','steer'])o[k]=lerp(a[k],r[k],t);o.h=angle(a.h,r.h,t);o.v=r.v;o.sprint=r.sprint;o.pedal=r.pedal;o.barAngle=o.steer*lerp(.34,.05,clamp(r.v/9,0,1));const g=T.at(r.s,0);o.grade=g.g*(Math.cos(r.h)*g.tx+Math.sin(r.h)*g.tz);o.lean=o.lean+g.bank*.6;const tk=r.v>16&&!r.pedal||r.v>18.5&&r.sprint<.5?1:0;r.tk=lerp(r.tk||0,tk,1-Math.exp(-dt*3));o.tuck=r.tk;o.look=clamp((r.player?r.yaw||0:0)*.35,-.5,.5)});
 const me=race.riders.indexOf(race.me),list=[shown[me],...shown.filter((_,i)=>i!==me&&i<race.riders.length)];peloton.update(list,dt,now/1000);peloton.firstPerson(view===2&&mode!=='menu'&&!(race.phase==='done'));camera(shown[me],dt,now);
 world.tick(cam,tmp.set(shown[me].x+Math.cos(shown[me].h)*(mode==='menu'?0:9),shown[me].y,shown[me].z+Math.sin(shown[me].h)*(mode==='menu'?0:9)),now/1000);if(bigT&&now>bigT){$('big').textContent='';bigT=0}
 if(mode!=='menu')hud(now);const nearStart=Math.min(race.me.s,T.L-race.me.s);sound.frame(race.me,dt,{quiet:mode!=='race',crowd:mode==='pause'?0:clamp(1-nearStart/70,0,1),sea:pick.track==='coast'&&mode!=='pause'?1:0});
 if(mode==='race'&&race.phase==='done'&&now-finishAt>3400)result();
 cpu=cpu*.95+(performance.now()-t1)*.05;if(!skip||drawn++%skip===0)renderer.render(scene,cam);
 // when frames take too long the picture gets a little coarser, and sharper again once there is room
 if(mode==='race'&&raw<.2){slow=raw>1/42?slow+1:Math.max(0,slow-.5);fast=raw<1/57?fast+1:0;if(slow>45&&quality>.65){quality=Math.max(.65,quality*.82);slow=0;fast=0;size();top_=quality*1.15}else if(fast>900&&quality<Math.min(top_,devicePixelRatio)){quality=Math.min(top_,quality*1.1);fast=0;size()}}}
let top_=quality,auto=null,skip=0,drawn=0,cpu=0;   // skip: the tests run on a computer without a graphics card and draw only some of the frames

// ---- boot, and keep a running race when the page is replaced by a newer version
window.claude?.hot?.snapshot?.(()=>race&&mode==='race'&&race.phase==='race'?{pick,race:race.save()}:{pick});
async function boot(data){try{if(data?.pick)Object.assign(pick,data.pick);const logos=getJSON('./logos.json?v=12290305'),models=await getJSON('./models.json?v=12290305',n=>{$('bar').style.width=Math.min(80,n/2.3e6*80)+'%'});$('lt').textContent='正在鋪路';peloton=new Peloton(scene,models,6,await logos,renderer);await peloton.paint(pick.prod);await setTrack(pick.track);$('bar').style.width='100%';open('menu');if(data?.race){race.load(data.race);prev=race.riders.map(snap);open('pause')}last=performance.now();requestAnimationFrame(frame);$('load').hidden=true;$('go').focus({preventScroll:true})}catch(e){fail(e)}}
const hot=window.claude?.hot;hot?.ready?hot.ready(boot):boot(hot?.data);
// for the automatic tests
window.__ride={set skip(n){skip=n},get cpu(){return cpu},setQuality(q){quality=top_=q;size()},get race(){return race},get mode(){return mode},get quality(){return quality},renderer,cam,start,open,set auto(f){auto=f},set view(v){view=v},pick,key};
