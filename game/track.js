// The circuits: three short ones, and in the same three places a long one. Each is a closed curve through hand-placed points [x, z, height], in metres. None follows a real road.
// place: whose land, plants and light it uses (its own name when left out). gates: sprint points in each lap of a shared race
import {tr,later} from './i18n.js?v=01020340';
export const TRACKS={
 mountain:{name:later('山路'),half:4.3,wall:6.0,laps:3,pts:[[-70,0,0],[30,0,0],[120,-8,1.5],[192,12,5],[222,66,9],[190,112,13],[128,112,16],[92,146,18.5],[122,196,21],[184,214,23],[206,262,24],[162,306,24],[88,296,22.5],[40,246,20],[-14,226,17],[-72,256,14],[-140,250,11],[-168,196,8],[-132,146,5.5],[-150,96,3],[-186,48,1],[-146,4,0]]},
 coast:{name:later('海邊'),half:4.8,wall:6.5,laps:3,pts:[[-80,0,0],[40,-2,0],[150,-14,.4],[238,14,1.2],[262,88,2.4],[214,146,3.6],[226,216,3],[184,284,1.6],[92,300,.6],[20,262,.8],[-52,286,1.8],[-128,322,2.6],[-206,284,2],[-226,206,.9],[-184,146,.4],[-212,76,.2],[-168,14,0]]},
 city:{name:later('夜景'),half:5.0,wall:6.2,laps:3,pts:[[-70,0,0],[40,0,0],[122,0,0],[156,14,0],[166,52,0],[166,96,0],[186,128,0],[222,150,0],[232,190,0],[208,222,0],[160,226,0],[116,212,0],[84,176,0],[44,166,0],[14,192,0],[-6,232,0],[-48,250,0],[-104,246,0],[-134,214,0],[-134,160,0],[-150,118,0],[-172,84,0],[-168,30,0],[-136,2,0]]},
 // up from the valley in four long hairpin legs, along a ridge and down the other side
 mountainL:{name:later('翻山長路'),place:'mountain',long:true,gates:3,half:4.3,wall:6.0,laps:1,pts:[[-70,0,0],[60,0,.5],[200,-14,2],[340,10,4],[470,60,7],[560,150,11],[590,270,16],[540,380,22],[420,420,29],[290,428,36],[215,452,41],[212,506,44.5],[300,532,50],[430,520,58],[540,533,65],[592,570,69],[585,622,72.5],[500,646,78],[370,640,86],[250,658,93.5],[204,702,97.5],[228,752,101],[330,768,107],[460,755,115],[580,780,123],[670,850,130],[690,960,136],[620,1050,140],[490,1085,141],[360,1060,138],[240,1100,140],[110,1130,137],[-20,1090,132],[-130,1120,126],[-260,1150,117],[-390,1100,107],[-440,1000,97],[-380,910,88],[-260,880,80],[-170,810,72],[-210,720,63],[-330,690,55],[-450,700,47],[-560,640,39],[-590,530,31],[-520,440,25],[-400,420,20],[-300,370,16],[-290,270,12.5],[-380,200,9],[-480,150,6],[-470,50,3],[-360,5,1],[-210,-6,0]]},
 // three headlands with bays between them, never flat for long and never steep
 coastL:{name:later('海岸長路'),place:'coast',long:true,gates:3,half:4.8,wall:6.5,laps:1,pts:[[-80,0,.8],[60,-4,.8],[210,-30,1.2],[370,-10,2.2],[500,50,4],[620,30,7],[760,-10,12],[900,30,18],[990,130,23],[1010,260,24],[950,370,20],[960,490,14],[1060,590,9],[1090,720,5],[1010,830,2.5],[880,860,1.4],[770,820,1.2],[660,850,1.8],[600,960,3],[500,1050,5.5],[370,1060,10],[270,990,16],[160,960,21],[50,1010,23],[-40,1100,21],[-170,1130,15],[-300,1080,9],[-380,980,5],[-490,940,2.8],[-620,980,1.6],[-750,1010,1.8],[-880,960,3],[-950,850,5.5],[-930,720,10],[-850,620,14],[-870,500,16],[-970,400,12],[-1010,280,7],[-950,170,3],[-830,110,1.4],[-690,130,.8],[-570,90,.6],[-460,20,.6],[-330,-20,.6],[-200,-14,.6]]},
 // round the harbour: flat, long straights, every bend a street corner
 cityL:{name:later('環港夜路'),place:'city',long:true,gates:3,half:5.0,wall:6.2,laps:1,pts:[[-70,0,0],[40,0,0],[160,0,0],[290,0,0],[400,0,0],[448,12,0],[464,54,0],[464,130,0],[466,220,0],[482,266,0],[528,288,0],[610,296,0],[720,298,0],[806,302,0],[848,322,0],[862,366,0],[862,460,0],[846,520,0],[800,546,0],[710,552,0],[610,556,0],[524,564,0],[482,588,0],[466,634,0],[458,710,0],[440,768,0],[396,794,0],[310,800,0],[210,798,0],[150,782,0],[124,738,0],[116,660,0],[98,600,0],[54,576,0],[-20,570,0],[-104,572,0],[-154,592,0],[-176,640,0],[-184,710,0],[-204,764,0],[-250,786,0],[-340,790,0],[-450,788,0],[-520,776,0],[-552,734,0],[-556,650,0],[-544,560,0],[-508,500,0],[-452,468,0],[-420,420,0],[-432,366,0],[-480,336,0],[-570,326,0],[-650,310,0],[-684,268,0],[-690,190,0],[-680,120,0],[-640,78,0],[-570,58,0],[-470,40,0],[-350,14,0],[-200,0,0]]}};
