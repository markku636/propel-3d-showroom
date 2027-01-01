// Rooms without a browser: node --test --test-force-exit tests/*.test.mjs
import test from 'node:test';import assert from 'node:assert/strict';
import {FakePeer,net} from './fake-peer.mjs';
globalThis.Peer=FakePeer;
const {Room,TIME,clean,cleanName,cleanCode,cleanSet,cleanState}=await import('../game/net.js');
Object.assign(TIME,{beat:40,silent:200,hold:500,broker:400,dial:150,redial:120,second:20,turn:150,search:3000,load:600,find:300,again:20});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,what,ms=2500)=>{const t=Date.now();while(!f()){if(Date.now()-t>ms)assert.fail('timed out: '+what);await wait(5)}};
// a player who does what the game does: gets the road ready, then rides
function player(name){const log=[],r=new Room({change(){},load(D,late){log.push(['load',D.n,D.field.map(p=>p.name),!!late]);setTimeout(()=>r.loaded(D.n),10)},go:(n,s)=>log.push(['go',n,s]),state:(n,id,a)=>log.push(['state',id,a[1]]),fin:(n,id,t)=>log.push(['fin',id,t]),shout:(n,id,k)=>log.push(['shout',id,k]),hit:(n,id,o)=>log.push(['hit',id,o.who,o.by,o.k,o.p]),sprint:(n,id,k)=>log.push(['sprint',id,k]),out:(n,id)=>log.push(['out',id]),away:(n,id)=>log.push(['away',id]),in:(n,id)=>log.push(['in',id]),news(){},closed:t=>log.push(['closed',t])});
 r.got=(t,...a)=>log.filter(e=>e[0]===t&&a.every((v,i)=>e[i+1]===v)).length;r.log_=log;r.who={name,watt:false,key:name+'-secret'};return r}
const state=(at,prog,v=10)=>[at,prog,0,v,0,0,0,1,80,0,0];
async function room(n,set={}){const P=Array.from({length:n},(_,i)=>player('車友'+i));await P[0].open(P[0].who,{track:'coast',laps:2,...set});for(const p of P.slice(1)){await p.join(P[0].code,p.who);assert.equal(p.state,'on')}await until(()=>P.every(p=>p.players.length===n),'everyone listed');return P}
const ride=async P=>{P[0].begin();await until(()=>P.every(p=>p.got('go')),'countdown')};
const shut=P=>P.forEach(p=>p.leave());
const freeze=(p,on)=>{p.peer.frozen=on;p.realBeat=p.beat;if(on)clearInterval(p.beat)};

test('input from others is cut down to what the game knows',()=>{
 assert.equal(cleanName('<img src=x onerror=1>'),'img src=');assert.equal(cleanName(' \u202e\u0000 '),'車友');assert.equal(cleanName('🚴🚴🚴🚴🚴🚴🚴🚴🚴'),'🚴'.repeat(8));assert.equal(cleanName({}),'[object');
 assert.equal(cleanCode('https://x.y/game/?room=AbC234&z=1'),'abc234');assert.deepEqual(cleanSet({track:'__proto__',laps:99}),{track:'mountain',dir:'a',light:'day',level:'mid',laps:2,ride:'race',kind:'play'});
 assert.equal(cleanState([1,2,3]),null);assert.equal(cleanState([NaN,0,0,0,0,0,0,0,0,0,0]),null);assert.equal(cleanState([1,1e9,99,99,0,0,0,0,0,9999,99])[3],30);
 assert.equal(clean({t:'load'}),null);assert.equal(clean(null),null);assert.equal(clean({t:'fin',n:1,id:2,time:'x',tally:'x'}).time,1);assert.equal(clean({t:'s',n:1,a:state(1,1),id:9},3).id,3)});

