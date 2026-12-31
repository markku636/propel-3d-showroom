// The list of open rooms. Everything here lives in memory only: nothing is written to disk, and a room that stops reporting is gone after a minute and a half.
// Whatever arrives was written by a stranger, so every field is checked here and anything unknown is dropped.
export const LIMIT={stale:90_000,rooms:200,perSource:3,posts:40,window:60_000,bytes:1024};
const one=(v,l)=>l.includes(v)?v:l[0],int=(v,a,b)=>Number.isInteger(v)?Math.min(b,Math.max(a,v)):a;
// the same rule as cleanName in game/net.js: at most eight letters, and no marks that mean something in a page
export const cleanName=s=>[...String(typeof s==='string'?s:'').slice(0,200).replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`]/gu,'').trim()].slice(0,8).join('').trim()||'車友';
const CODE=/^[2-9a-hjkmnp-z]{6}$/,KEY=/^[0-9a-f]{32}$/;
export function clean(m){if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.code!=='string'||!CODE.test(m.code)||typeof m.key!=='string'||!KEY.test(m.key))return null;
 return{code:m.code,key:m.key,gone:m.gone===true,room:{code:m.code,name:cleanName(m.name),kind:one(m.kind,['play','watt']),ride:one(m.ride,['race','group']),track:one(m.track,['mountain','coast','city','mountainL','coastL','cityL']),laps:int(m.laps,1,3),n:int(m.n,1,6),busy:m.busy===true}}}
export class Book{
 constructor(now=Date.now){this.now=now;this.rooms=new Map();this.seen=new Map()}
 // drops rooms that went quiet, and forgets who posted when
 sweep(){const t=this.now();for(const[c,r]of this.rooms)if(t-r.at>LIMIT.stale)this.rooms.delete(c);for(const[s,l]of this.seen)if(t-l.t>LIMIT.window)this.seen.delete(s)}
 // what a host says about their room; source = where it came from, only used for the limits. Gives back an HTTP status
 post(raw,source=''){this.sweep();const t=this.now(),l=this.seen.get(source)??{t,n:0};this.seen.set(source,l);if(++l.n>LIMIT.posts)return 429;
  const m=clean(raw);if(!m)return 400;const was=this.rooms.get(m.code);
  if(was&&was.key!==m.key)return 403;                                   // only the browser that put a room on the list can change it or take it off
  if(m.gone){this.rooms.delete(m.code);return 204}
  if(!was){if(this.rooms.size>=LIMIT.rooms)return 503;let mine=0;for(const r of this.rooms.values())if(r.source===source)mine++;if(mine>=LIMIT.perSource)return 429}
  this.rooms.set(m.code,{key:m.key,source,at:t,since:was?.since??t,room:m.room});return 204}
 // for visitors: no keys, no sources; rooms with a free place first, then the newest
 list(){this.sweep();return[...this.rooms.values()].sort((a,b)=>(a.room.n>=6)-(b.room.n>=6)||b.since-a.since).slice(0,50).map(r=>r.room)}
}
