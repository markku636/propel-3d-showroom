// Packed models: gives back every point, normal and mark exactly as they were made, from about a fifth of the size they had as text.
// A triangle usually shares an edge with one just before it, so most points can be guessed from their neighbours; only the difference is stored, and an adaptive arithmetic coder writes down how likely each bit was.
// The same function below packs and unpacks: whatever C.bit returns is the bit that counts. The game only holds the unpacking half; the packing half is in bike-src/pack.mjs.
const BLOCK=100,KIND={topo:0,rank:64,rot:384,seen:400,fan:416,far:480,dup:500,dupRank:520,gap:600,pos:700,nrm:5000,ao:9000,tint:10400,tintNew:10500,uv:11000,mark:12000,END:16000};export const SPACE=KIND.END;
export class Reader{
 constructor(b){this.b=b;this.at=4;this.v=b[0]<<24|b[1]<<16|b[2]<<8|b[3];this.r=0x7fffffff;this.p=new Uint16Array(KIND.END).fill(2048);this.q=new Uint16Array(KIND.END).fill(2048)}
 bit(c){const p=this.p[c],q=this.q[c],s=(this.r>>>12)*((p+q)>>>1);let x;if(this.v<s){this.r=s;this.p[c]=p+((4096-p)>>4);this.q[c]=q+((4096-q)>>7);x=0}else{this.v-=s;this.r-=s;this.p[c]=p-(p>>4);this.q[c]=q-(q>>7);x=1}
  while(this.r<0x800000){this.v=this.v<<8|this.b[this.at++]|0;this.r<<=8}return x}}
