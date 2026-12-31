// All sound is made on the spot: air, tyres, chain, freewheel, passing riders, breath, spectators with cowbells, sea, birds, and the signals. Nothing is recorded or downloaded.
const rnd=(a,b)=>a+Math.random()*(b-a);
export class Sound{
 constructor(){this.on=true;try{this.on=localStorage.getItem('ride-sound')!=='0'}catch{}}
 // browsers only allow sound after a key press or tap
 wake(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{this.build(new A())}catch{this.ctx=null}}
 build(c){this.ctx=c;this.out=c.createGain();this.out.gain.value=this.on?1.6:0;const lim=c.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=5;lim.attack.value=.004;lim.release.value=.18;this.out.connect(lim).connect(c.destination);
  const N=c.sampleRate*4,b=this.noise=c.createBuffer(1,N,c.sampleRate),d=b.getChannelData(0),k=b.getChannelData(0);for(let i=0;i<N;i++)d[i]=Math.random()*2-1;for(let i=0;i<2000;i++)k[i]=k[i]*(i/2000)+k[N-2000+i]*(1-i/2000);
  // a short room, so that the signals do not sound dry
  const L=c.sampleRate*1.3|0,ir=c.createBuffer(2,L,c.sampleRate);for(let ch=0;ch<2;ch++){const q=ir.getChannelData(ch);let lp=0;for(let i=0;i<L;i++){lp+=(Math.random()*2-1-lp)*.35;q[i]=lp*Math.pow(1-i/L,3.2)}}this.room=c.createGain();this.room.gain.value=.5;const cv=c.createConvolver();cv.buffer=ir;this.room.connect(cv).connect(this.out);
  const loop=(type,f,q,pan=0,hp=0)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rnd(.94,1.06);const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;const p=c.createStereoPanner();p.pan.value=pan;let o=s.connect(fl);if(hp){const h=c.createBiquadFilter();h.type='highpass';h.frequency.value=hp;o=o.connect(h)}o.connect(g).connect(p).connect(this.out);s.start(0,rnd(0,3));return{g:g.gain,f:fl.frequency,p:p.pan}};
  this.windL=loop('bandpass',420,.55,-.75);this.windR=loop('bandpass',470,.55,.75);this.tyre=loop('lowpass',160,.5);this.road=loop('bandpass',1500,.7,0,500);this.chain=loop('bandpass',3100,2.4,.08);this.brake=loop('bandpass',1750,7);this.near=loop('bandpass',900,.6,0,200);this.breath=loop('bandpass',1250,1.6);
  this.crowdL=loop('bandpass',760,.7,-.6);this.crowdR=loop('bandpass',1050,.8,.6);this.sea=loop('lowpass',420,.3,-.2);this.rainL=loop('bandpass',2600,.35,-.7);this.rainR=loop('bandpass',3100,.35,.7);this.patter=loop('lowpass',520,.4,.1);this.next={clap:0,bell:0,bird:0,whoop:0};this.leg=0}
 toggle(){this.on=!this.on;try{localStorage.setItem('ride-sound',this.on?'1':'0')}catch{}this.wake();if(this.ctx)this.out.gain.setTargetAtTime(this.on?1.6:0,this.ctx.currentTime,.05);return this.on}
 // one struck note: pure partials, the higher ones die away sooner
 note(f,len,vol=.2,at=0,parts=[[1,1],[2,.28],[4,.12],[6.3,.04]],pan=0){const c=this.ctx;if(!c)return;const t=c.currentTime+at,p=c.createStereoPanner();p.pan.value=pan;p.connect(this.out);p.connect(this.room);for(const[r,a]of parts){const o=c.createOscillator(),g=c.createGain(),l=len/Math.sqrt(r);o.frequency.value=f*r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*a,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(p);o.start(t);o.stop(t+l+.03)}}
 glide(f,to,len,vol,at=0,pan=0){const c=this.ctx;if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain(),p=c.createStereoPanner();p.pan.value=pan;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+len*.3);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g).connect(p);p.connect(this.out);p.connect(this.room);o.start(t);o.stop(t+len+.02)}
 burst(f,len,vol,type='lowpass',at=0,pan=0,q=.7){const c=this.ctx;if(!c)return;const t=c.currentTime+at,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain(),p=c.createStereoPanner();p.pan.value=pan;s.buffer=this.noise;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(fl).connect(g).connect(p).connect(this.out);s.start(t,rnd(0,3));s.stop(t+len+.02)}
 bell(vol,pan){const f=rnd(520,690),n=2+Math.random()*3|0;for(let i=0;i<n;i++)this.note(f,.16,vol*rnd(.6,1),i*rnd(.15,.19),[[1,1],[1.48,.7],[2.6,.25],[4.1,.12]],pan)}
 event(e){if(!this.ctx)return;const T=e.type;if(T==='beep')this.note(392,.5,.30);if(T==='go'){this.note(784,1.3,.26);this.note(1175,1.1,.12,.01)}
  if(T==='hit'){this.burst(170,.30,.55+.5*e.power);this.burst(900,.10,.30*e.power,'bandpass');this.burst(3200,.07,.12*e.power,'highpass')}if(T==='bump'){this.burst(320,.13,.30+.3*e.power);this.burst(1400,.05,.10,'bandpass')}
  if(T==='lap')[587,880].forEach((f,i)=>this.note(f,.9,.16,i*.13));if(T==='finish')[392,494,587,784].forEach((f,i)=>this.note(f,1.6,.17,i*.11));if(T==='drink'){this.glide(420,760,.09,.10);this.glide(520,920,.10,.09,.12)}if(T==='pass')this.note(988,.5,.07)}
 frame(p,dt,{crowd=0,sea=0,quiet=false,wet=0,rain=0,birds=0,near=null}={}){const c=this.ctx;if(!c)return;const t=c.currentTime,s=Math.min(1.1,p.v/20),set=(k,v,q=.09)=>k.setTargetAtTime(v,t,q);
  // rain: a soft hiss on both sides that swells a little, and a low patter on the road
  const rn=rain*(quiet?.5:1);set(this.rainL.g,rn*(.030+.006*Math.sin(t*.9)),.4);set(this.rainR.g,rn*(.028+.006*Math.sin(t*1.3+2)),.4);set(this.patter.g,rn*.045,.4);
  if(quiet){for(const k of['windL','windR','tyre','road','chain','brake','near','breath'])set(this[k].g,0);set(this.crowdL.g,crowd*.05);set(this.crowdR.g,crowd*.05);set(this.sea.g,sea*.12);return}
  // air: two sides that swell on their own, stronger on the outside of a bend
  const gu=(a,b)=>.78+.22*Math.sin(t*a+b)*Math.sin(t*a*.37+b*2),air=s*s*.36,ln=Math.max(-.5,Math.min(.5,p.lean||0));set(this.windL.g,air*gu(1.7,.4)*(1+ln*.5));set(this.windR.g,air*gu(1.3,2.1)*(1-ln*.5));set(this.windL.f,240+s*620);set(this.windR.f,280+s*700);
  set(this.tyre.g,s*(p.off?.85:.30));set(this.tyre.f,p.off?620:120+s*130);set(this.road.g,s*(p.off?.12:.035+.10*wet));set(this.road.f,p.off?1100:1300+s*900+wet*1600);
  // chain: louder with each push on the pedals
  const push=p.pedal?.55+.45*Math.abs(Math.sin(p.crank||0)):0;set(this.chain.g,push*(.010+.028*s+(p.sprint?.018:0)),.03);set(this.chain.f,2700+s*900);set(this.brake.g,p.braking&&p.v>3?.075*Math.min(1,p.v/10):0);
  // breath when the legs get tired
  const work=Math.max(0,p.sprint?.55:0,.75-(p.power??1)*1.6);this.br=(this.br||0)+dt*(1.1+work*1.5);const w=Math.sin(this.br*Math.PI*2),inb=w>0;set(this.breath.g,work*Math.max(0,Math.abs(w)-.25)*(inb?.05:.085),.05);set(this.breath.f,inb?1700:1050,.05);
  // the closest rider beside or behind: air and chain from that side
  const q=near&&near.d<9?near:null;set(this.near.g,q?.16*s*(1-q.d/9)**2*(1+Math.min(1,Math.abs(q.dv)/3)):0,.06);if(q)set(this.near.p,Math.max(-.9,Math.min(.9,q.side)),.05);
  const cr=crowd*crowd;set(this.crowdL.g,cr*(.15+.05*Math.sin(t*2.3)));set(this.crowdR.g,cr*(.13+.05*Math.sin(t*3.1+1)));set(this.crowdL.f,740+130*Math.sin(t*1.9));set(this.crowdR.f,1060+190*Math.sin(t*2.7+2));set(this.sea.g,sea*(.10+.07*Math.sin(t*.7)));
  const N=this.next;if(crowd>.15){if(t>N.clap){N.clap=t+rnd(.02,.07)/crowd;this.burst(rnd(1100,2300),.035,.10*cr*rnd(.4,1),'bandpass',0,rnd(-.9,.9),1.4)}if(t>N.bell){N.bell=t+rnd(.5,1.5);this.bell(.045*cr,rnd(-.8,.8))}if(t>N.whoop){N.whoop=t+rnd(.8,2.2);const f=rnd(420,640);this.glide(f,f*rnd(1.25,1.6),rnd(.25,.45),.016*cr,0,rnd(-.8,.8))}}
  if(birds&&t>N.bird){N.bird=t+rnd(2.5,7);const n=2+Math.random()*4|0,f=rnd(2600,3900),pn=rnd(-.9,.9),v=rnd(.006,.014);for(let i=0;i<n;i++)this.glide(f*rnd(.94,1.1),f*rnd(1.05,1.35),rnd(.05,.10),v,i*rnd(.10,.15),pn)}
  // freewheel: a small metal tick for every few degrees the wheel turns while the legs rest
  if(!p.pedal&&p.v>.8){this.click=(this.click||0)+p.v*dt/.339*36/(2*Math.PI)*.55;let n=0;while(this.click>1&&n<3){this.click--;n++;const a=Math.random()*dt;this.burst(4300,.012,.10,'bandpass',a,.05,3);this.burst(7800,.006,.05,'highpass',a,.05)}if(this.click>1)this.click=0}}
}