test('five riders: list, countdown, positions, shouts, finish',async()=>{const P=await room(5);await ride(P);
 assert.deepEqual(P[4].log_.find(e=>e[0]==='load')[2],['車友0','車友1','車友2','車友3','車友4']);
 P[2].send(1,state(.5,12));P[0].send(1,state(.5,20));await until(()=>[0,1,3,4].every(i=>P[i].got('state',P[2].id))&&[1,2,3,4].every(i=>P[i].got('state',0)),'positions');assert.equal(P[2].got('state',P[2].id),0);
 P[3].say('shout',1,{k:1});await until(()=>[0,1,2,4].every(i=>P[i].got('shout',P[3].id,1)),'shout');P[2].say('hit',1,{by:1,who:P[4].id,k:0,p:.5});P[2].say('hit',1,{by:1,who:P[3].id,k:0,p:.5});P[0].say('hit',1,{by:0,who:P[4].id,k:1,p:7});await until(()=>[0,1,3,4].every(i=>P[i].got('hit',P[2].id,P[4].id,1,0,.5))&&P[1].got('hit',P[0].id,P[4].id,0,1,1),'touch');assert.equal(P[1].got('hit',P[2].id,P[3].id),0,'not two at once from one rider');P[1].say('fin',1,{time:99,tally:[1]});await until(()=>P[4].got('fin',P[1].id,99),'finish');shut(P)});

test('the same name twice, a full room and a wrong code',async()=>{const P=await room(5),a=player('車友1'),b=player('x'),c=player('y');a.who.key='someone else';await a.join(P[0].code,a.who);await until(()=>a.me,'listed');assert.equal(a.me.name,'車友12');await b.join(P[0].code,b.who);assert.match(b.error,/滿了/);await c.join('zzzzzz',c.who);assert.match(c.error,/找不到/);shut([...P,a])});

test('jumps, old positions and floods are dropped',async()=>{const P=await room(2);await ride(P);P[1].send(1,state(.5,10));await until(()=>P[0].got('state'),'first');P[1].send(1,state(.6,900));P[1].send(1,state(.4,9));P[1].send(1,state(900,11));await wait(60);assert.equal(P[0].got('state'),1);
 for(let i=0;i<900;i++)P[1].send(1,state(.6+i/1e4,10+i/1e3));await wait(120);assert.ok(P[0].got('state')<200,'flood');shut(P)});

test('a broken line: the place is kept and the rider comes back to it',async()=>{const P=await room(3);await ride(P);const id=P[2].id;P[2].hub.close();await until(()=>P[2].state==='lost','lost');P[2].say('sprint',1,{k:0,time:30});await until(()=>P[2].state==='on','back');assert.equal(P[2].id,id);await until(()=>P[1].got('away',id)&&P[1].got('in',id)&&P[1].got('sprint',id),'told');assert.equal(P[1].got('out',id),0);shut(P)});

test('page reloaded in a race: same place, race clock goes on; nobody else can take it',async()=>{const P=await room(3);await ride(P);const id=P[2].id;P[2].send(1,state(.5,33));await until(()=>P[0].last.has(id),'seen');P[2].leave(true);const q=player('車友2'),thief=player('車友2');thief.who.key='guess';await thief.join(P[0].code,thief.who,1);assert.notEqual(thief.id,id);assert.equal(thief.got('load'),0);
 await q.join(P[0].code,q.who,1);await until(()=>q.got('load'),'back in');assert.equal(q.id,id);assert.equal(q.log_.find(e=>e[0]==='load')[3],true);assert.ok(q.clock>0);assert.equal(q.last.get(id)[1],33);shut([...P,q,thief])});

test('someone who does not come back is out',async()=>{const P=await room(3);await ride(P);const id=P[1].id;P[1].leave(true);await until(()=>P[2].got('away',id),'away');await until(()=>P[2].got('out',id),'out');assert.equal(P[0].players.length,2);P[2].leave();await until(()=>P[0].players.length===1,'left at once');shut(P)});

test('group ride: join half way; a race: wait for the next one',async()=>{for(const ride_ of['group','race']){const P=await room(2,{ride:ride_});await ride(P);P[0].send(1,state(.2,5));const q=player('遲到');await q.join(P[0].code,q.who);await until(()=>q.set,'room');assert.equal(q.roomy,ride_==='group');q.hop();if(ride_==='group'){await until(()=>q.got('load'),'in');await until(()=>P[1].got('in',q.id),'told');assert.equal(P[1].race.field.length,3);assert.equal(q.race.field[2].name,'遲到')}else{await wait(80);assert.equal(q.got('load'),0)}shut([...P,q])}});

