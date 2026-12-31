// node rider-src/pack.mjs : makes game/rider.json from sculpt.mjs. Needs the npm package meshoptimizer.
// The hands on the brake hoods are the game's own earlier model, kept in old.json; the face is in face.mjs. hi = the player and anyone close by, lo = everyone else.
import fs from 'node:fs';import {MeshoptEncoder as E} from 'meshoptimizer';import {parts} from './sculpt.mjs';
await E.ready;const here=new URL('.',import.meta.url),old=JSON.parse(fs.readFileSync(new URL('old.json',here))),out={};
// the same form as the bikes in models.json: positions in 1/20 mm, normals and marks in bytes, all packed by meshoptimizer
export function pack({v,ix}){const I=new Uint32Array(ix),[map,n]=E.reorderMesh(I,true,true),w=new Array(n);v.forEach((q,i)=>{if(map[i]!==0xffffffff)w[map[i]]=q});const p=new Int16Array(n*4),o=new Int8Array(n*4),a=new Uint8Array(n*8);
 w.forEach((q,i)=>{for(let k=0;k<3;k++){p[i*4+k]=Math.round(q.p[k]*20);o[i*4+k]=Math.round(q.n[k]*127);a[i*8+k]=Math.round(q.mark[k])}a[i*8+5]=q.code*10;a[i*8+6]=Math.round(q.ao*255)});
 const b=(x,s)=>Buffer.from(E.encodeVertexBufferLevel(new Uint8Array(x.buffer),n,s,2,0)).toString('base64');return{n,m:I.length,p:b(p,8),o:b(o,4),i:Buffer.from(E.encodeIndexBuffer(new Uint8Array(I.buffer),I.length,4)).toString('base64'),a:b(a,8)}}
if(process.argv[1]===new URL(import.meta.url).pathname){for(const g of['hi','lo']){const q=parts(g);out[g]={};for(const k in q)out[g][k]=pack(q[k]);out[g].hands=old[g].hands;console.log(g,Object.entries(out[g]).map(([k,m])=>k+' '+m.m/3).join(', '))}
const s=JSON.stringify(out);fs.writeFileSync(new URL('../game/rider.json',here),s);console.log((s.length/1e3).toFixed(0)+' kB')}
