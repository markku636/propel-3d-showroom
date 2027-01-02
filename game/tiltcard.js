// The card before the first ride on a phone: steer by tilting or with the buttons on the screen. After tilt it can be tried and centered. Tilt does the work, this shows it.
import {tr,LANG} from './i18n.js?v=01021401';
const LEVEL=[['low',tr('低')],['mid',tr('中')],['high',tr('高')]],ENOUGH=.3;   // share of the bars that counts as having tried a side
// what the card shows for each state of the tilt
export const stage=s=>({off:'intro',ask:'intro',wait:'wait',on:'try',none:'none',denied:'denied'})[s]||'';
// whether somebody about to ride is asked at all. Not where the tilt is on or cannot be, and not again after choosing
export const offer=({touch,state,watts,pad,asked,skip})=>!!touch&&state==='off'&&!watts&&!pad&&!asked&&!skip;
const HELP={
 denied:[tr('把瀏覽器完全關掉'),tr('重新打開這個遊戲'),tr('再選「體感」，iPhone 詢問時按「允許」')],
 none:[tr('在瀏覽器的網站設定裡，允許「動作感應器」'),tr('重新整理這一頁，再打開一次'),tr('如果是在 LINE 或 Facebook 裡打開的，改用 Safari 或 Chrome')]};
const TEXT={
 intro:()=>[tr('你想怎麼轉彎？'),tr('體感是像握把手一樣左右傾斜手機。按鍵是按畫面上的左右兩顆鈕。'),tr('體感')],
 wait:()=>[tr('正在打開'),tr('拿著手機等一下。'),''],
 try:c=>[c.left&&c.right?tr('很好，可以出發了'):tr('試試看'),c.left&&c.right?tr('覺得太靈敏或太鈍，可以在這裡調整。'):tr('往左斜，再往右斜，看手把跟著轉。'),c.then?tr('開始騎'):tr('完成')],
 denied:()=>[tr('手機沒有允許體感'),tr('照這三步就能打開，也可以先用按鍵騎。'),tr('再試一次')],
 none:()=>[tr('收不到手機的傾斜'),tr('可能是瀏覽器關掉了感測。可以這樣打開，也可以先用按鍵騎。'),tr('再試一次')]};
export class TiltCard{
 // pad: whether a game controller is connected
 constructor(el,tilt,store,{pad=()=>false}={}){this.el=el;this.tilt=tilt;this.store=store;this.pad=pad;this.then=null;this.left=this.right=this.skip=false;
  el.innerHTML=`<div class="l-pic" aria-hidden="true"><svg viewBox="-60 -60 120 120"><g><rect x="-50" y="-27" width="100" height="54" rx="9"/><path d="M-40-7v14M-24 15C-8 15-6-12 24-12"/></g></svg><div class="l-bar"><i></i></div></div><div class="l-say"><h2 id="tc-title" tabindex="-1" autofocus></h2><p role="status"></p><ol></ol><div class="l-tune"><div class="row"><span class="lab">${tr('靈敏度')}</span><div class="pick" role="group" aria-label="${tr('傾斜靈敏度')}">${LEVEL.map(([k,t])=>`<button type="button" data-level="${k}">${t}</button>`).join('')}</div></div><button type="button" class="text" data-do="mid">${tr('重新置中')}</button></div><p class="lab" data-note></p><div class="acts"><button type="button" class="main" data-do="go"></button><button type="button" class="text" data-do="no"></button></div></div>`;
  el.addEventListener('click',e=>{const b=e.target.closest('button'),d=b?.dataset;if(!d)return;if(d.level)tilt.tune(d.level);else if(d.do==='mid'){tilt.aim.centre();this.left=this.right=false;this.show()}else if(d.do==='no')this.buttons();else if(d.do==='go')this.now==='try'?this.done():tilt.on()});
  el.addEventListener('close',()=>{this.then=null});tilt.heard=()=>this.show()}
 get now(){return stage(this.tilt.state)}
 // on the way to a ride, straight from the tap: `then` goes on at once, or when the card is done with
 before(then){const t=this.tilt,bad=()=>t.state==='denied'&&!this.skip?this.open(then):then();
  if(t.state==='ask')return t.ready(bad);
  if(offer({touch:t.touch,state:t.state,watts:t.watts(),pad:this.pad(),asked:this.store.get('steer-asked',false)===true,skip:this.skip}))return this.open(then);then()}
 open(then=null){if(!this.now)return then?.();this.then=then;this.left=this.right=false;if(!this.el.open)this.el.showModal();this.show();this.watch()}
 // closing without a choice, such as by the back gesture or because a race in a room begins, leaves everything as it is
 close(){this.then=null;if(this.el.open)this.el.close()}
 finish(){const then=this.then;this.close();then?.()}
 done(){this.store.set('steer-asked',true);this.finish()}
 // a phone that said no is asked again on the next visit, because that is when it can say yes
 buttons(){const free=this.now==='intro'||this.now==='try';if(free)this.store.set('steer-asked',true);this.skip=true;this.tilt.off();this.finish()}
 watch(){if(this.run)return;this.run=true;let last=performance.now();const step=()=>{if(!this.el.open){this.run=false;return}const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;if(this.now==='try')this.move(dt);requestAnimationFrame(step)};requestAnimationFrame(step)}
 move(dt){const k=this.tilt.steer({left:0,right:0},dt,{settle:false,live:true}),x=k.right-k.left,had=this.left&&this.right;if(x<-ENOUGH)this.left=true;if(x>ENOUGH)this.right=true;this.turn(x);if(!had&&this.left&&this.right)this.show()}
 turn(x){this.el.style.setProperty('--lean',x.toFixed(3))}
 show(){const el=this.el,s=this.now;if(!el.open)return;if(!s){this.finish();return}
  const[h,p,go]=TEXT[s](this),q=x=>el.querySelector(x),put=(e,t)=>{if(e.textContent!==t)e.textContent=t};if(el.dataset.now!==s){el.dataset.now=s;this.turn(0);q('ol').replaceChildren(...(HELP[s]||[]).map(t=>{const li=document.createElement('li');li.textContent=t;return li}));el.scrollTop=0}
  put(q('h2'),h);put(q('[role=status]'),p);put(q('[data-do=go]'),go);put(q('[data-do=no]'),s==='intro'?tr('螢幕按鍵'):tr('改用按鍵'));q('[data-do=go]').hidden=!go;q('ol').hidden=!HELP[s];q('.l-tune').hidden=s!=='try';for(const b of el.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',b.dataset.level===this.tilt.level);
  put(q('[data-note]'),s==='intro'?(this.tilt.must?tr('接著 iPhone 會問能不能使用動作感測，請按「允許」。')+(LANG==='en'?' ':''):'')+tr('騎的時候按左下的按鈕，隨時能換。'):s==='try'?tr('倒數結束時手機怎麼拿，就是直直往前。'):'')}}
