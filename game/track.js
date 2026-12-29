// The three circuits. Each is a closed curve through hand-placed points [x, z, height], in metres. None follows a real road.
export const TRACKS={
 mountain:{name:'山路',half:4.3,wall:6.0,laps:3,pts:[[-70,0,0],[30,0,0],[120,-8,1.5],[192,12,5],[222,66,9],[190,112,13],[128,112,16],[92,146,18.5],[122,196,21],[184,214,23],[206,262,24],[162,306,24],[88,296,22.5],[40,246,20],[-14,226,17],[-72,256,14],[-140,250,11],[-168,196,8],[-132,146,5.5],[-150,96,3],[-186,48,1],[-146,4,0]]},
 coast:{name:'海邊',half:4.8,wall:6.5,laps:3,pts:[[-80,0,0],[40,-2,0],[150,-14,.4],[238,14,1.2],[262,88,2.4],[214,146,3.6],[226,216,3],[184,284,1.6],[92,300,.6],[20,262,.8],[-52,286,1.8],[-128,322,2.6],[-206,284,2],[-226,206,.9],[-184,146,.4],[-212,76,.2],[-168,14,0]]},
 city:{name:'夜景',half:5.0,wall:6.2,laps:3,pts:[[-70,0,0],[40,0,0],[122,0,0],[156,14,0],[166,52,0],[166,96,0],[186,128,0],[222,150,0],[232,190,0],[208,222,0],[160,226,0],[116,212,0],[84,176,0],[44,166,0],[14,192,0],[-6,232,0],[-48,250,0],[-104,246,0],[-134,214,0],[-134,160,0],[-150,118,0],[-172,84,0],[-168,30,0],[-136,2,0]]}};
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
export const wrap=(a,n)=>((a%n)+n)%n;
export class Track{
 constructor(key,rev=false){const D=TRACKS[key];Object.assign(this,{key,rev,...D});const P=rev?[D.pts[0],...D.pts.slice(1).reverse()]:D.pts,m=P.length,raw=[];
  for(let i=0;i<m;i++){const[a,b,c,d]=[-1,0,1,2].map(o=>P[wrap(i+o,m)]);for(let j=0;j<40;j++)raw.push([0,1,2].map(q=>cr(a[q],b[q],c[q],d[q],j/40)))}
  // even spacing of about 1 m along the ground
  const len=[0];for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];len.push(len[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
  const L=this.L=len[raw.length],n=this.n=Math.round(L);this.ds=L/n;for(const k of['x','z','y','tx','tz','k','g','bank'])this[k]=new Float32Array(n);
  for(let i=0,j=0;i<n;i++){const s=i*this.ds;while(len[j+1]<s)j++;const t=(s-len[j])/(len[j+1]-len[j]||1),a=raw[j],b=raw[(j+1)%raw.length];this.x[i]=a[0]+(b[0]-a[0])*t;this.z[i]=a[1]+(b[1]-a[1])*t;this.y[i]=a[2]+(b[2]-a[2])*t}
  const smooth=(A,r,times)=>{for(let q=0;q<times;q++){const B=A.slice();for(let i=0;i<n;i++){let s=0;for(let j=-r;j<=r;j++)s+=B[wrap(i+j,n)];A[i]=s/(2*r+1)}}};
  smooth(this.x,4,3);smooth(this.z,4,3);smooth(this.y,14,3);let area=0;
  for(let i=0;i<n;i++){const a=wrap(i-1,n),b=(i+1)%n,dx=this.x[b]-this.x[a],dz=this.z[b]-this.z[a],l=Math.hypot(dx,dz);this.tx[i]=dx/l;this.tz[i]=dz/l;this.g[i]=(this.y[b]-this.y[a])/l;area+=this.x[i]*this.z[b]-this.x[b]*this.z[i]}
  // k > 0 turns towards the right-hand side (+d); right of the tangent (tx,tz) is (-tz,tx)
  for(let i=0;i<n;i++){const a=wrap(i-2,n),b=(i+2)%n;this.k[i]=Math.asin(Math.max(-1,Math.min(1,this.tx[a]*this.tz[b]-this.tz[a]*this.tx[b])))/(4*this.ds)}smooth(this.k,3,1);
  this.inside=area>0?1:-1;                       // the side (+1 right, -1 left) that lies inside the loop
  for(let i=0;i<n;i++)this.bank[i]=-Math.max(-.07,Math.min(.07,this.k[i]*2.2));smooth(this.bank,8,2);
  // the fastest speed each point allows, looking back from every corner (used by the rivals and by the corner warning)
  this.v=new Float32Array(n)}
 speeds(aLat,brake,vmax){const n=this.n,v=this.v;for(let i=0;i<n;i++)v[i]=Math.min(vmax,Math.sqrt(aLat/Math.max(1e-4,Math.abs(this.k[i]))));for(let q=0;q<2;q++)for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[(i+1)%n]**2+2*brake*this.ds));return v}
 // point, height and direction at distance s, d metres to the right of the centre line
 at(s,d,o={}){const u=wrap(s,this.L)/this.ds,i=Math.floor(u)%this.n,j=(i+1)%this.n,f=u-Math.floor(u),m=A=>A[i]+(A[j]-A[i])*f;o.tx=m(this.tx);o.tz=m(this.tz);const l=Math.hypot(o.tx,o.tz);o.tx/=l;o.tz/=l;o.bank=m(this.bank);o.k=m(this.k);o.g=m(this.g);o.x=m(this.x)-o.tz*d;o.z=m(this.z)+o.tx*d;o.y=m(this.y)+o.bank*d;return o}
 // nearest place on the centre line, searched around a known one so that neighbouring parts of the loop are never mixed up
 // the drawn road is a little higher in the middle and falls away beside it
 crown(d){const a=Math.abs(d),h=this.half;return a<h?.03*(1-a/h):a<h+.6?-.02*(a-h):-.012-.088*Math.min(1,(a-h-.6)/(this.wall-h))}
 near(x,z,i0,r=14){let b=1e18,bi=0;const n=this.n;if(i0==null){for(let i=0;i<n;i++){const q=(x-this.x[i])**2+(z-this.z[i])**2;if(q<b){b=q;bi=i}}}else for(let j=-r;j<=r;j++){const i=wrap(i0+j,n),q=(x-this.x[i])**2+(z-this.z[i])**2;if(q<b){b=q;bi=i}}
  const e=(x-this.x[bi])*this.tx[bi]+(z-this.z[bi])*this.tz[bi],s=wrap(bi*this.ds+Math.max(-this.ds,Math.min(this.ds,e)),this.L),d=-(x-this.x[bi])*this.tz[bi]+(z-this.z[bi])*this.tx[bi];return{i:bi,s,d}}
}
