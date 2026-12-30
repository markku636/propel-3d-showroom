// A recording of one run, eight pictures a second (three on a long route, so that the browser has room for it), kept in the browser. Used as the see-through rider of the time trial.
const F=['prog','d','lean','steer','v','flags'],Q=[50,50,200,50,20,1];
export class Tape{
 constructor(rate=8){this.rate=rate;this.a=[];this.n=0;this.total=0}
 add(t,p){if(t*this.rate<this.n)return;this.n++;const f=[p.prog,p.d,p.lean,p.steer,p.v,(p.pedal?1:0)+(p.sprint>.5?2:0)];for(let i=0;i<6;i++)this.a.push(Math.round(f[i]*Q[i]))}
 pack(total){return{v:1,total,...(this.rate===8?{}:{rate:this.rate}),a:this.a.join()}}
 static from(o){if(o?.v!==1||typeof o.a!=='string')return null;const t=new Tape(o.rate===3?3:8);t.a=o.a.split(',').map(Number);t.n=t.a.length/6|0;t.total=o.total;return t.n>8&&t.a.every(Number.isFinite)&&t.total>0?t:null}
 get(i,k){return this.a[Math.min(this.n-1,Math.max(0,i))*6+k]/Q[k]}
 // the time at which this run was as far along as prog
 when(prog){let a=0,b=this.n-1;if(prog>=this.get(b,0))return Math.min(this.total,(b+(prog-this.get(b,0))/Math.max(4,this.get(b,4))*this.rate)/this.rate);while(b-a>1){const m=a+b>>1;if(this.get(m,0)<=prog)a=m;else b=m}const p=this.get(a,0),q=this.get(b,0);return(a+(q>p?(prog-p)/(q-p):0))/this.rate}
 // where the rider was at a time, in the form that the drawing code takes
 at(time,T,o){const u=Math.min(this.n-1,Math.max(0,time*this.rate)),i=Math.floor(u),f=u-i,m=k=>this.get(i,k)+(this.get(i+1,k)-this.get(i,k))*f,g=(i,k)=>this.get(i,k),spline=k=>{const a=g(i-1,k),b=g(i,k),c=g(i+1,k),d=g(i+2,k);return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f)};
  let prog=spline(0);const v=m(4),end=time-(this.n-1)/this.rate;if(end>0)prog+=v*Math.min(end,3)*.7;const s=((prog%T.L)+T.L)%T.L,d=spline(1),c=T.at(s,d),slope=(m(0)>0||1)?(this.get(i+1,1)-this.get(i,1))*this.rate:0,fl=this.get(i,5);
  Object.assign(o,{x:c.x,y:c.y,z:c.z,h:Math.atan2(c.tz,c.tx)+Math.atan2(slope,Math.max(3,v)),lean:m(2),steer:m(3),v,wheel:prog/.339,crank:prog/(.339*4)+1,pedal:fl&1,sprint:fl&2?1:0,barAngle:m(3)*.12,cheer:0,look:0,tuck:0});const q=T.at(s,0);o.grade=q.g;o.lean+=q.bank*.6;this.now=o;return o}
}
