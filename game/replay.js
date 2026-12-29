// The last seconds of a race, kept in memory and shown again behind the result, filmed from the side of the road.
const KEEP=12,N=['x','y','z','lean','crank','wheel','steer','barAngle','grade','v','tuck','cheer','look','sprint','pedal','h'],clamp=(x,a,b)=>x<a?a:x>b?b:x;
export class Replay{
 constructor(){this.clear()}
 clear(){this.f=[];this.on=false}
 add(now,shown,n,me){this.me=me;this.f.push({t:now,r:shown.slice(0,n).map(o=>N.map(k=>+o[k]||0))});while(this.f.length>2&&now-this.f[0].t>KEEP*1000)this.f.shift()}
 // the shots change every few seconds; each camera stands where the player passes in the middle of its shot
 start(now){this.t0=now;const n=this.f.length;this.on=n>40;if(!this.on)return;this.a=this.f[0].t;this.len=this.f[n-1].t-this.a;const k=Math.max(1,Math.round(this.len/3600));this.shots=Array.from({length:k},(_,i)=>{const m=this.sample(this.a+this.len*(i+(i===k-1?.62:.55))/k)[this.me];return{x:m[0],z:m[2],h:m[15],side:i%2?1:-1,kind:i%3}});this.cut=-1}
 sample(t){const F=this.f;let a=0,b=F.length-1;while(b-a>1){const m=a+b>>1;if(F[m].t<=t)a=m;else b=m}const u=clamp((t-F[a].t)/Math.max(1,F[b].t-F[a].t),0,1);return F[a].r.map((p,i)=>p.map((v,k)=>{const w=F[b].r[i][k];if(N[k]!=='h')return v+(w-v)*u;const d=w-v;return v+Math.atan2(Math.sin(d),Math.cos(d))*u}))}
 play(now,shown){if(!this.on)return;const e=(now-this.t0)%(this.len+500);this.q=Math.min(e,this.len-1);const s=this.sample(this.a+this.q);s.forEach((r,i)=>N.forEach((k,j)=>shown[i][k]=r[j]));this.p=s[this.me]}
 camera(cam,T,free,ground){const k=this.shots.length,i=Math.min(k-1,Math.floor(this.q/this.len*k)),c=this.shots[i],p=this.p;
  if(i!==this.cut){this.cut=i;const n=T.near(c.x,c.z),o=T.at(n.s+[2.5,-1,6][c.kind],c.side*(T.wall-[.7,.55,.6][c.kind]));this.y=Math.max(o.y,ground(o.x,o.z))+[.55,1.5,2.4][c.kind];this.c=o;this.fov=0}
  cam.position.set(this.c.x,this.y,this.c.z);const d=Math.hypot(p[0]-this.c.x,p[1]+.8-this.y,p[2]-this.c.z),want=clamp(2*Math.atan(Math.max(1.95,1.3/free)/d)*57.3,13,free<.7?84:56);this.fov=this.fov?this.fov+(want-this.fov)*.12:want;cam.fov=this.fov;cam.up.set(0,1,0);cam.lookAt(p[0]+Math.cos(p[15])*.25,p[1]+.78,p[2]+Math.sin(p[15])*.25);cam.updateProjectionMatrix()}
}
