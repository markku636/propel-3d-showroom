// Bluetooth: a smart trainer, a power meter, a cadence sensor and a heart rate strap or watch, each found, read and kept connected on its own, and the slope of the road for the trainer.
// Standard services only: Cycling Power (0x1818), Fitness Machine (0x1826) for numbers and resistance, Cycling Speed and Cadence (0x1816), Heart Rate (0x180D), Battery (0x180F).
import {tr} from './i18n.js?v=01021437';
const CPS=0x1818,FTMS=0x1826,CSC=0x1816,HRS=0x180d,BATTERY=0x180f,INFO=0x180a,POWER=0x2a63,BIKE=0x2ad2,CONTROL=0x2ad9,STATUS=0x2ada,FEATURE=0x2acc,TURNS=0x2a5b,CAN=0x2a5c,PULSE=0x2a37,LEVEL=0x2a19,RANGE=0x2ad8;
// Two makers' own ways to set the resistance: CycleOps' service, and Wahoo's characteristic inside Cycling Power. Only looked for and reported, never written to: nobody here has seen them work on this trainer.
const OWN='c0f4013a-a837-4165-bab9-654ef70747c6',WAHOO='a026e005-0a7d-4ab3-97fa-f1500f9feb8b';
// a name must begin exactly like this, capitals included
const NAMES=['CycleOps','CYCLEOPS','Hammer','HAMMER','Saris','SARIS','Magnus','MAGNUS','H2'],EXTRA=[CPS,FTMS,CSC,HRS,BATTERY,INFO,OWN];
const wait=ms=>new Promise(r=>setTimeout(r,ms)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

// Cycling Power Measurement: watts, and crank turns when the trainer counts them
export function readPower(v){const f=v.getUint16(0,true),o={watts:v.getInt16(2,true)};let i=4;if(f&1)i+=1;if(f&4)i+=2;if(f&16)i+=6;if(f&32&&v.byteLength>=i+4)o.crank=[v.getUint16(i,true),v.getUint16(i+2,true)];return o}
// CSC Measurement: wheel turns and crank turns, each only when its flag is set. A sensor on the wheel has no crank part
export function readTurns(v){const f=v.getUint8(0),i=f&1?7:1;return f&2&&v.byteLength>=i+4?{crank:[v.getUint16(i,true),v.getUint16(i+2,true)]}:{}}
// Indoor Bike Data: every field is optional and they follow each other in a fixed order
export function readBike(v){const f=v.getUint16(0,true),o={};let i=2;if(!(f&1))i+=2;if(f&2)i+=2;if(f&4){o.cadence=v.getUint16(i,true)/2;i+=2}if(f&8)i+=2;if(f&16)i+=3;if(f&32)i+=2;if(f&64&&v.byteLength>=i+2)o.watts=v.getInt16(i,true);return o}
// Heart Rate Measurement: one byte, or two when the first flag is set
export function readPulse(v){return v.getUint8(0)&1?v.getUint16(1,true):v.getUint8(1)}
// what a fitness machine says it can be told: a slope to imitate, a number of watts to hold
export function readFeatures(v){const t=v.byteLength>=8?v.getUint32(4,true):0;return{slope:!!(t&1<<13),watts:!!(t&1<<3)}}
// Indoor Bike Simulation: no wind, slope in hundredths of a percent, rolling resistance .004, wind resistance .51 kg/m
export function slopeBytes(percent){const b=new DataView(new ArrayBuffer(7));b.setUint8(0,0x11);b.setInt16(1,0,true);b.setInt16(3,Math.round(percent*100),true);b.setUint8(5,40);b.setUint8(6,51);return b}

// Set Target Power: whole watts, kept inside what the trainer says it can do
export function wattBytes(w,[lo,hi]=[0,2000]){const b=new DataView(new ArrayBuffer(3));b.setUint8(0,5);b.setInt16(1,clamp(Math.round(w),lo,hi),true);return b}

// how to wake each kind of device, and who may be holding on to it
export const TIPS={trainer:tr('確認訓練台插了電，踩幾下，再關掉手機和電腦上的 Zwift、Saris 等 App。訓練台通常一次只能連一個 App。'),power:tr('轉幾圈曲柄喚醒功率計，再關掉其他正在連它的 App。'),cadence:tr('轉幾圈曲柄喚醒感測器，再關掉其他正在連它的 App。'),heart:tr('手錶要先打開「廣播心率」；心率帶要戴好，電極沾一點水。'),any:tr('先踩幾下叫醒它，再關掉 Zwift、原廠 App 和車錶，它通常一次只能連一個。')};
const NONE={'no power':tr('這個裝置沒有提供功率資料，請換一個裝置。'),'no cadence':tr('這個裝置沒有踏頻資料，它可能只量車速。請換一個裝置。'),'no heart':tr('這個裝置沒有提供心率資料。手錶要先打開「廣播心率」。'),'no use':tr('這個裝置沒有功率、踏頻或心率資料。它可能只量車速，或不是單車用的，請換一個。')};
// the reason in words that say what to do next
export function why(e,slot,name=''){const m=String(e?.message||''),tip=TIPS[slot]||'';if(NONE[m])return NONE[m];
 if(e?.name==='SecurityError'||/authenti|authoriz|insufficient|encrypt|permitted/i.test(m))return tr`${name?name+' ':tr('這個裝置')}要先同意配對。看看電腦或手機，還有裝置本身，有沒有跳出配對提示，同意後再按一次。`;
 if(/no longer in range|doesn't exist/i.test(m))return tr`找不到${name?` ${name} `:tr('它')}，可能睡著了或離太遠。`+tip;if(m==='timeout')return tr('等了很久都沒有回應。')+tip;if(m==='cut off')return tr('連上後馬上又斷了，可能離太遠，或被別的 App 占住。')+tip;return tr('沒有連上。')+tip}

// where each system keeps its switch for Bluetooth in the browser
const PLACE=()=>{const u=navigator.userAgent||'';return/Android/.test(u)?tr('請到手機的「設定」，在 Chrome 的權限裡允許「附近的裝置」（較舊的手機是「位置」），再試一次。'):/Mac/.test(u)?tr('請到「系統設定」的「隱私權與安全性」，在「藍牙」裡打開這個瀏覽器，重開瀏覽器後再試一次。'):/Windows/.test(u)?tr('請到 Windows「設定」的「藍牙與裝置」確認藍牙已打開，再試一次。'):tr('請在系統和瀏覽器的設定裡允許藍牙，再試一次。')};
// why the browser's list did not open. Chrome gives them all the same name, NotFoundError, so only the words tell a closed list from a refusal. '' = the rider closed it
export function refusal(e){const m=String(e?.message||'');
 if(/adapter|low energy/i.test(m))return tr('找不到可以用的藍牙，可能沒有打開。')+PLACE();if(/denied/i.test(m)||e?.name==='SecurityError'||e?.name==='NotAllowedError')return tr('瀏覽器沒有使用藍牙的權限。')+PLACE();
 if(/disabled/i.test(m))return tr('這個瀏覽器的藍牙功能被關掉了，可能是瀏覽器設定或公司的規定。請換一台裝置，或改用 Chrome 或 Edge。');return e?.name==='NotFoundError'?'':tr('瀏覽器沒有打開裝置清單。')+PLACE()}

// one Bluetooth device. What it can do is found out by listening: watts, cadence, resistance
export class Link{
 constructor(dev,onchange=()=>{}){this.dev=dev;this.name=dev.name||tr('感測器');this.onchange=onchange;this.state='off';this.error='';this.facts=null;this.tested='';this.clear()}
 clear(){this.w=0;this.rpm=0;this.bpm=0;this.beat=0;this.got=0;this.since=0;this.battery=null;this.seen=0;this.turned=0;this.heard=0;this.moved=0;this.crank=null;this.fromPower=false;this.control=null;this.ready=false;this.sent=null;this.held=null;this.range=undefined;this.goal=0;this.now=0}
 get on(){return this.state==='on'}
 // a trainer that has gone quiet counts as not pedalling, so the bike never rides on by itself
 get watts(){return this.on&&performance.now()-this.seen<3000?Math.max(0,this.w):0}
 get cadence(){return this.on&&performance.now()-this.turned<3000?this.rpm:0}
 get heart(){return this.on&&performance.now()-this.beat<6000?this.bpm:0}
 // connected, but not one figure for a while: most sensors sleep until they are moved
 get quiet(){return this.on&&performance.now()-Math.max(this.since,this.seen,this.heard,this.turned,this.beat)>5000}
 set(state,error=''){this.state=state;this.error=error;this.onchange(this)}
 // need: what the slot is for, 'power', 'cadence' or 'heart'. A first try often fails while the device wakes up, so it gets up to three
 async open(need,slot=need){this.need=need;this.slot=slot;this.lost=()=>this.dropped();this.dev.addEventListener('gattserverdisconnected',this.lost);const my=this.run=(this.run||0)+1;this.tries=1;this.set('connecting');
  for(;;)try{await this.link(my);return this.on}catch(e){if(my!==this.run)return false;console.warn('sensor',e);
   if(!NONE[e.message]&&e.name!=='SecurityError'&&this.tries<(e.message==='timeout'?2:3)){try{this.dev.gatt.disconnect()}catch{}await wait(this.tries*600);if(my!==this.run)return false;this.tries++;this.onchange(this);continue}
   const text=why(e,slot,this.name);this.leave();this.set('off',text);return false}}
 async link(my){const d=this.dev,ok=()=>{if(my!==this.run)throw new Error('replaced')};this.clear();
  let timer;const g=await Promise.race([d.gatt.connect(),new Promise((_,no)=>timer=setTimeout(()=>no(new Error('timeout')),12000))]).finally(()=>clearTimeout(timer));ok();
  const service=async id=>{try{return await g.getPrimaryService(id)}catch{return null}},char=async(s,id)=>{try{return await s.getCharacteristic(id)}catch{return null}};
  const cps=await service(CPS),ftms=await service(FTMS),csc=await service(CSC),hrs=await service(HRS),bat=await service(BATTERY),own=await service(OWN),info=await service(INFO);ok();
  const text=async id=>{const c=info&&await char(info,id);try{return c?new TextDecoder().decode(await c.readValue()).replace(/\0/g,'').trim():''}catch{return''}};
  const listen=async(s,id,f)=>{const c=s&&await char(s,id);if(!c)return false;ok();c.addEventListener('characteristicvaluechanged',e=>{if(my===this.run)f(e.target.value)});await c.startNotifications();return true},count=f=>v=>{this.got++;f(v)};
  const a=await listen(cps,POWER,count(v=>this.power(readPower(v)))),b=await listen(ftms,BIKE,count(v=>this.bike(readBike(v)))),h=await listen(hrs,PULSE,count(v=>this.pulse(readPulse(v))));
  // a speed and cadence sensor says beforehand whether it counts the crank
  let c=false;if(csc){let can=2;try{const q=await char(csc,CAN);if(q)can=(await q.readValue()).getUint16(0,true)}catch{}if(can&2)c=await listen(csc,TURNS,count(v=>this.turns(readTurns(v))))}
  // a line that broke while asking looks like a device that has nothing to offer
  ok();if(d.gatt.connected===false)throw new Error('cut off');this.power_=a||b;this.cadence_=c;this.heart_=h;if(this.need==='power'&&!a&&!b)throw new Error('no power');if(this.need==='cadence'&&!a&&!b&&!c)throw new Error('no cadence');if(this.need==='heart'&&!h)throw new Error('no heart');if(this.need==='any'&&!a&&!b&&!c&&!h)throw new Error('no use');
  const cp=ftms&&await char(ftms,CONTROL);if(cp)try{cp.addEventListener('characteristicvaluechanged',e=>{if(my===this.run)this.answer?.(e.target.value)});await cp.startNotifications();this.control=cp}catch(e){console.warn('trainer control',e)}
  let can=null;const fq=ftms&&await char(ftms,FEATURE);if(fq)try{can=readFeatures(await fq.readValue())}catch{}
  const rq=can?.watts&&await char(ftms,RANGE);if(rq)try{const v=await rq.readValue(),lo=v.getInt16(0,true),hi=v.getInt16(2,true);if(hi>lo&&hi>50)this.range=[Math.max(0,lo),hi]}catch{}
  // 0xFF: another app has taken the resistance over. Asked for again with the next slope
  if(this.control)try{await listen(ftms,STATUS,v=>{if(v.getUint8(0)===255){this.ready=false;this.sent=this.held=null}})}catch{}
  const lv=bat&&await char(bat,LEVEL);if(lv)try{const set=v=>{this.battery=v.getUint8(0)};set(await lv.readValue());lv.addEventListener('characteristicvaluechanged',e=>{if(my===this.run)set(e.target.value)});await lv.startNotifications()}catch{}
  const maker=await text(0x2a29),model=await text(0x2a24),firmware=await text(0x2a26),wahoo=!!(cps&&await char(cps,WAHOO));ok();this.since=performance.now();
  this.facts={maker,model,firmware,a,b,c,h,csc:!!csc,ftms:!!ftms,can,own:!!own,wahoo};this.set('on')}
 // everything that helps to find out why a device does not do what it should
 get notes(){const f=this.facts;if(!f||!this.on)return[];const yes=x=>x?tr('有'):tr('沒有'),secs=(performance.now()-this.since)/1000;return[[tr('裝置'),[f.maker,this.name,f.model&&`(${f.model})`].filter(Boolean).join(' ')],[tr('韌體'),f.firmware||tr('沒有提供')],[tr('電量'),this.battery===null?tr('沒有提供'):this.battery+'%'],[tr('功率 1818'),yes(f.a)],[tr('踏頻 1816'),f.c?tr('有'):f.csc?tr('只有車速'):tr('沒有')],[tr('心率 180D'),yes(f.h)],[tr('健身器材 1826'),yes(f.ftms)],
  ...(this.slot==='trainer'?[[tr('FTMS 阻力控制 2AD9'),yes(this.control)],...(f.can?[[tr('自稱能模擬坡度'),f.can.slope?tr('能'):tr('不能')],[tr('自稱能固定瓦數'),f.can.watts?tr('能'):tr('不能')]]:[]),[tr('CycleOps 專用控制'),f.own?tr('有'):tr('沒有找到')],[tr('Wahoo 專用控制'),f.wahoo?tr('有'):tr('沒有找到')],[tr('阻力測試'),this.tested||tr('還沒測')]]:[]),[tr('收到的資料'),tr`${this.got} 筆${secs>2?tr`，每秒 ${(this.got/secs).toFixed(1)} 筆`:''}`]]}
 pulse(n){if(n){this.bpm=n;this.beat=performance.now()}}
 power(o){this.fromPower=true;this.w=o.watts;this.seen=performance.now();if(o.crank&&!this.cadence_)this.turns(o)}
 // the counter and its clock (1/1024 s) both start again from 0 after 65535; the same count twice means that the crank stands still
 turns(o){if(!o.crank)return;const t0=performance.now(),[n,t]=o.crank,p=this.crank;this.crank=o.crank;this.heard=t0;if(!p){this.moved=t0;return}const turns=n-p[0]&65535,rest=t0-this.moved;if(turns)this.moved=t0;if(rest>30000)return;   // after a long rest the clock may have gone round
  const time=(t-p[1]&65535)/1024;if(turns&&time){const r=turns/time*60;if(r<220){this.rpm=r;this.turned=t0}}}
 bike(o){if(o.watts!==undefined&&!this.fromPower){this.w=o.watts;this.seen=performance.now()}if(o.cadence!==undefined&&!this.crank){this.rpm=o.cadence;this.turned=performance.now()}}
 // an unexpected loss: try again, waiting longer each time
 async dropped(){const d=this.dev;if(!d||this.state==='connecting'||this.state==='off'||this.state==='lost')return;const my=this.run=this.run+1;this.set('lost');
  this.tries=0;
  // about ten minutes in all: long enough to change a battery or to pull out the wrong plug
  for(const s of[1,2,3,5,5,8,8,10,10,15,15,...Array(17).fill(30)]){this.next=performance.now()+s*1000;await Promise.race([wait(s*1000),new Promise(r=>this.wake=r)]);this.wake=null;if(my!==this.run)return;this.next=0;this.tries++;this.onchange(this);if(my!==this.run)return;try{await this.link(my);return}catch(e){if(my!==this.run)return;try{d.gatt.disconnect()}catch{}}}
  this.leave();this.set('off',tr`${this.name} 斷線了，試了十分鐘都沒有連上。請喚醒它，再按「重新連接」。`)}
 // do not wait for the next try
 hurry(){this.wake?.()}
 // seconds until the next try, 0 while one is under way
 get due(){return this.state==='lost'&&this.next?Math.max(0,Math.ceil((this.next-performance.now())/1000)):0}
 leave(){this.run=(this.run||0)+1;const d=this.dev;this.dev=null;this.next=0;this.wake?.();if(d){this.was=d;d.removeEventListener('gattserverdisconnected',this.lost);try{d.gatt.disconnect()}catch{}}this.clear();this.facts=null}
 async stop(){if(this.ready)await this.flat();this.leave();this.set('off')}
 // one command at a time; the trainer answers 0x80, the command, and 1 when it agreed
 async send(bytes){const c=this.control;this.code=0;if(!c)return false;const op=new Uint8Array(bytes.buffer??bytes)[0];let timer;const reply=new Promise(r=>{timer=setTimeout(()=>r(false),2500);this.answer=v=>{if(v.byteLength>2&&v.getUint8(0)===0x80&&v.getUint8(1)===op){this.code=v.getUint8(2);r(this.code===1)}}});
  try{await(c.writeValueWithResponse?c.writeValueWithResponse(bytes):c.writeValue(bytes));return await reply}catch(e){console.warn('trainer write',e);return false}finally{clearTimeout(timer);this.answer=null}}
 // slope in percent as the legs should feel it. Called often: sends at most twice a second and moves at most 1 % each time
 slope(percent){this.goal=clamp(percent,-5,12);if(!this.on||!this.control||this.busy)return;const t=performance.now();if(t-(this.at||0)<500)return;const next=this.now+clamp(this.goal-this.now,-1,1);if(this.sent!==null&&Math.abs(next-this.sent)<.1&&t-this.at<5000)return;this.at=t;this.held=null;this.busy=this.push(next).finally(()=>this.busy=null)}
 // a number of watts to hold, whatever the gear and the cadence. Called often: sends only a new number, at most once a second
 get holds(){return!!this.control&&!!this.facts?.can?.watts}
 hold(w){if(!this.on||!this.holds||this.busy)return;const t=performance.now();w=Math.round(w);if(t-(this.at||0)<1000||this.held!==null&&Math.abs(w-this.held)<2)return;this.at=t;this.busy=this.fix(w).finally(()=>this.busy=null)}
 async fix(w){if(!await this.begin())return;if(await this.send(wattBytes(w,this.range))){this.held=w;this.sent=null;this.miss=0}else if((this.miss=(this.miss||0)+1)>3)this.refused(tr('訓練台沒有照課表調整阻力，這次請自己換檔。'))}
 async begin(){if(this.ready)return true;if(!await this.send(Uint8Array.of(0))){this.refused(tr('訓練台不接受阻力控制，這次只讀功率。'));return false}await this.send(Uint8Array.of(7));return this.ready=true}
 async push(p){if(!await this.begin())return
  if(await this.send(slopeBytes(p))){this.now=this.sent=p;this.miss=0}else if((this.miss=(this.miss||0)+1)>3)this.refused(tr('訓練台沒有回應坡度指令，已停止調整阻力。'))}
 refused(why){this.control=null;this.ready=false;if(this.on)this.set('on',why)}
 // back to a level road, and hand the resistance back
 async flat(){while(this.busy)await this.busy;if(!this.ready||!this.control)return;this.busy=(async()=>{await this.send(slopeBytes(0));await this.send(Uint8Array.of(1));this.ready=false;this.now=this.goal=0;this.sent=this.held=null})().finally(()=>this.busy=null);await this.busy}
 // six seconds of a 5 % climb while the rider pedals on, then level again: shows whether this trainer lets a web page set its resistance
 async trial(hold=6000){if(!this.on||!this.control)return false;while(this.busy)await this.busy;let good=false;
  this.busy=(async()=>{const bad=what=>{this.tested=tr`不接受${what}（${{0:tr('沒有回應'),2:tr('不支援'),3:tr('數值不對'),4:tr('執行失敗'),5:tr('沒有權限')}[this.code]||tr`代碼 ${this.code}`}）`};
   if(!await this.send(Uint8Array.of(0)))return bad(tr('阻力控制'));await this.send(Uint8Array.of(7));this.ready=true;if(!await this.send(slopeBytes(5)))bad(tr('坡度指令'));else{good=true;this.tested=tr('接受坡度指令')}
   if(good)await wait(hold);await this.send(slopeBytes(0));await this.send(Uint8Array.of(1));this.ready=false;this.now=this.goal=0;this.sent=null})().finally(()=>this.busy=null);await this.busy;return good}
}

// The rider's sensors: four places, any of which may be empty, and one device may fill several of them.
// Watts come from the power meter before the trainer, cadence from its own sensor before the others, unless the rider chooses. When a source fails the next one steps in.
export const SLOTS={trainer:tr('訓練台'),power:tr('功率計'),cadence:tr('踏頻感測器'),heart:tr('心率')};
const FIRST={watts:['power','trainer'],rpm:['cadence','power','trainer'],bpm:['heart','trainer','power']},NEED={trainer:'power',power:'power',cadence:'cadence',heart:'heart'};
const FILTERS={trainer:[{services:[CPS]},{services:[FTMS]},...NAMES.map(namePrefix=>({namePrefix}))],power:[{services:[CPS]}],cadence:[{services:[CSC]},{services:[CPS]}],heart:[{services:[HRS]}]};
const ANY=[...FILTERS.trainer,{services:[CSC]},{services:[HRS]}];
// names that trainers go by, for one that sends watts but does not call itself a fitness machine
const TRAINERS=/^(CycleOps|Hammer|Saris|Magnus|H[1-4]\b|M[1-2]\b)|kickr|snap|tacx|neo\b|flux|flow|suito|direto|drivo|zumo|justo|avanti|volt|victory|wattbike|stages bike|trainer|turbo|rampa|qubo|muin|zycle|jetblack|core\b/i;
// what each place needs to know of a figure: the reading, when it last came, and whether the device has it at all
const GIVES={watts:{now:l=>l.watts,at:l=>l.seen,has:(l,k)=>(k==='power'||k==='trainer')&&l.power_,least:20},rpm:{now:l=>l.cadence,at:l=>l.heard||l.turned,has:(l,k)=>k!=='heart'&&(l.cadence_||!!l.crank||l.turned>0),least:0},bpm:{now:l=>l.heart,at:l=>l.beat,has:l=>l.heart_,least:0}};
export class Trainer{
 // onchange(this) after every change; onswitch(what, from, to) when another device takes over while riding. known: the device each place had last time, {id, name}, from an earlier visit
 constructor(onchange=()=>{},onswitch=()=>{},known={}){this.onchange=onchange;this.onswitch=onswitch;this.slots={trainer:null,power:null,cadence:null,heart:null};this.errors={trainer:'',power:'',cadence:'',heart:''};this.hints={};this.choice={watts:'auto',rpm:'auto'};this.used={watts:null,rpm:null,bpm:null};this.error='';this.known=known;this.last={};this.radio=true;this.asking=false;this.finding=null;this.problem=null;this.slow=null;this.eased=false}
 static get supported(){return!!navigator.bluetooth?.requestDevice}
 // phones and tablets from Apple have no Bluetooth for web pages, whichever browser is used
 static get apple(){return/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1}
 // is the Bluetooth of this computer switched on, and which devices of last time does the browser still allow? Connects to nothing
 async check(){const b=navigator.bluetooth;try{if(b?.getAvailability){this.radio=await b.getAvailability();if(!this.watching){this.watching=true;b.addEventListener?.('availabilitychanged',e=>{this.radio=e.value;this.onchange(this)})}}}catch{}
  try{if(b?.getDevices)for(const d of await b.getDevices())for(const k in this.known)if(!this.last[k]&&this.known[k].id===d.id)this.last[k]=d}catch{}this.onchange(this)}
 // must be called from a click. all: list every device, for one that does not say what it is. name: only the device of last time
 async pick(slot='trainer',all=false,name=''){const b=navigator.bluetooth;let d;this.hints[slot]='';
  try{d=await b.requestDevice(all?{acceptAllDevices:true,optionalServices:EXTRA}:{filters:name?[{name}]:FILTERS[slot],optionalServices:EXTRA})}catch(e){const no=refusal(e);if(no)this.errors[slot]=this.error=no;else{this.errors[slot]='';this.hints[slot]=tr`清單裡沒有${name||tr('它')}？${TIPS[slot]}`+(all?'':name?tr('還是沒有，就按「換一個」。'):tr('還是沒有，就按「列出所有藍牙裝置」。'))}this.onchange(this);return false}
  this.errors[slot]=this.error='';return this.take(slot,d)}
 // one list for every kind of device; what it turns out to be decides its place. all: also devices that do not say what they are
 async find(all=false){const b=navigator.bluetooth;let d;this.problem=null;this.asking=true;this.onchange(this);
  try{d=await b.requestDevice(all?{acceptAllDevices:true,optionalServices:EXTRA}:{filters:ANY,optionalServices:EXTRA})}catch(e){const text=refusal(e);this.problem=text?{text}:{closed:true,all}}finally{this.asking=false}
  if(!d){this.onchange(this);return false}return this.join(d)}
 // connects to a device and only then sees where it belongs
 async join(d){this.problem=null;const old=this.links.find(l=>l.dev===d||l.dev?.id===d.id);if(old){this.problem={text:tr`${old.name} 已經連著了。`,mild:true};old.hurry();this.onchange(this);return true}
  const l=this.finding=new Link(d,x=>this.heard(x)),ok=await l.open('any','any');if(this.finding!==l)return false;this.finding=null;if(!ok){this.onchange(this);return false}
  const k=this.place(l);this.drop(k);this.slots[k]=l;l.slot=k;l.need=NEED[k];this.errors[k]=this.hints[k]='';this.keep(k,d);this.newest=k;this.onchange(this);return true}
 place(l){if(!l.power_)return l.cadence_?'cadence':'heart';const k=l.control||l.facts?.ftms||TRAINERS.test(l.name)?'trainer':'power',o=k==='power'?'trainer':'power';return this.slots[k]&&!this.slots[o]?o:k}
 // the device that has just failed, once more, without the list
 async retry(){const d=this.problem?.dev;return d?this.join(d):this.find()}
 cancel(){const l=this.finding;this.finding=null;l?.stop();this.onchange(this)}
 hurry(){for(const l of this.links)l.hurry()}
 // devices of last time that this browser lets a page reach without asking: connected quietly, once they are heard. Most browsers allow none after a reload
 async auto(){const got=[];await Promise.all(this.waiting.filter(k=>this.known[k].auto!==false).map(async k=>{const d=this.last[k];if(d.watchAdvertisements){const c=new AbortController(),heard=new Promise(r=>d.addEventListener('advertisementreceived',()=>r(true),{once:true}));try{await d.watchAdvertisements({signal:c.signal});const ok=await Promise.race([heard,wait(this.patience||60000)]);c.abort();if(!ok)return}catch{}}
   if(this.slots[k]||this.links.some(l=>l.dev?.id===d.id))return;if(await this.take(k,d))got.push(d.name);else{this.last[k]=d;this.errors[k]=this.error='';this.onchange(this)}}));return got}
 // puts a device in a place and connects to it, or shares the connection that another place already has
 async take(slot,d){if(this.finding&&(this.finding.dev===d||this.finding.dev?.id===d.id))this.cancel();const same=Object.values(this.slots).find(l=>l&&l.dev&&(l.dev===d||l.dev.id&&l.dev.id===d.id)),fits=l=>slot==='cadence'||(slot==='heart'?l.heart_:l.power_);
  if(same&&same.state!=='off'){if(this.slots[slot]===same)return true;if(same.on&&!fits(same)){this.errors[slot]=NONE[slot==='heart'?'no heart':'no power'];this.onchange(this);return false}this.drop(slot);this.slots[slot]=same;this.keep(slot,d);this.onchange(this);return true}
  this.drop(slot);const l=this.slots[slot]=new Link(d,x=>this.heard(x)),ok=await l.open(NEED[slot],slot);if(ok)this.keep(slot,d);return ok}
 keep(slot,d){this.last[slot]=d;this.known[slot]={id:d.id,name:d.name||''};this.onkeep?.(this.known)}
 // the device of last time again. Within one visit, and in browsers that remember, without the browser's list; if that fails, the next press opens the list
 async again(slot){const d=this.last[slot],k=this.known[slot];if(this.slots[slot])return true;this.errors[slot]=this.hints[slot]='';if(!d)return this.pick(slot,false,k?.name||'');const ok=await this.take(slot,d);if(!ok&&!this.slots[slot])delete this.last[slot];return ok}
 // places that can be filled again with one press
 get waiting(){return Object.keys(SLOTS).filter(k=>!this.slots[k]&&this.last[k])}
 async all(){for(const k of this.waiting)await this.again(k);return this.any}
 heard(l){if(l===this.finding&&l.state==='off'&&l.error)this.problem={text:l.error,dev:l.dev||l.was,name:l.name};for(const k in this.slots)if(this.slots[k]===l){this.errors[k]=l.error;if(l.state==='off')this.slots[k]=null}this.error=l.error;this.onchange(this)}
 // empties one place; the device is let go when no other place uses it
 drop(slot){const l=this.slots[slot];this.slots[slot]=null;if(l&&!Object.values(this.slots).includes(l))return l.stop()}
 async stop(slot){if(slot){if(this.known[slot]){this.known[slot].auto=false;this.onkeep?.(this.known)}await this.drop(slot)}else await Promise.all(Object.keys(this.slots).map(k=>this.drop(k)));this.error='';this.onchange(this)}
 get links(){return[...new Set(Object.values(this.slots).filter(Boolean))]}
 can(slot,what){const l=this.slots[slot];return!!l&&!!GIVES[what].has(l,slot)}
 // places that can give a number now, best first
 from(what){const o=FIRST[what],c=this.choice[what];return[...(o.includes(c)?[c]:[]),...o.filter(k=>k!==c)].filter(k=>this.slots[k]?.on&&this.can(k,what))}
 source(what){const G=GIVES[what],c=this.from(what),t=performance.now();let k=c.find(k=>t-G.at(this.slots[k])<4000)??c[0]??null;
  // a sensor that has only gone to sleep keeps its place until another one measures something
  if(k!==c[0]&&c.length&&!(G.now(this.slots[k])>G.least))k=c[0];
  const was=this.used[what];if(k!==was){this.used[what]=k;if(was&&k&&this.slots[was]!==this.slots[k])this.onswitch(what,was,k)}return k}
 get state(){const l=['power','trainer'].map(k=>this.slots[k]).filter(Boolean);return l.some(x=>x.on)?'on':l.some(x=>x.state==='lost')?'lost':l.length?'connecting':'off'}
 get on(){return this.state==='on'}                    // real watts are coming in
 get any(){return this.links.some(l=>l.on)}
 get watts(){const k=this.source('watts');return k?this.slots[k].watts:0}
 get cadence(){const k=this.source('rpm');return k?this.slots[k].cadence:0}
 get heart(){const k=this.source('bpm');return k?this.slots[k].heart:0}
 get name(){return this.links.map(l=>l.name).join(tr('、'))}
 get notes(){return this.links.flatMap((l,i)=>[...(i?[['','']]:[]),...l.notes])}
 get control(){return this.slots.trainer?.control}
 slope(p){this.slots.trainer?.slope(p)}
 get holds(){return!!this.slots.trainer?.holds}
 // the trainer holds the watts. Turning slowly against a fixed number of watts gets heavier and heavier until the legs stop, so it is let off until they turn again. true while let off
 hold(w){const l=this.slots.trainer,t=performance.now();if(!l?.on)return false;const c=this.source('rpm')?this.cadence:0;if(c>0&&c<50)this.slow??=t;else this.slow=null;
  if(this.slow!==null&&t-this.slow>2500)this.eased=true;else if(c>=65||!c)this.eased=false;l.hold(this.eased?w*.6:w);return!!this.eased}
 async flat(){await this.slots.trainer?.flat()}
}
