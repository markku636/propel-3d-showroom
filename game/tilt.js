// Steering by tilting the phone: the maths, the permission that iPhone asks for, and the switch in the menu and on the pause screen.
import {tr} from './i18n.js?v=01021328';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,RAD=Math.PI/180;
export const DEAD=2.5;                                   // degrees around the middle that do nothing
export const FULL={low:34,mid:25,high:17};               // degrees for the bars all the way over; below the angle at which a phone turns its picture
const LEVEL=[['low',tr('低')],['mid',tr('中')],['high',tr('高')]];

// which way is up, seen from the phone: x to the right edge, y to the top edge, z out of the glass. The compass angle plays no part, and holding the phone upright is no special case
export const up=(beta,gamma)=>{const b=beta*RAD,g=gamma*RAD,c=Math.cos(b);return[-c*Math.sin(g),Math.sin(b),c*Math.cos(g)]};
// the same seen from the picture, which may be turned by 90, 180 or 270 degrees on the phone
export const onScreen=([x,y,z],turn)=>{const t=turn*RAD,c=Math.cos(t),s=Math.sin(t);return[x*c-y*s,x*s+y*c,z]};
// degrees to the right between the middle n and now u. Turning the phone like a steering wheel and lowering one side both count; tipping it towards or away from the face does not
export function lean(n,u){let k=[0,-n[2],n[1]],l=Math.hypot(k[1],k[2]);if(l<.5){k=[0,0,1];l=1}
 return Math.asin(clamp(((n[2]*u[0]-n[0]*u[2])*k[1]+(n[0]*u[1]-n[1]*u[0])*k[2])/l,-1,1))/RAD}
// degrees to the bars, -1 to 1: finer around the middle
export const bars=(deg,full)=>{const t=clamp((Math.abs(deg)-DEAD)/(full-DEAD),0,1);return Math.sign(deg)*t**1.3};
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
// the middle for a way of holding that is new: tipped as it is now, but with both sides level
const level=u=>{const l=Math.hypot(u[1],u[2]);return l>.3?[0,u[1]/l,u[2]/l]:[0,1,0]};

// the middle at the start: as the phone is held, but someone who is already trying out the tilt during the countdown does not end up with a crooked one
const fair=u=>{const l=Math.hypot(u[1],u[2]),m=.2;if(l<.3||Math.abs(u[0])<=m)return u;const k=Math.sqrt(1-m*m)/l;return[Math.sign(u[0])*m,u[1]*k,u[2]*k]};

// From readings to the bars. The middle follows the phone until the race begins and is then kept, one for each way the picture can be turned
export class Aim{
 constructor(){this.u=null;this.at=-1e9;this.clear()}
 clear(){this.mid=new Map();this.flip=0;this.out=0;this.soon=.25}
 hear(beta,gamma,now){if(!Number.isFinite(beta)||!Number.isFinite(gamma))return false;this.u=up(beta,gamma);this.at=now;return true}
 // take the middle anew from how the phone is held when riding goes on
 centre(){this.mid.clear();this.soon=.25;this.out=0}
 steer(dt,now,{turn=0,full=FULL.mid,settle=false}={}){if(!this.u)return 0;
  let s=onScreen(this.u,turn+this.flip);
  // a browser that names the turn the wrong way round: nobody starts with the picture upside down in front of them
  if((settle||this.soon>0)&&s[1]<-.5&&s[2]>0){this.flip^=180;this.mid.clear();s=onScreen(this.u,turn+this.flip)}
  let n=this.mid.get(turn);
  if(settle||this.soon>0){if(!settle)this.soon-=dt;else this.soon=n?0:.25;const k=n?1-Math.exp(-dt/(settle?.35:.1)):1,to=settle?fair(s):s;this.mid.set(turn,n?unit(n.map((v,i)=>v+(to[i]-v)*k)):to);this.out=0;return 0}
  if(!n)this.mid.set(turn,n=level(s));
  // no readings for a while: the phone is asleep or the browser has stopped them, so the bars go back to the middle
  const want=now-this.at>4000?0:bars(lean(n,s),full);
  this.out+=(want-this.out)*(1-Math.exp(-dt/.06));return this.out}}

// how far the picture is turned on the phone. iPhone has always told the first one the right way round
export const turned=()=>{const a=typeof window.orientation==='number'?window.orientation:screen.orientation?.angle||0;return(a%360+360)%360};
export const APPLE=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
const SAY={
 off:tr('按畫面上的左右鈕轉彎。體感是左右傾斜手機來轉彎。'),
 on:tr('左右傾斜手機就能轉彎，左右按鈕會收起來。'),
 wait:tr('正在等手機的傾斜資料。'),
 ask:tr('每次重新打開這一頁，iPhone 都可能再問一次。點「體感」或開始騎，再按「允許」。'),
 denied:tr('沒有拿到動作感測的權限，請先用左右按鈕轉彎。要再試，先把瀏覽器完全關掉再打開這一頁，再點「體感」，出現詢問時按「允許」。'),
 none:tr('這支手機沒有傳來傾斜資料，請用左右按鈕轉彎。可能是瀏覽器關掉了動作感測。'),
 never:tr('這個瀏覽器讀不到手機的傾斜，請用左右按鈕轉彎。')};