// a number of either sign: how many bits it has, then its sign, then the bits
function num(C,c,v){const a=v<0?-v:v,k=32-Math.clz32(a);let n=0;while(n<18&&C.bit(c+n,k>n?1:0))n++;if(!n)return 0;const s=C.bit(c+18,v<0?1:0);let x=1;for(let i=n-2,j=0;i>=0;i--,j++){const b=C.bit(j===0?c+20+n:j===1?c+40+n*2+(x&1):c+80+i,a>>i&1);x=x<<1|b}return s?-x:x}
function sym(C,c,v,bits){let x=1;for(let i=bits-1;i>=0;i--)x=x<<1|C.bit(c+x,v>>i&1);return x-(1<<bits)}
const level=a=>{a=a<0?-a:a;return a<1?0:a<3?1:a<7?2:a<17?3:a<50?4:5};
// C = reader or writer, n and m = how many points and triangle corners, M = the model to pack (left out when unpacking), has = which marks it carries
export function model(C,n,m,has,M){
 const P=new Int16Array(n*4),N=new Int8Array(n*4),I=new Uint32Array(m),A=has.a?new Uint8Array(n*8):null,U=has.u?new Uint16Array(n*2):null,W=new Int32Array(n),i0=M?.i,p0=M?.p;
 // first the triangles and the places of their points. E = the latest open edges: from, to, and the corner across
 const LIM=64,Ea=new Int32Array(LIM+4),Eb=new Int32Array(LIM+4),Ed=new Int32Array(LIM+4);let ne=0,next=0,welds=0,was=0,wasR=0,gapAt=0;
 const pa=new Int32Array(n).fill(-1),pb=new Int32Array(n).fill(-1),pd=new Int32Array(n).fill(-1),at=new Int32Array(n),head=new Int32Array(n).fill(-1),nx=new Int32Array(m*2),to=new Int32Array(m*2),op=new Int32Array(m*2);let he=0;   // for every place: the places next to it
 const cand=new Int32Array(16),res=[0,0,0];let find=null;if(M)find=new Map();const key=i=>p0[i*4]+','+p0[i*4+1]+','+p0[i*4+2];
 const drop=e=>{ne--;for(let i=e;i<ne;i++){Ea[i]=Ea[i+1];Eb[i]=Eb[i+1];Ed[i]=Ed[i+1]}},push=(a,b,d)=>{if(ne===LIM){Ea.copyWithin(0,1);Eb.copyWithin(0,1);Ed.copyWithin(0,1);ne--}Ea[ne]=a;Eb[ne]=b;Ed[ne++]=d};
 const link=(a,b,d)=>{to[he]=b;op[he]=d;nx[he]=head[a];head[a]=he++};
 // a new point v next to a and b (or -1), d = the corner across the shared edge (or -1)
 const place=(v,a,b,d)=>{pa[v]=a;pb[v]=b;pd[v]=d;const wa=a<0?-1:W[a],wb=b<0?-1:W[b];let nc=0;
  for(const w of[wa,wb])if(w>=0)for(let e=head[w],t=0;e>=0&&nc<16&&t<40;e=nx[e],t++){const x=to[e];if(x===wa||x===wb)continue;let k=0;while(k<nc&&cand[k]!==x)k++;if(k===nc)cand[nc++]=x}
  const sit=a<0?0:b<0?1:d>=0?2:3,w0=M?find.get(key(v))??-1:-1,dup=C.bit(KIND.dup+sit*3+Math.min(2,was),w0>=0?1:0);was=dup?Math.min(2,was+1):0;
  if(dup){let k=0,g=0;if(M){while(k<nc&&cand[k]!==w0)k++}while(g<nc&&C.bit(KIND.dupRank+sit*18+g,k>g?1:0))g++;let w=g<nc?cand[g]:gapAt+1+num(C,KIND.gap,w0-gapAt-1);if(g>=nc)gapAt=w;W[v]=w;const f=at[w]*4;P[v*4]=P[f];P[v*4+1]=P[f+1];P[v*4+2]=P[f+2];return}
  let D=-1;if(wa>=0&&wb>=0){if(d>=0)D=W[d];else for(let e=head[wa],t=0;e>=0&&t<40;e=nx[e],t++)if(to[e]===wb){D=op[e];break}}
  const s=sit===3&&D>=0?4:sit;let l=level(res[0])+level(res[1])+level(res[2])>>1;for(let k=0;k<3;k++){const g=wa<0?(v?P[v*4-4+k]:0):wb<0?P[a*4+k]:D>=0?P[a*4+k]+P[b*4+k]-P[at[D]*4+k]:P[b*4+k],r=num(C,KIND.pos+(s*8+l)*BLOCK,M?p0[v*4+k]-g:0);P[v*4+k]=g+r;l=Math.min(7,level(r)+(k?l>>1:level(res[1])>>1));res[k]=r}
  W[v]=welds;at[welds]=v;if(M)find.set(key(v),welds);welds++};
 for(let t=0;t<m;t+=3){let e=-1,r=0,a,b,c,d=-1;
  if(M){for(let k=ne-1;k>=0&&e<0;k--)for(let q=0;q<3;q++)if(i0[t+q]===Ea[k]&&i0[t+(q+1)%3]===Eb[k]){e=k;r=q;break}}
  let g=0;const want=e<0?63:ne-1-e;g=sym(C,KIND.rank+Math.min(3,wasR)*64,want>62?63:want,6);if(want>62)e=-1;wasR=g>62?3:g>2?2:g?1:0;
  if(g<63){e=ne-1-g;r=sym(C,KIND.rot,r,2);a=Ea[e];b=Eb[e];d=Ed[e];drop(e);c=M?i0[t+(r+2)%3]:0;const old=C.bit(KIND.seen+wasR,c<next?1:0);
   if(!old){c=next++;place(c,a,b,d)}
   else{let k=0,hit=-1;for(let j=ne-1;j>=0;j--){const x=Ea[j]===b?Eb[j]:Eb[j]===a?Ea[j]:-1;if(x<0||x===a||x===b)continue;if(C.bit(KIND.fan+Math.min(k,20),x===c?0:1)===0){hit=x;break}if(++k>40)break}if(hit<0)c=next-1-num(C,KIND.far,next-1-c);else c=hit;
    for(let j=ne-1;j>=0;j--)if(Ea[j]===b&&Eb[j]===c||Ea[j]===c&&Eb[j]===a)drop(j)}}
  else{const v=[0,0,0];r=0;for(let k=0;k<3;k++){const x=M?i0[t+k]:0;if(C.bit(KIND.seen+8+k,x<next?1:0))v[k]=next-1-num(C,KIND.far,next-1-x);else{v[k]=next++;place(v[k],k?v[k-1]:-1,k>1?v[0]:-1,-1)}}[a,b,c]=v}
  I[t+r]=a;I[t+(r+1)%3]=b;I[t+(r+2)%3]=c;push(c,b,a);push(a,c,b);if(d<0)push(b,a,c);
  const x=W[a],y=W[b],z=W[c];link(x,y,z);link(y,x,z);link(y,z,x);link(z,y,x);link(z,x,y);link(x,z,y)}
 
 // the normals: what the faces around a point say, and the small difference to what the maker of the model wrote down
 {const F=new Float64Array(n*3);for(let t=0;t<m;t+=3){const a=I[t],b=I[t+1],c=I[t+2],ax=P[a*4],ay=P[a*4+1],az=P[a*4+2],ux=P[b*4]-ax,uy=P[b*4+1]-ay,uz=P[b*4+2]-az,vx=P[c*4]-ax,vy=P[c*4+1]-ay,vz=P[c*4+2]-az,x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z)||1,w=1/Math.sqrt(l);for(const i of[a,b,c]){F[i*3]+=x*w;F[i*3+1]+=y*w;F[i*3+2]+=z*w}}
  let l=0;const g=[0,0,0],o0=M?.o;for(let i=0;i<n;i++){const x=F[i*3],y=F[i*3+1],z=F[i*3+2],q=127/(Math.sqrt(x*x+y*y+z*z)||1);g[0]=Math.round(x*q);g[1]=Math.round(y*q);g[2]=Math.round(z*q);const X=Math.abs(g[0]),Y=Math.abs(g[1]),Z=Math.abs(g[2]),k=X>=Y&&X>=Z?0:Y>=Z?1:2,u=(k+1)%3,v=(k+2)%3;let rs=0;
   const r1=num(C,KIND.nrm+l*BLOCK,M?o0[i*4+u]-g[u]:0);N[i*4+u]=g[u]+r1;const r2=num(C,KIND.nrm+(6+Math.min(5,l+level(r1)>>1))*BLOCK,M?o0[i*4+v]-g[v]:0);N[i*4+v]=g[v]+r2;
   const h=Math.sqrt(Math.max(0,16129-N[i*4+u]**2-N[i*4+v]**2)),s=g[k]<0?-1:1,p=Math.round(h)*s,r3=num(C,KIND.nrm+(12+Math.min(5,level(r1)+level(r2)>>1))*BLOCK,M?o0[i*4+k]-p:0);N[i*4+k]=p+r3;l=Math.min(5,level(r1)+level(r2)+l>>1)}}
 // the marks: bytes 0 to 5 say what a point is made of, mostly the same as next door; byte 6 is how open to the sky it is
 if(A){const a0=M?.a,L=[],S=new Int32Array(n);let l=0;for(let i=0;i<n;i++){const f=pa[i]<0?i-1:pa[i],h=pb[i]<0?f:pb[i],w=at[W[i]],q=w<i?w:-1;
   let same=0;const like=q>=0?q:f;if(M){let k=0;for(;k<L.length;k++){let e=true;for(let j=0;j<6;j++)if(L[k][j]!==a0[i*8+j]){e=false;break}if(e)break}S[i]=k;}
   const cs=f<0?-1:S[f],ch=h<0?-1:S[h],cq=q<0?-1:S[q],ct=(q>=0?2:0)+(cs===ch?1:0);let k=S[i];
   if(cs>=0&&!C.bit(KIND.tint+ct,k===cs?0:1))k=cs;else if(cq>=0&&cq!==cs&&!C.bit(KIND.tint+8+ct,k===cq?0:1))k=cq;else{k=C.bit(KIND.tint+16,k===L.length?1:0)?L.length:num(C,KIND.tintNew,k);}
   if(k===L.length){const e=[];const b=cs>=0?L[cs]:[0,0,0,0,0,0];for(let j=0;j<6;j++)e.push(b[j]+num(C,KIND.mark+j*BLOCK,M?a0[i*8+j]-b[j]:0));L.push(e)}
   S[i]=k;for(let j=0;j<6;j++)A[i*8+j]=L[k][j];
   const d=pd[i],x=f<0?215:A[f*8+6],y=h<0?x:A[h*8+6];let g=x+y>>1;if(d>=0)g=(x+y)*3-A[d*8+6]*2+2>>2;if(g<0)g=0;if(g>255)g=255;if(q>=0&&W[f]!==W[q])g=A[q*8+6];const r=num(C,KIND.ao+(l+(q>=0?6:0))*BLOCK,M?a0[i*8+6]-g:0);A[i*8+6]=g+r;l=level(r)}}
 if(U)for(let i=0;i<n;i++)for(let k=0;k<2;k++){const a=pa[i],b=pb[i],d=pd[i],g=a<0?0:b<0?U[a*2+k]:d<0?U[b*2+k]:U[a*2+k]+U[b*2+k]-U[d*2+k],r=num(C,KIND.uv+k*BLOCK,M?M.u[i*2+k]-g:0);U[i*2+k]=g+r}
 return{n,m,p:P,o:N,i:I,a:A,u:U}}

