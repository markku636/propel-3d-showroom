// Riding together: a room of up to six browsers over WebRTC. The browser that opened the room is the hub: everyone else connects to it and it passes the messages on.
// Only the first handshake goes through a public PeerJS server (0.peerjs.com); the room code is part of the name under which the hub can be found there.
// When the hub goes away, the rider who has been in the room longest becomes the new hub under the next name, and the others move over while they keep riding.
// Everything that arrives comes from someone else's browser, so it is checked here before the game sees it.
import {tr,later} from './i18n.js?v=01021424';
export const MAX=6,PROTO=3;
export const TIME={beat:2000,silent:10000,hold:25000,broker:15000,dial:10000,redial:7000,second:1500,turn:9000,search:40000,load:45000,find:90000,again:1500};   // ms; the tests shorten these
// kind 'play': everyone on keys, touch or a game controller. kind 'watt': only riders with a real power source ride. It is chosen when the room is opened and stays
const PRE='ride3-',ABC='23456789abcdefghjkmnpqrstuvwxyz',NAMES=4;   // names a room can move through: code, code-1, code-2, code-3
// Addresses are found with these two; there is no relay server, so some pairs of networks cannot reach each other
const NET={config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]}};
const now=()=>performance.now(),wait=ms=>new Promise(r=>setTimeout(r,ms)),num=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)?Math.min(b,Math.max(a,x)):a,int=(x,a,b)=>Math.round(num(x,a,b));

// a time limit in steps: a page that is busy building the road for some seconds must not take an answer that is already waiting for silence
const limit=(ms,f)=>{const step=Math.min(250,ms/8);let n=0;const t=setInterval(()=>{if(++n>=ms/step){clearInterval(t);f()}},step);return()=>clearInterval(t)};