test('the hub leaves: the next rider takes over, the race goes on, the link still works',async()=>{const P=await room(5);await ride(P);const code=P[0].code;P[3].say('fin',1,{time:50,tally:[]});await until(()=>P[1].got('fin'),'fin');P[0].leave();await until(()=>P[1].host&&P.slice(2).every(p=>p.state==='on'),'moved');await until(()=>P[1].players.length===4&&P[1].players.every(p=>!p.away),'all here');assert.ok(P[4].got('out',0));
 P[4].send(1,state(1,40));await until(()=>P[2].got('state',P[4].id),'positions flow');const q=player('新人');await q.join(code,q.who);assert.equal(q.state,'on');assert.equal(q.players.find(p=>p.host)?.name??'車友1','車友1');
 P[1].leave();await until(()=>P[2].host&&P[3].state==='on'&&P[4].state==='on'&&q.state==='on','second move',4000);P[2].begin();await until(()=>[P[2],P[3],P[4],q].every(p=>p.got('go',2)),'next race');shut([...P,q])});

test('the hub reloads: it comes back as a guest, in its own place',async()=>{const P=await room(3);await ride(P);const code=P[0].code;P[0].send(1,state(.3,17));await until(()=>P[1].last.has(0),'seen');P[0].leave(true);const q=player('車友0');await until(()=>P[1].host,'taken over');await q.join(code,q.who,1);await until(()=>q.got('load'),'back');assert.equal(q.id,0);assert.equal(q.host,false);assert.equal(P[2].got('out',0),0);shut([...P,q])});

test('the hub falls silent and wakes up later: one room, not two',async()=>{const P=await room(3);await ride(P);freeze(P[0],true);await until(()=>P[1].host&&P[2].state==='on','taken over',4000);freeze(P[0],false);await P[0].regain();await until(()=>!P[0].host&&P[0].state==='on','old hub is a guest');assert.equal(P[0].id,0);assert.equal(P[1].players.length,3);shut(P)});

test('the hub leaves while the road is being built',async()=>{const P=await room(3);const slow=P[2].loaded;P[2].loaded=()=>{};P[0].begin();await until(()=>P[1].got('load')&&P[2].got('load'),'load');P[0].leave();await until(()=>P[1].got('go')&&P[2].got('go'),'still starts',4000);shut(P)});

test('the hub leaves while the road is being built, and a rider finds the new one after it has started',async()=>{const P=await room(3);P[2].loaded=()=>{};const dial=P[1].dial.bind(P[1]);P[1].dial=async id=>{if(id)await wait(30);return dial(id)};P[0].begin();await until(()=>P[1].got('load')&&P[2].got('load'),'load');P[0].leave();await until(()=>P[1].got('go'),'new hub starts',4000);const slow=!P[2].got('go');await until(()=>P[2].got('go'),'told to start too',4000);assert.ok(slow);assert.ok(Math.abs(P[1].clock-P[2].clock)<.1,'same race clock');shut(P)});
test('blocked network and no server give a clear answer',async()=>{const P=await room(1),q=player('q');const p=q.join(P[0].code,q.who);await until(()=>q.peer,'dialled');net.blocked.add(q.peer);await p;assert.match(q.error,/擋住/);const F=globalThis.Peer;globalThis.Peer=class extends F{constructor(i){super(i);this.destroy();setTimeout(()=>this.emit('error',{type:'network'}),5)}};await q.open(q.who,{});assert.match(q.error,/配對服務/);globalThis.Peer=F;shut([...P,q])});

test('a trainer room: only real power rides, the rest wait and can take over as host',async()=>{const P=await room(4,{kind:'watt',ride:'group'});P[2].tellMe({watt:true});P[3].tellMe({watt:true});await until(()=>P[0].players.filter(p=>p.watt).length===2,'watts known');P[0].begin();await until(()=>P[2].got('go')&&P[3].got('go'),'go');assert.equal(P[0].got('load'),0);assert.equal(P[1].got('load'),0);assert.deepEqual(P[1].race.field.map(p=>p.id),[P[2].id,P[3].id]);
 P[1].hop();await wait(60);assert.equal(P[1].got('load'),0);const code=P[0].code;P[0].leave();await until(()=>P[1].host&&P[2].state==='on'&&P[3].state==='on','a rider-less host',4000);P[2].send(1,state(1,20));await until(()=>P[3].got('state',P[2].id),'positions still flow');assert.equal(P[3].got('out',P[2].id),0);assert.equal(P[1].set.kind,'watt');
 P[1].tellMe({watt:true});P[1].hop();await until(()=>P[1].got('load')&&P[2].got('in',P[1].id),'in with a trainer');P[1].change({...P[1].set,kind:'play'});assert.equal(P[1].set.kind,'watt');shut(P)});