export class Tilt{
 // state: off, ask (needs a tap), wait (for the first reading), on, none (no readings come), denied, never
 // watts: tells whether the race runs on real power, where the bike follows the road by itself
 constructor(store,touch,watts=()=>false){this.store=store;this.touch=touch;this.watts=watts;this.aim=new Aim();this.panels=[];this.told='';this.locked=false;
  const E=window.DeviceOrientationEvent;this.E=E;this.must=typeof E?.requestPermission==='function';
  const o=store.get('tilt',{});this.level=FULL[o?.level]?o.level:'mid';this.state=!E?'never':o?.on===true&&touch?(this.must?'ask':'off'):'off';
  this.hear=e=>{if(!this.aim.hear(e.beta,e.gamma,performance.now()))return;if(this.state==='wait'||this.state==='none')this.set('on')};
  if(touch&&E&&o?.on===true&&!this.must)this.listen()}
 get wanted(){return['ask','wait','on','none'].includes(this.state)}
 keep(on=this.wanted){this.store.set('tilt',{on,level:this.level})}
 tune(k){this.level=k;this.keep();this.show()}
 set(s){if(s==='on'&&this.state!=='on')this.aim.centre();this.state=s;this.show()}
 listen(){window.addEventListener('deviceorientation',this.hear);this.set('wait');clearTimeout(this.timer);this.timer=setTimeout(()=>{if(this.state==='wait')this.set('none')},2500)}
 // iPhone shows its question only straight after a tap, and wants it again on every new visit
 async allow(){if(!this.must){this.listen();return true}
  try{const r=await(this.asking??=this.E.requestPermission());if(r==='granted'){this.listen();return true}this.set('denied');this.keep(false)}catch{this.set('ask')}finally{this.asking=null}return false}
 // the one button on the road: to the buttons and back. Whoever taps it again after a no wants to hear why once more
 swap(){if(this.state==='on'||this.state==='wait')return this.off();this.told='';return this.on()}
 async on(){if(this.state==='never'||this.asking)return;await this.allow();if(this.state!=='denied')this.keep(true)}
 off(){window.removeEventListener('deviceorientation',this.hear);clearTimeout(this.timer);this.set('off');this.keep(false);this.free()}
 // called by the buttons that lead to a race, straight from the tap: `then` goes on at once, or after the question has been answered
 ready(then){if(this.state!=='ask'||this.watts())return then?.();this.allow().then(()=>then?.())}
 // adds the tilt to what the keys, buttons and controller say. Whoever presses left or right means it
 steer(k,dt,{settle,live}){if(this.state!=='on'||this.watts()||!live)return k;const t=this.aim.steer(dt,performance.now(),{turn:turned(),full:FULL[this.level],settle});if(!k.left&&!k.right)k[t<0?'left':'right']=Math.abs(t);return k}
 // once for each new state: what the rider has to know on the road
 note(){const s=this.watts()||this.state===this.told?'':this.state;if(s!=='ask'&&s!=='none'&&s!=='denied')return'';this.told=s;return s==='ask'?tr('體感還沒打開，按左下的「按鍵」就能換'):tr('體感不能用，請用左右按鈕轉彎')}
 // the picture stays the way it is while riding. Only in full screen, and not at all on iPhone and iPad
 async hold(mode){this.show();if(mode==='menu'||mode==='garage')return this.free();
  // on the pause screen the phone may be turned; going on keeps it as it is held then
  if(mode==='pause'&&this.locked){this.locked=false;try{screen.orientation.unlock()}catch{}return}if(mode!=='race'||!this.wanted||this.watts()||this.locked&&document.fullscreenElement||APPLE()||!screen.orientation?.lock)return;
  this.locked=true;try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen({navigationUI:'hide'});this.full=true}await screen.orientation.lock(screen.orientation.type)}catch{}
  if(!this.locked)this.free(true)}
 free(force){if(!this.locked&&!this.full&&!force)return;this.locked=false;try{screen.orientation.unlock()}catch{}if(this.full&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});this.full=false}
 // the switch, the same in the menu and on the pause screen
 panel(el,middle){if(!this.touch){el.hidden=true;return}
  el.innerHTML=`<div class="row"><span class="lab">${tr('轉彎')}</span><div class="pick" role="group" aria-label="${tr('轉彎的方式')}"><button type="button" data-on="1">${tr('體感')}</button><button type="button" data-on="0">${tr('螢幕按鍵')}</button></div>${middle?`<button type="button" class="text" data-mid>${tr('重新置中')}</button>`:`<button type="button" class="text" data-try>${tr('試一下')}</button>`}</div><div class="row" data-fine><span class="lab">${tr('靈敏度')}</span><div class="pick" role="group" aria-label="${tr('傾斜靈敏度')}">${LEVEL.map(([k,t])=>`<button type="button" data-level="${k}">${t}</button>`).join('')}</div></div><p class="lab" role="status"></p>`;
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.on==='1'){if(this.state!=='on')this.on()}else if(d.on==='0')this.off();else if(d.level)this.tune(d.level);else if('try'in d)this.trying?.();else if('mid'in d){this.aim.centre();this.show(tr('按「繼續」時，手機怎麼拿就是正中間。'))}});
  this.panels.push(el);this.show()}
 show(extra){this.heard?.();const s=this.state,on=this.wanted;for(const el of this.panels){const q=x=>el.querySelector(x);q('[data-on="1"]').setAttribute('aria-pressed',on);q('[data-on="0"]').setAttribute('aria-pressed',!on);q('[data-on="1"]').disabled=s==='never';q('[data-fine]').hidden=!on;for(const b of el.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',b.dataset.level===this.level);const m=q('[data-mid]');if(m)m.hidden=s!=='on';const y=q('[data-try]');if(y)y.hidden=s!=='on';
   q('p').textContent=extra||(s!=='off'&&this.watts()?tr('用真實功率騎時，車子會自己轉彎，傾斜不會作用。'):SAY[s]+(s!=='on'?'':APPLE()?tr('iPhone 不能鎖定畫面方向，轉太斜時畫面會跟著轉。'):screen.orientation?.lock?tr('騎的時候會用全螢幕，畫面才不會跟著轉。'):''))}}
}