// ---- checking what others send
// who gave no name. Two riders may read different languages, so a Chinese page's word for it is turned here
export const NOBODY=tr('車友');
export const cleanName=s=>[...String(s??'').slice(0,200).replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`]/gu,'').trim()].slice(0,8).join('').trim().replace(/^車友(?=\d*$)/,()=>NOBODY)||NOBODY;
export const cleanCode=s=>{const t=String(s??'').trim(),m=/[?&]room=([^&#]+)/.exec(t);return(m?m[1]:t).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,6)};
// long routes came on 2026-12-30. A page from before does not know them and would build another road, so it is asked to reload before it can ride one
const long=o=>/L$/.test(o?.track??''),/* r tells which roads a page knows: 0 only the short ones, 1 the first three long ones, 2 the blue road too, 3 the Yangjin road, 4 the north coast */ROADS=4,needs=o=>({blueL:2,yangjinL:3,northL:4})[o?.track]??(long(o)?1:0);
export const cleanSet=o=>({track:['mountain','coast','city','mountainL','coastL','cityL','blueL','yangjinL','northL'].includes(o?.track)?o.track:'mountain',dir:o?.dir==='b'?'b':'a',light:o?.light==='dusk'?'dusk':'day',level:['easy','mid','hard'].includes(o?.level)?o.level:'mid',laps:[1,2,3].includes(o?.laps)?o.laps:2,ride:o?.ride==='group'?'group':'race',kind:o?.kind==='watt'?'watt':'play',...(o?.open===true?{open:true}:{})});   // open: the host has put the room on the public list
export const cleanLook=s=>typeof s==='string'&&/^[\w:.-]{1,32}$/.test(s)?s:'';   // bike and finish, or the rider's outfit (kit), as one short code; the game decides what an unknown one looks like. A page of before 2026-12-30 sends no kit, and leaves it out when it is the hub. suit: the same outfit in the newer form (r3), which pages of before 2026-12-31 neither read nor pass on
const cleanKey=s=>typeof s==='string'&&/^[0-9a-f]{0,16}$/.test(s)?s:'',cleanOne=p=>({id:int(p?.id,0,1e6),name:cleanName(p?.name),watt:!!p?.watt,look:cleanLook(p?.look),kit:cleanLook(p?.kit),suit:cleanLook(p?.suit),r:int(p?.r,0,99),busy:!!p?.busy,host:!!p?.host,away:!!p?.away,seat:!!p?.seat,ok:!!p?.ok,wins:int(p?.wins,0,99),k:cleanKey(p?.k)});
const cleanList=a=>(Array.isArray(a)?a:[]).slice(0,MAX).map(cleanOne);
const cleanSeat=p=>{const{id,name,watt,look,kit,suit,k}=cleanOne(p);return{id,name,watt,look,kit,suit,k}};
// one rider at one moment: race clock, distance, side, speed, angle to the road, lean, bars, pedalling and sprinting, cadence, watts, watts per kilo (a rider sends one of the last two, or neither)
const LIM=[[0,1e5],[-1e3,1e5],[-12,12],[0,30],[-3.2,3.2],[-1.3,1.3],[-1,1],[0,3],[0,250],[0,2500],[0,30]];
export const cleanState=a=>Array.isArray(a)&&a.length===LIM.length&&a.every(Number.isFinite)?a.map((v,i)=>Math.min(LIM[i][1],Math.max(LIM[i][0],v))):null;
// what a rider did on the way, for the prizes at the end
const cleanTally=a=>Array.from({length:9},(_,i)=>num(a?.[i],0,1e5));
// a message about a rider in race n; null when it is not one that the game knows
export function clean(m,id=int(m?.id,0,1e6)){const n=int(m?.n,0,1e6);switch(m?.t){
 case's':{const a=cleanState(m.a);return a&&{t:'s',n,id,a}}
 case'fin':return{t:'fin',n,id,time:num(m.time,1,1e5),tally:cleanTally(m.tally)};
 case'sprint':case'shout':return{t:m.t,n,id,k:int(m.k,0,9),time:num(m.time,0,1e5)};
 // ran into a rider: whom, how (0 a wheel, 1 the side) and how hard
 case'hit':return{t:'hit',n,id,by:m.by?1:0,who:int(m.who,0,1e6),k:int(m.k,0,1),p:num(m.p,0,1)};
 case'out':return{t:'out',n,id};case'away':return{t:'away',n,id};case'in':return{t:'in',n,id:int(m.who?.id,0,1e6),who:cleanSeat(m.who)}}
 return null}
// a rider's secret stays in the own browser and goes only to the hub; the room list carries a fingerprint, so a new hub can tell who is who
const mark=async key=>{if(!key||!globalThis.crypto?.subtle)return'';const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ride'+String(key).slice(0,64)));return Array.from(new Uint8Array(d).slice(0,8),b=>b.toString(16).padStart(2,'0')).join('')};

let lib=null;const load=()=>globalThis.Peer?Promise.resolve():lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='./vendor/peerjs.min.js?v=155';s.onload=ok;s.onerror=()=>{lib=null;s.remove();no(new Error('network'))};document.head.append(s)});
// the room was not found: the code may be wrong, but a phone that has just switched to another app to send the link cannot answer either
const SEEK=tr('還沒找到這個房間，會繼續試。請確認房號，也請房主把遊戲留在畫面上。');
const WHY={'peer-unavailable':tr('找不到這個房間。請確認房號，或請朋友重新開一間。'),'browser-incompatible':tr('這個瀏覽器不支援多人連線。'),network:tr('連不上配對服務，請檢查網路後再試一次。'),'server-error':tr('配對服務暫時沒有回應，請稍後再試。'),far:tr('找到房間了，但是連不過去。可能是其中一方的網路擋住直接連線，換個網路或改用手機熱點再試。')};

export class Room{
 // on: {change(), load(race, late), go(n, seconds since the start), state(n,id,values), fin(n,id,time,tally), shout(n,id,which), hit(n,id,{by,who,k,p}), sprint(n,id,point,time), out(n,id), away(n,id), in(n,id,who), news(text), closed(text)}
 constructor(on){this.on=on;this.run=0;this.reset()}
 reset(){this.run++;clearInterval(this.beat);clearTimeout(this.late);for(const t of this.holds?.values()??[])clearTimeout(t);Object.assign(this,{state:'off',was:0,host:false,code:'',gen:0,id:-1,players:[],set:null,peer:null,hub:null,links:new Map(),holds:new Map(),error:'',note:'',won:0,rtt:0,opening:0});this.forget()}
 forget(n=0,race=null){Object.assign(this,{n,race,riding:false,began:0,ready:null,last:new Map(),log:[],own:[]})}
 get in(){return this.state==='on'||this.state==='lost'}
 get me(){return this.players.find(p=>p.id===this.id)}
 get clock(){return this.began?(now()-this.began)/1000:-1}          // seconds since the countdown began
 name(g){return PRE+this.code+(g?'-'+g:'')}
 fail(text){const was=this.in;this.leave(true);this.error=text;if(was)this.on.closed(text);this.on.change()}
 // soft: the page is closing or the line broke, so the place in the race is kept for a while
 leave(soft=false){const p=this.peer;if(this.hub?.open)this.hub.send({t:'bye',soft});if(this.host)this.tell({t:'end',soft});this.reset();if(p)setTimeout(()=>p.destroy(),200)}

 // ---- finding each other
 async dial(id){await load();return new Promise((ok,no)=>{const p=new globalThis.Peer(id,{...NET,...globalThis.__peer});let done=false;const end=why=>{if(done)return;done=true;stop();p.destroy();no(new Error(why))},stop=limit(TIME.broker,()=>end('network'));
  p.on('open',()=>{if(done)return;done=true;stop();ok(p)});p.on('error',e=>end(e.type));p.on('disconnected',()=>this.again(p,0))})}
 // riders who are connected stay so without the server, but new ones need it
 again(p,k){if(p!==this.peer||p.destroyed)return;setTimeout(()=>{if(p!==this.peer||p.destroyed||!p.disconnected)return;try{p.reconnect()}catch{}setTimeout(()=>{if(p.disconnected)this.again(p,k+1)},4000)},Math.min(30000,1000*2**k))}
 async open(mine,set){this.leave();const run=this.run;Object.assign(this,{state:'wait',host:true,set:cleanSet({...set,open:false}),mine});this.on.change();const k=await mark(mine.key);
  for(let i=0;i<3;i++){const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>ABC[b%ABC.length]).join('');let p;try{p=await this.dial(PRE+code)}catch(e){if(run!==this.run)return;if(e.message==='unavailable-id')continue;return this.fail(WHY[e.message]||WHY.network)}
   if(run!==this.run){p.destroy();return}this.code=code;this.id=0;this.players=[{id:0,name:cleanName(mine.name),watt:!!mine.watt,look:cleanLook(mine.look),kit:cleanLook(mine.kit),suit:cleanLook(mine.suit),r:ROADS,busy:false,host:true,away:false,k}];return this.serve(p)}
  if(run===this.run)this.fail(WHY['server-error'])}
 async join(code,mine,n=0){this.leave();const run=this.run;code=cleanCode(code);if(code.length!==6){this.error=tr('房號是六個英文字母或數字。');this.on.change();return}
  Object.assign(this,{state:'wait',code,mine});this.was=n;this.on.change();let p;try{p=await this.dial()}catch(e){if(run===this.run)this.fail(WHY[e.message]||WHY.network);return}
  if(run!==this.run){p.destroy();return}this.peer=p;// the server takes about five seconds to say that a name is not in use, so the later names are tried side by side
  for(const end=now()+TIME.find;;){const got=await Promise.all(Array.from({length:NAMES},async(_,g)=>{if(g)await wait(TIME.second);return run!==this.run||this.state!=='wait'?'':this.knock(p,g,TIME.dial)}));if(run!==this.run||this.state!=='wait')return;
  const far=got.flatMap((r,g)=>r==='silent'?[g]:[]);for(const g of far){const r=await this.knock(p,g,TIME.dial);if(run!==this.run||r==='in'||r==='no')return}   // a first attempt can get lost on the way
  if(far.length||now()>end)return this.fail(far.length?WHY.far:WHY['peer-unavailable']);
  if(!this.note){this.note=SEEK;this.on.change()}await wait(TIME.again);if(run!==this.run)return;if(p.disconnected||p.destroyed)try{p.destroy();p=await this.dial();if(run!==this.run){p.destroy();return}this.peer=p}catch{if(run!==this.run)return}}}
 // tries the hub under one name: 'in', 'gone' (nobody has that name), 'silent' (no way through) or 'no' (turned away)
 knock(p,g,ms){const run=this.run,to=this.name(g);return new Promise(ok=>{let c,done=false;const end=r=>{if(done)return;done=true;stop();p.off('error',err);if(r!=='in')c?.close();ok(r)},err=e=>{if(e.type==='peer-unavailable'&&String(e.message).endsWith(to))end('gone')},stop=limit(ms,()=>end('silent'));p.on('error',err);
  try{c=p.connect(to,{reliable:true,serialization:'json'})}catch{}if(!c)return end('silent');c.seen=now();
  c.on('open',()=>{this.quick(c,m=>this.hub===c&&this.told(m));c.send({t:'hello',v:PROTO,r:ROADS,name:this.mine.name,watt:!!this.mine.watt,look:this.mine.look||'',kit:this.mine.kit||'',suit:this.mine.suit||'',key:this.mine.key||'',n:this.riding?this.n:this.was||0,live:this.riding})});
  c.on('data',m=>{if(run!==this.run||!m||typeof m!=='object')return;c.seen=now();if(this.hub===c)return this.told(m);if(done)return;
   if(m.t==='hi'){if(this.hub)return end('silent');if(this.host){for(const l of this.links.values()){l.pid=null;l.close()}this.links.clear();this.host=false}if(this.peer!==p)this.peer?.destroy();this.peer=p;this.hub=c;this.gen=g;this.id=int(m.id,0,1e6);this.state='on';this.error=this.note='';this.was=0;this.pulse();for(const o of this.own)c.send(o);this.on.change();end('in')}
   else if(m.t==='no'){end('no');this.fail(tr(String(m.text).replace(/[<>&]/g,'').slice(0,60)))}});
  const shut=()=>{if(this.hub===c){this.hub=null;this.adrift()}else end('silent')};c.on('close',shut);c.on('error',shut)})}
 // a second lane for positions: a late one is worthless, so it is never sent twice and never holds up the next
 quick(c,f){try{const d=c.fast=c.peerConnection.createDataChannel('fast',{negotiated:true,id:200,ordered:false,maxRetransmits:0});d.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>400)return;c.seen=now();try{f(JSON.parse(e.data))}catch{}}}catch{}}
 dart(c,m){const d=c.fast;if(d?.readyState==='open'){if(d.bufferedAmount<2e4)d.send(JSON.stringify(m))}else if(c.open)c.send(m)}

 // ---- the hub is gone: look for it again, or for the next one, or become it
 async adrift(ended=false,gone=false){if(this.state!=='on'||this.host)return;const run=this.run,old=this.gen,next=(old+1)%NAMES,t0=now(),heirs=this.players.filter(p=>!p.host&&!p.away).map(p=>p.id).sort((a,b)=>a-b);let dead=ended?now():0,tries=0;this.state='lost';this.on.change();
  while(now()-t0<TIME.search){let p=this.peer;if(!p||p.destroyed||p.disconnected)try{p=await this.dial();if(run!==this.run){p.destroy();return}this.peer?.destroy();this.peer=p}catch{if(run!==this.run)return;await wait(1000);if(run!==this.run)return;continue}
   if(!dead){const r=await this.knock(p,old,TIME.redial);if(run!==this.run||r==='in'||r==='no')return;if(r==='gone'||++tries>1)dead=now()}
   if(dead){const i=heirs.indexOf(this.id);if(i>=0&&i<=(now()-dead)/TIME.turn&&await this.takeOver(next,run,gone))return;const r=await this.knock(p,next,TIME.redial);if(run!==this.run||r==='in'||r==='no')return;await wait(400);if(run!==this.run)return}}
  this.fail(tr('和大家的連線中斷了，重試幾次都沒有連上。'))}
 async takeOver(g,run,gone){let p;try{p=await this.dial(this.name(g))}catch{return run!==this.run}if(run!==this.run){p.destroy();return true}
  this.peer?.destroy();const was=this.players.find(p=>p.host);this.gen=g;this.set=cleanSet({...this.set,open:false});for(const q of this.players){q.host=q.id===this.id;if(q.host)q.r=ROADS;else{q.away=true;this.keep(q.id)}}this.serve(p);if(was&&gone)this.part(was.id,true);
  if(this.race&&!this.began){this.ready=new Set();this.late=setTimeout(()=>this.check(true),Math.min(TIME.load,TIME.redial*2))}this.on.news(tr('房主離開了，現在由你當房主'));return true}
 // the hub was asleep (a phone in a pocket) and the others may have moved on without it
 async regain(){const run=this.run;let p;try{p=await this.dial()}catch{return}if(run!==this.run||!this.host){p.destroy();return}if(await this.knock(p,(this.gen+1)%NAMES,TIME.redial)!=='in')p.destroy()}

 // the page of a hub was put away for a while (a phone that switched to another app): its line to the server may be dead without having said so. Riders keep their own lines
 wake(){const p=this.peer;if(!this.host||!this.in||!p||p.destroyed)return;if(!p.disconnected)try{p.disconnect()}catch{}else try{p.reconnect()}catch{}}

 // ---- hub
 serve(p){this.peer=p;this.host=true;this.hub=null;this.state='on';this.error='';p.on('connection',c=>this.guest(c));this.pulse();this.on.change()}
 guest(c){c.seen=c.fill=now();c.left=120;c.pid=null;const drop=()=>this.lost(c),hear=m=>{if(!this.host)return;const t=now();c.left=Math.min(120,c.left+(t-c.fill)*.06);c.fill=t;if(c.left<1)return;c.left--;c.seen=t;if(m&&typeof m==='object')this.hear(c,m)};   // at most 60 messages a second from one rider
  c.on('open',()=>this.quick(c,m=>c.pid!=null&&hear(m)));c.on('data',hear);c.on('close',drop);c.on('error',drop);setTimeout(()=>{if(c.pid==null)c.close()},TIME.dial*2)}
 async hello(c,m){const run=this.run,no=text=>{c.send({t:'no',text});setTimeout(()=>c.close(),400)};if(m.v!==PROTO)return no(later('版本不同，請大家都重新整理頁面。'));if((m.r||0)<Math.max(needs(this.set),needs(this.race?.set)))return no(later('這個房間選了長途賽道，請重新整理頁面再加入。'));const k=await mark(typeof m.key==='string'?m.key:'');if(run!==this.run||!this.host||!c.open)return;
  const seat=k&&this.race?.field.find(o=>o.k===k),same=!!seat&&m.n===this.n&&(!!m.live||!this.over(seat.id)&&this.may(m));let p=k&&this.players.find(o=>o.k===k);if(p?.host)return no(later('這個房間已經在你的另一個分頁開著。'));
  if(p){const o=this.links.get(p.id);if(o){o.pid=null;o.close()}}else{if(this.players.length>=MAX)return no(later('房間滿了，最多六個人。'));
   const name=seat?.name??this.unique(cleanName(m.name));p={id:seat?.id??this.fresh(),name,watt:false,look:'',kit:'',suit:'',busy:false,host:false,away:false,k};this.players.push(p)}
  this.free(p.id);p.away=false;p.watt=!!m.watt;p.look=cleanLook(m.look);p.kit=cleanLook(m.kit);p.suit=cleanLook(m.suit);p.r=int(m.r,0,99);c.pid=p.id;this.links.set(p.id,c);c.send({t:'hi',id:p.id});const riding=p.busy;p.busy=same;this.share();
  if(!same){if(riding)this.cast({t:'out',n:this.n,id:p.id});if(this.race)c.send({t:'load',watch:true,race:this.race,late:this.sofar()});return}
  if(m.live){this.cast({t:'in',n:this.n,id:p.id,who:cleanSeat(seat)},p.id);c.send({t:'log',n:this.n,log:this.log});if(this.began)c.send({t:'go',n:this.n,at:this.clock})}else this.enter(p.id)}
 // a trainer room takes only riders with real power, a long route only pages that know it
 knows(p){return(p.r||0)>=needs(this.set)}
 may(p){return(this.set.kind!=='watt'||!!p.watt)&&this.knows(p)}
 over(id){return this.log.some(o=>o.t==='fin'&&o.id===id)}
 sofar(){return{clock:this.clock,log:this.log,states:[...this.last]}}
 call(p,name){name=cleanName(name);if(name!==p.name){p.name='';p.name=this.unique(name)}}
 unique(name){let q=name;for(let i=2;this.players.some(p=>p.name===q);i++)q=[...name].slice(0,7).join('')+i;return q}
 fresh(){return Math.max(-1,...this.players.map(p=>p.id),...(this.race?.field??[]).map(p=>p.id))+1}
 lost(c,gone){const id=c.pid;if(id==null||this.links.get(id)!==c)return;c.pid=null;this.links.delete(id);c.close();this.part(id,gone)}
 // someone's line broke, or they left. In a race the place is kept for a while
 part(id,gone){const p=this.players.find(o=>o.id===id);if(!p)return;if(p.busy&&this.race&&!gone){p.away=true;this.cast({t:'away',n:this.n,id});this.keep(id)}else{this.free(id);this.players=this.players.filter(o=>o!==p);if(this.race?.field.some(o=>o.id===id))this.cast({t:'out',n:this.n,id})}this.share();this.check()}
 keep(id){this.free(id);this.holds.set(id,setTimeout(()=>this.part(id,true),TIME.hold))}
 free(id){clearTimeout(this.holds.get(id));this.holds.delete(id)}
 tell(m,but){const f=m.t==='s';for(const[id,c]of this.links)if(id!==but&&c.open)f?this.dart(c,m):c.send(m)}
 cast(m,but){this.tell(m,but);this.apply(m)}
 share(){const on=this.race&&this.began>0&&this.players.some(p=>p.busy);for(const p of this.players)p.seat=!!on&&!p.busy&&this.race.field.some(q=>q.id===p.id)&&!this.over(p.id);for(const p of this.players)p.ok=!!this.ready?.has(p.id);this.tell({t:'room',players:this.players,set:this.set,open:this.roomy?this.n:0,won:this.won});this.on.change()}
 hear(c,m){if(c.pid==null){if(m.t==='hello'&&!c.asked){c.asked=true;this.hello(c,m)}return}const id=c.pid,p=this.players.find(o=>o.id===id);if(!p)return;
  switch(m.t){case'ping':c.send({t:'pong',at:num(m.at,0,1e12)});break;case'bye':this.lost(c,!m.soft);break;case'me':if(typeof m.name==='string')this.call(p,m.name);p.watt=!!m.watt;p.look=cleanLook(m.look);p.kit=cleanLook(m.kit);p.suit=cleanLook(m.suit);this.share();break;
   case'ready':if(m.n===this.n&&this.ready){this.ready.add(id);this.share();this.check()}break;case'enter':if(m.n===this.n&&!p.busy)this.enter(id);break;
   case'back':if(p.busy&&m.n===this.n){p.busy=false;this.cast({t:'out',n:this.n,id});this.ready?.delete(id);this.share();this.check()}break;
   case'shout':if(now()-(c.shout||-1e9)<500)break;c.shout=now();   // falls through
   case'hit':if(m.t==='hit'){if(now()-(c.hit||-1e9)<400)break;c.hit=now()}   // falls through
   case's':case'fin':case'sprint':{const o=clean(m,id);if(o&&o.n===this.n&&this.race?.field.some(q=>q.id===id))this.cast(o,id)}}}
 // everyone in the room rides; in a trainer room, everyone with real power. The others keep a record of the race, in case one of them has to take over as hub
 begin(){if(!this.host||this.ready)return;for(const[id,c]of[...this.links])if(!this.knows(this.players.find(p=>p.id===id)))this.lost(c,true);   // their page looks for the room again and is then told to reload
  const f=this.players.filter(p=>!p.away&&this.may(p));if(!this.host||f.length<2||this.ready)return;for(const p of this.players)p.busy=f.includes(p);const race={n:this.n+1,seed:Math.random()*1e6|0,set:{...this.set},field:f.map(cleanSeat)};this.tell({t:'load',race});this.forget(race.n,race);this.ready=new Set();this.share();clearTimeout(this.late);this.late=setTimeout(()=>this.check(true),TIME.load);if(this.me.busy){this.riding=true;this.on.load(race,null)}}
 check(force){if(!this.host||!this.ready||!this.race)return;const here=this.race.field.filter(q=>this.players.some(p=>p.id===q.id&&p.busy&&!p.away));if(!force&&!here.every(q=>this.ready.has(q.id)))return;clearTimeout(this.late);this.ready=null;this.tell({t:'go',n:this.n});this.go(0)}
 go(late){this.began=now()-late*1000;this.on.go(this.n,late);if(this.host)this.share()}
 // into a race that is under way: back to the own place, or, on a group ride, as a new rider at the back
 enter(id){const p=this.players.find(o=>o.id===id),R=this.race;if(!p||!R||this.over(id)||!this.may(p))return;let seat=R.field.find(o=>o.id===id);if(!seat){if(!this.roomy)return;seat=cleanSeat(p);R.field.push(seat)}p.busy=true;this.cast({t:'in',n:this.n,id,who:seat},id);const late=this.sofar();if(id===this.id){this.riding=true;this.on.load(R,{clock:this.clock})}else this.links.get(id)?.send({t:'load',race:R,late});this.share()}
 get roomy(){if(!this.host)return this.opening>0;return!!this.race&&this.began>0&&this.race.set.ride==='group'&&this.race.field.length<MAX&&this.players.some(p=>p.busy)}

 // ---- guest
 told(m){if(m.t==='pong'){const r=now()-num(m.at,0,1e12);if(r>=0&&r<4000)this.rtt=this.rtt?Math.min(r,this.rtt*1.1):r}
  else if(m.t==='room'){const was=this.players.find(p=>p.host)?.id;this.players=cleanList(m.players);this.set=cleanSet(m.set);this.opening=int(m.open,0,1e6);this.won=int(m.won,0,1e6);const h=this.players.find(p=>p.host);if(was!==undefined&&h&&h.id!==was)this.on.news(tr`${h.name} 接手當房主`);this.on.change()}
  else if(m.t==='load'){const r=m.race,field=(Array.isArray(r?.field)?r.field:[]).slice(0,MAX).map(cleanSeat);const ride=!m.watch&&field.some(p=>p.id===this.id),race={n:int(r.n,1,1e6),seed:int(r.seed,0,1e6),set:cleanSet(r.set),field},l=m.late;if(m.watch&&this.riding&&race.n===this.n)return;this.forget(race.n,race);this.riding=ride;
   if(l){const clock=num(l.clock,-1,1e5);if(clock>=0)this.began=now()-clock*1000-this.rtt/2;for(const e of(Array.isArray(l.states)?l.states:[]).slice(0,MAX)){const a=cleanState(e?.[1]);if(a)this.last.set(int(e[0],0,1e6),a)}this.relog(l.log,true);if(ride)this.on.load(race,{clock:this.clock})}else if(ride)this.on.load(race,null)}
  else if(m.t==='go'&&m.n===this.n&&!this.began)this.go(num(m.at,0,1e5)+this.rtt/2000);   // at: how long the race is under way, for a rider who lost the hub before the start
  else if(m.t==='log'&&m.n===this.n)this.relog(m.log);
  else if(m.t==='end'){const c=this.hub;this.hub=null;c.close();this.adrift(true,!m.soft)}
  else{const o=clean(m);if(o&&o.n===this.n&&o.id!==this.id)this.apply(o)}}
 // what happened while this rider was away; the game reads it from the log once the road is built
 relog(a,mine){for(const x of(Array.isArray(a)?a:[]).slice(0,200)){const o=clean(x);if(o&&o.n===this.n&&(mine||o.id!==this.id)&&['fin','sprint','out','in'].includes(o.t))this.apply(o)}}

 // ---- both
 // a checked message about a rider: remembered for whoever comes later, then on to the game
 apply(o){const{n,id}=o;if(o.t==='s'){const l=this.last.get(id),a=o.a;if(a[0]>this.clock+5||l&&(a[0]<=l[0]||a[1]-l[1]>35*(a[0]-l[0])+40))return;this.last.set(id,a);return this.on.state(n,id,a)}   // too old, from the future, or a jump that no bike makes
  if(o.t==='fin'||o.t==='sprint'){if(this.log.some(q=>q.t===o.t&&q.id===id&&q.k===o.k))return;this.log.push(o)}
  if(o.t==='in'||o.t==='out'){this.log=this.log.filter(q=>q.id!==id||q.t!=='in'&&q.t!=='out');this.log.push(o)}if(o.t==='fin'||o.t==='out')this.award();
  if(o.t==='in'){const f=this.race.field;if(!f.some(p=>p.id===id)){if(f.length>=MAX)return;f.push(o.who)}return this.on.in(n,id,o.who)}
  if(o.t==='fin')this.on.fin(n,id,o.time,o.tally);else if(o.t==='hit')this.on.hit?.(n,id,o);else if(o.t==='sprint'||o.t==='shout')this.on[o.t](n,id,o.k,o.time);else this.on[o.t]?.(n,id)}
 // a race is over when everyone has finished or left: the winner gets one more win, kept by the hub and counted once, also when the hub changes
 award(){const R=this.race;if(!this.host||!R||R.set.ride!=='race'||this.won===R.n||!this.began)return;const t=new Map(this.log.filter(o=>o.t==='fin').map(o=>[o.id,o.time]));if(t.size<1||R.field.length<2||!R.field.every(q=>t.has(q.id)||this.log.some(o=>o.t==='out'&&o.id===q.id)))return;this.won=R.n;const w=[...t].sort((a,b)=>a[1]-b[1])[0][0],p=this.players.find(o=>o.id===w);if(p)p.wins=(p.wins||0)+1;this.share()}
 pulse(){let t0=now();const beat=()=>{const t=now(),slept=t-t0>TIME.beat+3000;const long=t-t0>TIME.silent;t0=t;if(this.host){for(const c of[...this.links.values()])slept?c.seen=t:t-c.seen>TIME.silent&&this.lost(c);if(long)this.regain()}
   else if(this.hub){const c=this.hub;if(slept)c.seen=t;else if(t-c.seen>TIME.silent){this.hub=null;c.close();this.adrift();return}if(c.open)c.send({t:'ping',at:t})}};clearInterval(this.beat);this.beat=setInterval(beat,TIME.beat);beat()}
 // on or off the public list; everyone in the room is told, and a new host starts off the list
 list(on){if(!this.host||!this.in||!!this.set.open===on)return;this.set=cleanSet({...this.set,open:on});this.share();this.on.change()}
 change(set){if(!this.host||!this.in)return;const s=cleanSet({...set,kind:this.set.kind,open:this.set.open});if(JSON.stringify(s)!==JSON.stringify(this.set)){this.set=s;this.share()}}
 up(m){if(this.host)return;if(this.hub?.open)this.hub.send(m)}
 // on a trainer or not, and which bike
 tellMe(o){if(!this.mine)return;Object.assign(this.mine,o);const p=this.me,{watt,look,kit,suit}=this.mine;if(!p||o.name===undefined&&p.watt===!!watt&&p.look===cleanLook(look)&&p.kit===cleanLook(kit)&&p.suit===cleanLook(suit))return;if(o.name!==undefined)this.host?this.call(p,o.name):0;p.watt=!!watt;p.look=cleanLook(look);p.kit=cleanLook(kit);p.suit=cleanLook(suit);this.host?this.share():this.up({t:'me',watt:!!watt,look,kit,suit,...(o.name===undefined?{}:{name:cleanName(o.name)})})}
 loaded(n){if(n!==this.n)return;this.host?this.ready&&(this.ready.add(this.id),this.share(),this.check()):this.up({t:'ready',n})}
 send(n,a){if(n!==this.n)return;const o={t:'s',n,id:this.id,a};this.last.set(this.id,a);if(this.host)this.tell(o);else if(this.hub)this.dart(this.hub,o)}
 // things that must not get lost: kept, and told again after a change of hub
 say(t,n,o){if(n!==this.n)return;const m={t,n,id:this.id,...o};if(t!=='shout'&&t!=='hit'){this.own.push(m);this.log.push(clean(m))}this.host?this.tell(m):this.up(m);if(t==='fin')this.award()}
 hop(){this.host?this.enter(this.id):this.up({t:'enter',n:this.opening||this.n})}
 // off the bike and back to the room
 back(n){this.riding=false;if(!this.in)return;if(this.host){const p=this.me;if(p.busy&&n===this.n){p.busy=false;this.tell({t:'out',n,id:this.id});this.ready?.delete(this.id);this.share();this.check()}}else this.up({t:'back',n})}
}
