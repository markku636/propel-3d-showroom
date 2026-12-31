// A small service for the game's list of open rooms: GET /rooms gives the list, POST /rooms is the host's report. See ../README.md
import {DurableObject} from 'cloudflare:workers';
import {Book,LIMIT} from './book.js';
const ok=(o,env)=>!!o&&((env.ORIGINS||'').split(',').includes(o)||env.LOCAL==='1'&&/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(o));
const head=o=>({'access-control-allow-origin':o,vary:'origin','cache-control':'no-store','x-content-type-options':'nosniff'});
export default{async fetch(q,env){const u=new URL(q.url),o=q.headers.get('origin');if(u.pathname!=='/rooms')return new Response('not found',{status:404});if(!ok(o,env))return new Response('',{status:403});
 if(q.method==='OPTIONS')return new Response(null,{status:204,headers:{...head(o),'access-control-allow-methods':'GET, POST','access-control-max-age':'86400'}});
 const book=env.BOOK.get(env.BOOK.idFromName('all'));
 try{
  if(q.method==='GET')return Response.json({rooms:await book.list()},{headers:head(o)});
  if(q.method==='POST'){if(+(q.headers.get('content-length')??0)>LIMIT.bytes)return new Response(null,{status:413,headers:head(o)});const text=await q.text();let m=null;if(text.length<=LIMIT.bytes)try{m=JSON.parse(text)}catch{}
   return new Response(null,{status:await book.post(m,q.headers.get('cf-connecting-ip')??''),headers:head(o)})}
 }catch{return new Response(null,{status:503,headers:head(o)})}
 return new Response(null,{status:405,headers:head(o)})}};
// one object holds the list, so every visitor sees the same one. It never writes to its storage
export class RoomBook extends DurableObject{book=new Book();list(){return this.book.list()}post(m,source){return this.book.post(m,source)}}
