// The list of open rooms, for people who have no friend online right now. The list is a small service of its own (rooms/ in this repository); riding never needs it.
// A room is on it only while its host has the box ticked. When the service is not set up, or does not answer, the game looks and works as if there were no list.
import {cleanName,cleanCode,cleanSet} from './net.js?v=01021424';
export const BASE='';                                                  // address of the service, without a slash at the end; empty = there is none
export const PACE={report:30000,wait:5000,look:10000};
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
// what arrives was written by other people's browsers
export const cleanRooms=o=>(Array.isArray(o?.rooms)?o.rooms:[]).slice(0,50).map(r=>{const code=cleanCode(r?.code),n=Math.round(Number(r?.n));if(code.length!==6||!(n>=1&&n<=6))return null;const{track,laps,ride,kind}=cleanSet(r);return{code,name:cleanName(r.name),track,laps,ride,kind,n,busy:r.busy===true}}).filter(Boolean);
export class Lobby{
 constructor(base=globalThis.__lobby??BASE){this.base=base;this.up=false;this.rooms=[];this.told='';this.mine=null;this.key='';this.at=0;this.error=false}
 async ask(o){const c=new AbortController(),t=setTimeout(()=>c.abort(),PACE.wait);try{return await fetch(this.base+'/rooms',{...o,signal:c.signal,credentials:'omit',referrerPolicy:'origin'})}finally{clearTimeout(t)}}
 // looks at the list; true when the service answered
 async look(){if(!this.base)return false;try{const r=await this.ask({});if(!r.ok)throw 0;this.rooms=cleanRooms(await r.json());this.up=true}catch{this.up=false;this.rooms=[]}return this.up}
 // the host's own room: call it whenever something may have changed, and every now and then. null takes it off the list
 async tell(room,now=performance.now()){if(!this.base)return;const was=this.mine;if(!room||was&&was!==room.code){if(was){const b=JSON.stringify({code:was,key:this.key,gone:true});this.mine=null;this.told='';this.send(b)}if(!room){this.error=false;return}}
  const text=JSON.stringify(room);if(text===this.told&&now-this.at<PACE.report)return;if(this.mine!==room.code)this.key=key();this.mine=room.code;this.told=text;this.at=now;const ok=await this.send(JSON.stringify({...room,key:this.key}));if(this.mine===room.code)this.error=!ok}
 async send(body){try{return(await this.ask({method:'POST',body,keepalive:true})).ok}catch{return false}}
 // the page is closing: there is no time left for an answer
 bye(){if(this.mine)navigator.sendBeacon?.(this.base+'/rooms',JSON.stringify({code:this.mine,key:this.key,gone:true}));this.mine=null;this.told=''}
}