// A file: how long its list of contents is (4 bytes), the list as JSON, then the models one after the other. Gives back what the graphics card wants: places in millimetres, normals, colours.
export function unpack(buf){const b=new Uint8Array(buf),v=new DataView(buf),h=v.getUint32(0,true),list=JSON.parse(new TextDecoder().decode(b.subarray(4,4+h)));let at=4+h;const out={};
 for(const[path,n,m,has,len,size]of list){const o=model(new Reader(b.subarray(at,at+len)),n,m,{a:has.includes('a'),u:has.includes('u')});at+=len;const r=out[path]={pos:new Float32Array(n*3),nrm:new Int8Array(n*3),ix:n<65536?new Uint16Array(o.i):o.i};if(size)r.size=size;
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){r.pos[i*3+k]=o.p[i*4+k]/20;r.nrm[i*3+k]=o.o[i*4+k]}
  if(o.a){const c=r.col=new Uint8Array(n*3),q=r.mr=new Uint8Array(n*2),t=r.tint=new Uint8Array(n*2);for(let i=0;i<n;i++){c.set(o.a.subarray(i*8,i*8+3),i*3);q[i*2]=o.a[i*8+3];q[i*2+1]=o.a[i*8+4];t[i*2]=o.a[i*8+5];t[i*2+1]=o.a[i*8+6]}}
  if(o.u)r.uv=o.u}
 return out}