test('a trainer rider who reloads loses the link: the place waits until it is back',async()=>{const P=await room(3,{kind:'watt',ride:'race'});for(const p of P)p.tellMe({watt:true});await until(()=>P[0].players.every(p=>p.watt),'watts');await ride(P);const id=P[2].id;P[2].leave(true);const q=player('車友2');await q.join(P[0].code,q.who,1);await until(()=>q.me?.seat,'seat kept');assert.equal(q.got('load'),0);assert.equal(q.id,id);q.tellMe({watt:true});await until(()=>P[0].players.find(p=>p.id===id).watt,'watt');q.hop();await until(()=>q.got('load')&&P[1].got('in',id),'back');shut([...P,q])});
test('someone who went back to the room is not put on the bike again when the host changes',async()=>{const P=await room(3);await ride(P);P[2].back(1);await until(()=>P[1].got('out',P[2].id),'out');P[0].leave();await until(()=>(P[1].host&&P[2].state==='on'),'moved',4000);await wait(80);assert.equal(P[1].got('in',P[2].id),0);assert.equal(P[1].players.find(p=>p.id===P[2].id).busy,false);assert.equal(P[2].got('load'),1);shut(P)});

test('outfits: everyone in the room and in the race gets them, also after a change; a page that sends none has none',async()=>{const P=[player('甲'),player('乙'),player('丙')];P[0].who.kit='r1220310100';P[1].who.kit='r1310210200';await P[0].open(P[0].who,{track:'coast'});for(const p of P.slice(1))await p.join(P[0].code,p.who);
 const kits=p=>p.players.map(q=>q.kit).join();await until(()=>P.every(p=>kits(p)==='r1220310100,r1310210200,'),'outfits');P[1].tellMe({kit:'r1410340000'});await until(()=>P.every(p=>kits(p)==='r1220310100,r1410340000,'),'the new one');P[2].tellMe({kit:'<b>'});await wait(40);assert.equal(P[0].players[2].kit,'');
 await ride(P);assert.deepEqual(P[2].race.field.map(p=>p.kit),['r1220310100','r1410340000','']);shut(P)});

// a page from before the long routes sends no number for the routes it knows
{const f=FakePeer.prototype.connect;FakePeer.prototype.connect=function(...a){const c=f.apply(this,a),s=c.send;c.send=function(m){if(m.t==='hello'&&m.name.startsWith('舊')){m={...m};delete m.r}return s.call(this,m)};return c}}
test('long route: a page that does not know it is asked to reload, the others ride on',async()=>{const[h,b,old,late]=['甲','乙','舊頁','舊頁二'].map(player);await h.open(h.who,{track:'coast'});for(const p of[b,old]){await p.join(h.code,p.who);assert.equal(p.state,'on')}await until(()=>h.players.length===3,'listed');
 // short: everyone may ride. Long: the old page may not, and one that knocks now is turned away with a reason
 assert.ok(h.players.every(p=>h.may(p)));h.change({track:'coastL',laps:1});await until(()=>b.set.track==='coastL','told');assert.deepEqual(h.players.map(p=>h.may(p)),[true,true,false]);assert.deepEqual(b.players.map(p=>b.may(p)),[true,true,false]);
 await late.join(h.code,late.who);assert.match(late.error,/重新整理/);assert.equal(late.state,'off');
 h.begin();await until(()=>h.got('go')&&b.got('go'),'start');assert.deepEqual(h.race.field.map(p=>p.name),['甲','乙']);assert.equal(h.race.set.track,'coastL');await until(()=>old.got('closed'),'told to reload',4000);assert.match(old.error,/重新整理/);assert.equal(old.got('load'),0);shut([h,b,old,late])});
test('long route: whoever takes over as host still knows who can ride it',async()=>{const P=await room(3,{track:'mountainL',laps:1});await ride(P);P[0].leave();await until(()=>P[1].host&&P[2].state==='on','new host');await until(()=>P[1].players.length===2&&P[1].players.every(p=>!p.away),'back');assert.ok(P[1].players.every(p=>P[1].may(p)));assert.equal(P[1].set.track,'mountainL');shut(P)});

