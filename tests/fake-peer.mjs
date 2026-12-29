// A stand-in for PeerJS that lives in one process: names, connections and closing work, and every message can be held back or lost.
export const net={delay:5,names:new Map(),peers:new Set(),blocked:new Set()};
class Bus{on(t,f){((this.f??={})[t]??=[]).push(f);return this}off(t,f){this.f[t]=(this.f?.[t]??[]).filter(g=>g!==f)}emit(t,a){for(const f of[...this.f?.[t]??[]])f(a)}}
const later=(f,ms=net.delay)=>setTimeout(f,ms);
class Lane{constructor(){this.readyState='open';this.bufferedAmount=0}send(s){const o=this.other;if(o)later(()=>o.onmessage?.({data:s}),net.delay*(.5+Math.random()))}}
class Conn extends Bus{constructor(peer,to){super();this.owner=peer;this.peer=to;this.open=false;this.peerConnection={createDataChannel:()=>{const l=this.lane=new Lane(),o=this.other?.lane;if(o){l.other=o;o.other=l}return l}}}
 send(m){if(!this.open||this.dead)return;const s=JSON.stringify(m),o=this.other;later(()=>{if(!o.dead&&!o.owner.frozen)o.emit('data',JSON.parse(s))})}
 close(){if(this.dead)return;this.dead=true;this.open=false;this.owner.conns.delete(this);if(this.lane)this.lane.readyState='closed';this.emit('close');const o=this.other;if(o)later(()=>o.close())}}
export class FakePeer extends Bus{
 constructor(id){super();this.conns=new Set();net.peers.add(this);later(()=>{if(this.destroyed)return;if(id&&net.names.has(id))return this.emit('error',{type:'unavailable-id'});this.id=id??'g'+Math.random();net.names.set(this.id,this);this.emit('open',this.id)})}
 connect(to){const c=new Conn(this,to);this.conns.add(c);later(()=>{const p=net.names.get(to);if(!p){this.emit('error',{type:'peer-unavailable',message:'Could not connect to peer '+to});return}if(p.frozen||net.blocked.has(this)||c.dead)return;const d=new Conn(p,this.id);c.other=d;d.other=c;p.conns.add(d);p.emit('connection',d);later(()=>{if(c.dead)return;c.open=d.open=true;d.emit('open');c.emit('open')})});return c}
 reconnect(){}
 destroy(){if(this.destroyed)return;this.destroyed=true;net.peers.delete(this);if(net.names.get(this.id)===this)net.names.delete(this.id);for(const c of[...this.conns])c.close()}}
