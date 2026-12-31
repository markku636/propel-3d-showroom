// A QR code for a short link, drawn on the spot so that no other site ever sees the link. Version 5, level L: up to 106 bytes.
const N=37,DATA=108,ECC=26,exp=new Uint8Array(512),log=new Uint8Array(256);for(let i=0,x=1;i<255;i++){exp[i]=exp[i+255]=x;log[x]=i;x<<=1;if(x&256)x^=285}
const times=(a,b)=>a&&b?exp[log[a]+log[b]]:0;
// the check words: what is left of the data after dividing by the generator polynomial
function check(d){let g=[1];for(let i=0;i<ECC;i++){const n=new Array(g.length+1).fill(0);g.forEach((c,j)=>{n[j]^=c;n[j+1]^=times(c,exp[i])});g=n}const r=[...d,...new Array(ECC).fill(0)];for(let i=0;i<d.length;i++){const c=r[i];if(c)g.forEach((q,j)=>r[i+j]^=times(q,c))}return r.slice(d.length)}
// rows of true (dark) and false, or null when the text is too long
export function qr(text){const b=new TextEncoder().encode(text);if(b.length>106)return null;const bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>i&1)};put(4,4);put(b.length,8);for(const v of b)put(v,8);put(0,Math.min(4,DATA*8-bits.length));while(bits.length%8)bits.push(0);
 const d=[];for(let i=0;i<bits.length;i+=8)d.push(parseInt(bits.slice(i,i+8).join(''),2));for(let i=0;d.length<DATA;i++)d.push(i%2?17:236);const all=[...d,...check(d)],M=Array.from({length:N},()=>new Array(N).fill(null)),set=(x,y,v)=>{if(x>=0&&y>=0&&x<N&&y<N)M[y][x]=!!v};
 for(const[X,Y]of[[3,3],[N-4,3],[3,N-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const m=Math.max(Math.abs(x),Math.abs(y));set(X+x,Y+y,m!==2&&m!==4)}
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(30+x,30+y,Math.max(Math.abs(x),Math.abs(y))!==1);
 for(let i=8;i<N-8;i++){set(i,6,i%2===0);set(6,i,i%2===0)}
 // level L with mask 0, and its own check bits
 let f=(1<<3)|0,r=f;for(let i=0;i<10;i++)r=r<<1^((r>>9)*0x537);const F=(f<<10|r)^0x5412,on=i=>F>>i&1;for(let i=0;i<=5;i++)set(8,i,on(i));set(8,7,on(6));set(8,8,on(7));set(7,8,on(8));for(let i=9;i<15;i++)set(14-i,8,on(i));for(let i=0;i<8;i++)set(N-1-i,8,on(i));for(let i=8;i<15;i++)set(8,N-15+i,on(i));set(8,N-8,1);
 let k=0;for(let x=N-1;x>0;x-=2){if(x===6)x=5;for(let t=0;t<N;t++)for(let j=0;j<2;j++){const c=x-j,y=(x+1&2)===0?N-1-t:t;if(M[y][c]!==null)continue;const v=k<all.length*8?all[k>>3]>>7-(k&7)&1:0;k++;M[y][c]=!!(v^((c+y)%2===0?1:0))}}
 return M}
// one path for all dark squares, with the quiet border around it
export const qrPath=M=>{let d='';M.forEach((r,y)=>{for(let x=0;x<N;x++)if(r[x]){let e=x;while(e<N&&r[e])e++;d+=`M${x+4} ${y+4}h${e-x}v1h${x-e}z`;x=e}});return{d,size:N+8}};