test('the host has just switched to another app: whoever opens the link keeps looking and gets in',async()=>{const P=await room(1),q=player('乙'),h=P[0].peer;net.names.delete(h.id);const code=P[0].code,p=q.join(code,q.who);await until(()=>q.note,'a word about it');assert.equal(q.state,'wait');assert.equal(q.error,'');net.names.set(h.id,h);await p;assert.equal(q.state,'on');assert.equal(q.note,'');
 const r=player('丙');net.names.delete(h.id);const w=r.join(code,r.who);await until(()=>r.note,'looking');r.leave();await w;assert.equal(r.state,'off');assert.equal(r.error,'');shut([...P,q])});

test('a hub whose page was put away opens its line to the server again',async()=>{const P=await room(2);let off=0,again=0;const h=P[0].peer;h.disconnect=()=>{off++;h.disconnected=true;h.emit('disconnected')};h.reconnect=()=>{again++;h.disconnected=false};P[0].wake();assert.equal(off,1);await until(()=>again===1,'the line',1800);P[1].wake();assert.equal(off,1);assert.equal(P[1].state,'on');shut(P)});

test('everyone sees who is still getting the road ready',async()=>{const P=await room(3);const slow=P[2].loaded;P[2].loaded=()=>{};P[0].begin();const ok=p=>p.players.map(q=>+q.ok).join('');await until(()=>P.every(p=>ok(p)==='110'),'two are ready');assert.equal(P[1].got('go'),0);slow.call(P[2],1);await until(()=>P.every(p=>p.got('go')&&ok(p)==='000'),'off they go');shut(P)});

test('a new name in the room',async()=>{const P=await room(3);const names=p=>p.players.map(q=>q.name).join();P[1].tellMe({name:'小美'});await until(()=>P.every(p=>names(p)==='車友0,小美,車友2'),'renamed');P[2].tellMe({name:'小美'});await until(()=>P.every(p=>names(p)==='車友0,小美,小美2'),'told apart');P[0].tellMe({name:'<b>阿明'});await until(()=>P.every(p=>names(p).startsWith('b阿明,')),'cleaned');shut(P)});

test('wins: one for each race, also when the hub changes or someone leaves',async()=>{const P=await room(3);const wins=p=>p.players.map(q=>q.wins|0).join('');await ride(P);P[1].say('fin',1,{time:90,tally:[]});P[0].say('fin',1,{time:95,tally:[]});await wait(40);assert.equal(wins(P[0]),'000');P[2].back(1);await until(()=>P.every(p=>wins(p)==='010'),'first win');
 P[0].begin();await until(()=>P.every(p=>p.got('go',2)),'second race');for(const[i,t]of[[0,91],[1,92],[2,90]])P[i].say('fin',2,{time:t,tally:[]});await until(()=>P.every(p=>wins(p)==='011'),'second win');P[0].leave();await until(()=>P[1].host&&P[2].state==='on'&&P[2].players.length===2,'new hub',4000);await wait(100);assert.equal(wins(P[1]),'11');assert.equal(wins(P[2]),'11');shut(P.slice(1))});

test('the two kinds of room never mix: the kind stays, whoever is host, and nobody without real power rides in a trainer room',async()=>{for(const kind of['play','watt']){const other=kind==='play'?'watt':'play',P=await room(3,{kind,ride:'group'});P[0].change({...P[0].set,kind:other,laps:3});assert.equal(P[0].set.kind,kind);assert.equal(P[0].set.laps,3);
  for(const p of P.slice(0,2))p.tellMe({watt:true});await until(()=>P[0].players.filter(p=>p.watt).length===2,'power');P[0].begin();await until(()=>P[1].got('go'),'off');assert.equal(P[1].race.set.kind,kind);assert.equal(P[2].got('load'),kind==='play'?1:0);
  const late=player('晚到');await late.join(P[0].code,late.who);await until(()=>late.set,'the room has told its settings');assert.equal(late.set.kind,kind);late.hop();await wait(60);assert.equal(late.got('load'),kind==='play'?1:0);
  P[0].leave();await until(()=>P[1].host,'new hub',4000);P[1].change({...P[1].set,kind:other});assert.equal(P[1].set.kind,kind);assert.equal(P[1].race.set.kind,kind);shut([...P.slice(1),late])}});