// Unpacking takes a moment, so it happens beside the page, in up to two workers that run this same file. Where a page may not start workers it happens in the page itself.
const inWorker=typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope;
if(inWorker)onmessage=({data:[id,buf]})=>{try{const out=unpack(buf);postMessage([id,out],[...new Set(Object.values(out).flatMap(o=>Object.values(o)).filter(a=>a.buffer).map(a=>a.buffer))])}catch(e){postMessage([id,null,String(e)])}};
let crew=null,jobs=new Map(),count=0;
function hire(){if(crew)return;crew=[];try{for(let i=0;i<Math.min(2,Math.max(1,(navigator.hardwareConcurrency||2)-1));i++){const w=new Worker(import.meta.url,{type:'module'});w.onmessage=({data:[id,out]})=>{const j=jobs.get(id);if(!j)return;jobs.delete(id);w.load--;out?j.ok(out):j.self()};w.onerror=()=>{crew=crew.filter(x=>x!==w);for(const[id,j]of jobs)if(j.w===w){jobs.delete(id);j.self()}};w.load=0;crew.push(w)}}catch{crew=[]}}
// fetches a file; onto(n) hears how many bytes have come since the last time. A line that has gone silent is given up, and everything is tried once more before it counts as failed
export async function pull(url,onto=()=>{},quiet=20000){for(let go=0;;go++){let n=0,t,stop=new AbortController();const wake=()=>{clearTimeout(t);t=setTimeout(()=>stop.abort(),quiet)};try{wake();const r=await fetch(url,{signal:stop.signal});if(!r.ok)throw new Error(url+' '+r.status);let b;if(r.body){const rd=r.body.getReader(),l=[];for(;;){const{done,value}=await rd.read();if(done)break;wake();l.push(value);n+=value.length;onto(value.length)}b=new Uint8Array(n);let at=0;for(const p of l){b.set(p,at);at+=p.length}b=b.buffer}else{b=await r.arrayBuffer();onto(n=b.byteLength)}clearTimeout(t);return b}catch(e){clearTimeout(t);onto(-n);if(go)throw e;await new Promise(r=>setTimeout(r,800))}}}
export const pullJSON=async(url,onto)=>JSON.parse(new TextDecoder().decode(await pull(url,onto)));
// loads one packed file
export async function fetchModels(url,onto){hire();const buf=await pull(url,onto);
 const w=crew.reduce((a,b)=>!a||b.load<a.load?b:a,null);if(!w)return unpack(buf);return new Promise((ok,no)=>{const id=++count,j={ok,w,self:()=>{try{ok(unpack(buf))}catch(e){no(e)}}};jobs.set(id,j);w.load++;w.postMessage([id,buf])})}