// zh: the name as the records of rides keep it; name: as it is shown
for(const T of Object.values(TRACKS)){T.zh=T.name;T.name=tr(T.name)}
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
export const wrap=(a,n)=>((a%n)+n)%n;
export class Track{
 constructor(key,rev=false){const D=TRACKS[key];Object.assign(this,{key,rev,place:key,gates:1,...D});const P=rev?[D.pts[0],...D.pts.slice(1).reverse()]:D.pts,m=P.length,raw=[];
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
 // the real climbs, in riding order: at least 250 m long and 3 % on average. A short dip does not end one
 get climbs(){if(this.up_)return this.up_;const n=this.n,y=this.y,l=[];let a=-1,top=0;const end=()=>{const len=(top-a)*this.ds,h=y[top]-y[a];if(a>=0&&len>=250&&h/len>=.03)l.push({from:a*this.ds,to:top*this.ds,len,h});a=-1};
  for(let i=0;i<n;i++){if(a<0){if(this.g[i]>.03){a=top=i}}else if(y[i]>y[top])top=i;else if(y[top]-y[i]>2.5||(i-top)*this.ds>200)end()}end();return this.up_=l}
 speeds(aLat,brake,vmax){const n=this.n,v=this.v;for(let i=0;i<n;i++)v[i]=Math.min(vmax,Math.sqrt(aLat/Math.max(1e-4,Math.abs(this.k[i]))));for(let q=0;q<2;q++)for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[(i+1)%n]**2+2*brake*this.ds));return v}
 // point, height and direction at distance s, d metres to the right of the centre line
 at(s,d,o={}){const u=wrap(s,this.L)/this.ds,i=Math.floor(u)%this.n,j=(i+1)%this.n,f=u-Math.floor(u),m=A=>A[i]+(A[j]-A[i])*f;o.tx=m(this.tx);o.tz=m(this.tz);const l=Math.hypot(o.tx,o.tz);o.tx/=l;o.tz/=l;o.bank=m(this.bank);o.k=m(this.k);o.g=m(this.g);o.x=m(this.x)-o.tz*d;o.z=m(this.z)+o.tx*d;o.y=m(this.y)+o.bank*d;return o}
 // nearest place on the centre line, searched around a known one so that neighbouring parts of the loop are never mixed up
 // the drawn road is a little higher in the middle and falls away beside it
 crown(d){const a=Math.abs(d),h=this.half;return a<h?.03*(1-a/h):a<h+.6?-.02*(a-h):-.012-.088*Math.min(1,(a-h-.6)/(this.wall-h))}
 near(x,z,i0,r=14){let b=1e18,bi=0;const n=this.n;if(i0==null){for(let i=0;i<n;i++){const q=(x-this.x[i])**2+(z-this.z[i])**2;if(q<b){b=q;bi=i}}}else for(let j=-r;j<=r;j++){const i=wrap(i0+j,n),q=(x-this.x[i])**2+(z-this.z[i])**2;if(q<b){b=q;bi=i}}
  const e=(x-this.x[bi])*this.tx[bi]+(z-this.z[bi])*this.tz[bi],s=wrap(bi*this.ds+Math.max(-this.ds,Math.min(this.ds,e)),this.L),d=-(x-this.x[bi])*this.tz[bi]+(z-this.z[bi])*this.tx[bi];return{i:bi,s,d}}
}
