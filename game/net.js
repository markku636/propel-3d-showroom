// Riding together: a room of up to six browsers over WebRTC. The person who opens the room is the hub: everyone else connects to that browser and it passes the messages on.
// Only the first handshake goes through a public PeerJS server; the room code is part of the name under which the hub can be found there.
// Everything that arrives comes from someone else's browser, so it is checked here before the game sees it.
export const MAX=6,PROTO=1;
const PRE='ride3-',ABC='23456789abcdefghjkmnpqrstuvwxyz',SILENT=15000,
 num=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)?Math.min(b,Math.max(a,x)):a;
export const cleanName=s=>String(s??'').replace(/[\p{C}<>&"'`]/gu,'').trim().slice(0,8)||'車友';
export const cleanCode=s=>{const t=String(s??'').trim(),m=/[?&]room=([^&#]+)/.exec(t);return(m?m[1]:t).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,6)};
export const cleanSet=o=>({track:['mountain','coast','city'].includes(o?.track)?o.track:'mountain',dir:o?.dir==='b'?'b':'a',light:o?.light==='dusk'?'dusk':'day',level:['easy','mid','hard'].includes(o?.level)?o.level:'mid',laps:[1,2,3].includes(o?.laps)?o.laps:2,ride:o?.ride==='group'?'group':'race'});
const cleanList=a=>(Array.isArray(a)?a:[]).slice(0,MAX).map(p=>({id:num(p?.id,0,1e6),name:cleanName(p?.name),watt:!!p?.watt,busy:!!p?.busy,host:!!p?.host}));
// one rider at one moment: race clock, distance, side, speed, angle to the road, lean, bars, pedalling and sprinting, cadence, watts
const LIM=[[0,1e5],[-1e3,1e5],[-12,12],[0,30],[-3.2,3.2],[-1.3,1.3],[-1,1],[0,3],[0,250],[0,2500]],cleanState=a=>Array.isArray(a)&&a.length===LIM.length&&a.every(Number.isFinite)?a.map((v,i)=>num2(v,LIM[i])):null,num2=(v,[a,b])=>Math.min(b,Math.max(a,v));
// what a rider did on the way, for the prizes at the end
const cleanTally=a=>Array.from({length:6},(_,i)=>num(a?.[i],0,1e5));
let lib=null;const load=()=>window.Peer?Promise.resolve():lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='./vendor/peerjs.min.js?v=155';s.onload=ok;s.onerror=()=>{lib=null;s.remove();no(new Error('load'))};document.head.append(s)});
const WHY={'peer-unavailable':'找不到這個房間。請確認房號，或請房主重新開房間。','browser-incompatible':'這個瀏覽器不支援多人連線。',network:'連不上配對服務，請檢查網路後再試一次。','server-error':'配對服務暫時沒有回應，請稍後再試。'};

export class Room{
 // on: {change(), load(race), go(delay), state(n,id,values), fin(n,id,time,tally), shout(n,id,which), sprint(n,id,point,time), out(n,id), closed(text)}
 constructor(on){this.on=on;this.reset()}
 reset(){this.state='off';this.host=false;this.code='';this.id=-1;this.players=[];this.set=null;this.peer=null;this.hub=null;this.links=new Map();this.error='';this.rtt=0;this.n=0;this.race=null;clearInterval(this.beat);clearTimeout(this.late);clearTimeout(this.limit)}
 get in(){return this.state==='on'}
 get me(){return this.players.find(p=>p.id===this.id)}
 fail(text){const was=this.state;this.leave();this.error=text;if(was==='on')this.on.closed(text);this.on.change()}
 leave(){const p=this.peer;this.peer=null;if(this.hub?.open)this.hub.send({t:'bye'});if(this.host)this.tell({t:'end'});this.reset();if(p)setTimeout(()=>p.destroy(),150)}
 async connect(id){await load();const o=window.__peer||{},p=this.peer=id?new window.Peer(id,o):new window.Peer(o);return p}
 async open(me,set){this.leave();this.state='wait';this.host=true;this.set=cleanSet(set);this.on.change();await this.listen(me,3)}
 async listen(me,tries){const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>ABC[b%ABC.length]).join('');let p;try{p=await this.connect(PRE+code)}catch{return this.fail(WHY.network)}if(this.state!=='wait'||!this.host||this.peer!==p){p.destroy();return}
  p.on('open',()=>{if(this.peer!==p||this.in)return;clearTimeout(this.limit);this.state='on';this.code=code;this.id=0;this.next=1;this.players=[{id:0,name:cleanName(me.name),watt:!!me.watt,busy:false,host:true}];this.pulse();this.on.change()});
  p.on('connection',c=>this.guest(c));
  p.on('disconnected',()=>this.again(p,0));
  p.on('error',e=>{if(this.peer!==p)return;if(e.type==='unavailable-id'&&!this.in&&tries>1){p.destroy();this.listen(me,tries-1)}else if(!this.in)this.fail(WHY[e.type]||WHY.network)});
  this.timer(p)}
 timer(p){clearTimeout(this.limit);this.limit=setTimeout(()=>{if(this.peer===p&&!this.in)this.fail(this.host||!p.open?WHY.network:'連不到房主的電腦。可能是其中一方的網路擋住直接連線，換個網路或改用手機熱點再試。')},20000)}
 // the riders stay connected without the server, but new ones need it
 again(p,k){if(this.peer!==p||p.destroyed||!p.disconnected||!this.in)return;setTimeout(()=>{if(this.peer!==p||p.destroyed||!p.disconnected)return;try{p.reconnect()}catch{}setTimeout(()=>this.again(p,k+1),4000)},Math.min(30000,1000*2**k))}

 // ---- hub
 guest(c){c.seen=performance.now();const drop=()=>this.lost(c);c.on('close',drop);c.on('error',drop);c.on('data',m=>{c.seen=performance.now();if(!m||typeof m!=='object')return;if(c.pid==null){if(m.t==='hello')this.hello(c,m);return}this.hear(c,m)});setTimeout(()=>{if(c.pid==null)c.close()},25000)}
 hello(c,m){const no=text=>{c.send({t:'no',text});setTimeout(()=>c.close(),400)};if(m.v!==PROTO)return no('版本不同，請大家都重新整理頁面。');if(this.players.length>=MAX)return no('房間滿了，最多六個人。');
  let name=cleanName(m.name);for(let i=2;this.players.some(p=>p.name===name);i++)name=cleanName(m.name).slice(0,7)+i;c.pid=this.next++;this.links.set(c.pid,c);this.players.push({id:c.pid,name,watt:!!m.watt,busy:false});c.send({t:'hi',id:c.pid});this.share()}
 lost(c){if(c.pid==null||!this.links.delete(c.pid))return;const id=c.pid;c.pid=null;this.players=this.players.filter(p=>p.id!==id);this.tell({t:'out',n:this.n,id});this.on.out(this.n,id);c.close();this.share();this.check()}
 tell(m,but){for(const[id,c]of this.links)if(id!==but&&c.open)c.send(m)}
 share(){this.tell({t:'room',players:this.players,set:this.set});this.on.change()}
 hear(c,m){const id=c.pid,p=this.players.find(o=>o.id===id);if(m.t==='ping')c.send({t:'pong',at:m.at});else if(m.t==='bye')this.lost(c);else if(m.t==='me'){p.watt=!!m.watt;this.share()}
  else if(m.t==='ready'&&m.n===this.n){this.ready?.add(id);this.check()}
  else if(m.t==='s'){const a=cleanState(m.a);if(a&&m.n===this.n){this.tell({t:'s',n:m.n,id,a},id);this.on.state(m.n,id,a)}}
  else if(m.t==='fin'&&m.n===this.n){const time=num(m.time,1,1e5),tally=cleanTally(m.tally);this.tell({t:'fin',n:m.n,id,time,tally},id);this.on.fin(m.n,id,time,tally)}
  else if((m.t==='shout'||m.t==='sprint')&&m.n===this.n){const o={t:m.t,n:m.n,id,k:num(m.k,0,9)|0,time:num(m.time,0,1e5)};this.tell(o,id);this.on[m.t](o.n,id,o.k,o.time)}
  else if(m.t==='back'){p.busy=false;if(m.n===this.n){this.tell({t:'out',n:m.n,id},id);this.on.out(m.n,id);this.ready?.delete(id)}this.share();this.check()}}
 // hub only: everyone who is back in the room rides, the others are asked again next time
 begin(){const f=this.players.filter(p=>!p.busy);if(!this.host||f.length<2||this.ready)return;this.n++;for(const p of f)p.busy=true;const race={n:this.n,seed:Math.random()*1e6|0,set:this.set,field:f.map(({id,name,watt})=>({id,name,watt}))};this.ready=new Set();this.wants=f.map(p=>p.id);for(const p of f)this.links.get(p.id)?.send({t:'load',race});this.share();clearTimeout(this.late);this.late=setTimeout(()=>this.check(true),45000);this.on.load(race)}
 check(now){if(!this.host||!this.ready)return;const here=this.wants.filter(id=>this.players.some(p=>p.id===id&&p.busy));if(!now&&!here.every(id=>this.ready.has(id)))return;clearTimeout(this.late);this.ready=null;this.tell({t:'go',n:this.n});this.on.go(this.n,0)}

 // ---- guest
 async join(code,me){this.leave();code=cleanCode(code);if(code.length!==6){this.error='房號是六個英文字母或數字。';this.on.change();return}this.state='wait';this.on.change();let p;try{p=await this.connect()}catch{return this.fail(WHY.network)}if(this.state!=='wait'||this.peer!==p){p.destroy();return}
  p.on('error',e=>{if(this.peer===p&&!this.in)this.fail(WHY[e.type]||WHY.network)});
  p.on('open',()=>{if(this.peer!==p||this.hub)return;const c=this.hub=p.connect(PRE+code,{reliable:true,serialization:'json'});c.seen=performance.now();c.on('open',()=>c.send({t:'hello',v:PROTO,name:me.name,watt:!!me.watt}));c.on('close',()=>{if(this.hub===c)this.fail('和房主的連線中斷了。')});
   c.on('data',m=>{if(this.hub!==c||!m||typeof m!=='object')return;c.seen=performance.now();if(m.t==='hi'&&!this.in){clearTimeout(this.limit);this.state='on';this.code=code;this.id=num(m.id,0,1e6);this.pulse();this.on.change()}else if(m.t==='no')this.fail(String(m.text).slice(0,60));else if(this.in)this.told(m)})});
  this.timer(p)}
 told(m){const n=m.n;if(m.t==='pong'){const r=performance.now()-num(m.at,0,1e12);if(r>=0&&r<4000)this.rtt=this.rtt?Math.min(r,this.rtt*1.1):r}
  else if(m.t==='room'){this.players=cleanList(m.players);this.set=cleanSet(m.set);this.on.change()}
  else if(m.t==='load'){const r=m.race,field=cleanList(r?.field);if(!field.some(p=>p.id===this.id))return;this.n=num(r.n,0,1e6);this.on.load({n:this.n,seed:num(r.seed,0,1e6),set:cleanSet(r.set),field})}
  else if(m.t==='go')this.on.go(n,this.rtt/2);else if(m.t==='s'){const a=cleanState(m.a);if(a)this.on.state(n,m.id,a)}else if(m.t==='fin')this.on.fin(n,m.id,num(m.time,1,1e5),cleanTally(m.tally));else if(m.t==='shout'||m.t==='sprint')this.on[m.t](n,m.id,num(m.k,0,9)|0,num(m.time,0,1e5));else if(m.t==='out')this.on.out(n,m.id);else if(m.t==='end')this.fail('房主關閉了房間。')}

 // ---- both
 pulse(){const beat=()=>{const now=performance.now();if(this.host){for(const c of[...this.links.values()])if(now-c.seen>SILENT)this.lost(c)}else if(this.hub){if(now-this.hub.seen>SILENT)return this.fail('和房主的連線中斷了。');if(this.hub.open)this.hub.send({t:'ping',at:now})}};clearInterval(this.beat);this.beat=setInterval(beat,2000);beat()}
 change(set){if(!this.host||!this.in)return;const s=cleanSet(set);if(JSON.stringify(s)!==JSON.stringify(this.set)){this.set=s;this.share()}}
 watt(on){const p=this.me;if(!p||p.watt===!!on)return;if(this.host){p.watt=!!on;this.share()}else this.hub.send({t:'me',watt:!!on})}
 loaded(n){if(this.host){if(n===this.n){this.ready?.add(0);this.check()}}else this.hub?.send({t:'ready',n})}
 send(n,a){this.host?this.tell({t:'s',n,id:0,a}):this.hub?.send({t:'s',n,a})}
 finish(n,time,tally){this.host?this.tell({t:'fin',n,id:0,time,tally}):this.hub?.send({t:'fin',n,time,tally})}
 say(t,n,k,time=0){this.host?this.tell({t,n,id:0,k,time}):this.hub?.send({t,n,k,time})}
 back(n){if(!this.in)return;if(this.host){const p=this.me;p.busy=false;this.tell({t:'out',n,id:0});this.ready?.delete(0);this.share();this.check()}else this.hub?.send({t:'back',n})}
}
