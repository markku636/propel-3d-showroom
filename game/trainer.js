// Bluetooth: a smart trainer, a power meter and a cadence sensor, each found, read and kept connected on its own, and the slope of the road for the trainer.
// Standard services only: Cycling Power (0x1818), Fitness Machine (0x1826) for numbers and resistance, Cycling Speed and Cadence (0x1816).
const CPS=0x1818,FTMS=0x1826,CSC=0x1816,INFO=0x180a,POWER=0x2a63,BIKE=0x2ad2,CONTROL=0x2ad9,TURNS=0x2a5b,CAN=0x2a5c;
// CycleOps' own control service. The id is unconfirmed, so it is only looked for and reported, never written to.
const OWN='c0f4013a-a837-4165-bab9-654ef70747c6';
const NAMES=['CycleOps','Hammer','Saris','H2'],EXTRA=[CPS,FTMS,CSC,INFO,OWN];
const wait=ms=>new Promise(r=>setTimeout(r,ms)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

// Cycling Power Measurement: watts, and crank turns when the trainer counts them
export function readPower(v){const f=v.getUint16(0,true),o={watts:v.getInt16(2,true)};let i=4;if(f&1)i+=1;if(f&4)i+=2;if(f&16)i+=6;if(f&32&&v.byteLength>=i+4)o.crank=[v.getUint16(i,true),v.getUint16(i+2,true)];return o}
// CSC Measurement: wheel turns and crank turns, each only when its flag is set. A sensor on the wheel has no crank part
export function readTurns(v){const f=v.getUint8(0),i=f&1?7:1;return f&2&&v.byteLength>=i+4?{crank:[v.getUint16(i,true),v.getUint16(i+2,true)]}:{}}
// Indoor Bike Data: every field is optional and they follow each other in a fixed order
export function readBike(v){const f=v.getUint16(0,true),o={};let i=2;if(!(f&1))i+=2;if(f&2)i+=2;if(f&4){o.cadence=v.getUint16(i,true)/2;i+=2}if(f&8)i+=2;if(f&16)i+=3;if(f&32)i+=2;if(f&64&&v.byteLength>=i+2)o.watts=v.getInt16(i,true);return o}
// Indoor Bike Simulation: no wind, slope in hundredths of a percent, rolling resistance .004, wind resistance .51 kg/m
export function slopeBytes(percent){const b=new DataView(new ArrayBuffer(7));b.setUint8(0,0x11);b.setInt16(1,0,true);b.setInt16(3,Math.round(percent*100),true);b.setUint8(5,40);b.setUint8(6,51);return b}

// one Bluetooth device. What it can do is found out by listening: watts, cadence, resistance
export class Link{
 constructor(dev,onchange=()=>{}){this.dev=dev;this.name=dev.name||'感測器';this.onchange=onchange;this.state='off';this.error='';this.notes=[];this.clear()}
 clear(){this.w=0;this.rpm=0;this.seen=0;this.turned=0;this.heard=0;this.moved=0;this.crank=null;this.fromPower=false;this.control=null;this.ready=false;this.sent=null;this.goal=0;this.now=0}
 get on(){return this.state==='on'}
 // a trainer that has gone quiet counts as not pedalling, so the bike never rides on by itself
 get watts(){return this.on&&performance.now()-this.seen<3000?Math.max(0,this.w):0}
 get cadence(){return this.on&&performance.now()-this.turned<3000?this.rpm:0}
 set(state,error=''){this.state=state;this.error=error;this.onchange(this)}
 // need: what the slot is for, 'power' or 'cadence'
 async open(need){this.need=need;this.lost=()=>this.dropped();this.dev.addEventListener('gattserverdisconnected',this.lost);const my=this.run=(this.run||0)+1;this.set('connecting');
  try{await this.link(my);return this.on}catch(e){if(my!==this.run)return false;console.warn('sensor',e);const why=e.message==='no power'?'這個裝置沒有提供功率資料，請換一個裝置。':e.message==='no cadence'?'這個裝置沒有踏頻資料，它可能只量車速。請換一個裝置。':'沒有連上。請踩幾下喚醒它，並關掉其他正在連它的 App，再試一次。';this.leave();this.set('off',why);return false}}
 async link(my){const d=this.dev,ok=()=>{if(my!==this.run)throw new Error('replaced')};this.clear();
  let timer;const g=await Promise.race([d.gatt.connect(),new Promise((_,no)=>timer=setTimeout(()=>no(new Error('timeout')),15000))]).finally(()=>clearTimeout(timer));ok();
  const service=async id=>{try{return await g.getPrimaryService(id)}catch{return null}},char=async(s,id)=>{try{return await s.getCharacteristic(id)}catch{return null}};
  const cps=await service(CPS),ftms=await service(FTMS),csc=await service(CSC),own=await service(OWN),info=await service(INFO);ok();
  const text=async id=>{const c=info&&await char(info,id);try{return c?new TextDecoder().decode(await c.readValue()).replace(/\0/g,'').trim():''}catch{return''}};
  const listen=async(s,id,f)=>{const c=s&&await char(s,id);if(!c)return false;ok();c.addEventListener('characteristicvaluechanged',e=>{if(my===this.run)f(e.target.value)});await c.startNotifications();return true};
  const a=await listen(cps,POWER,v=>this.power(readPower(v))),b=await listen(ftms,BIKE,v=>this.bike(readBike(v)));
  // a speed and cadence sensor says beforehand whether it counts the crank
  let c=false;if(csc){let can=2;try{const q=await char(csc,CAN);if(q)can=(await q.readValue()).getUint16(0,true)}catch{}if(can&2)c=await listen(csc,TURNS,v=>this.turns(readTurns(v)))}
  ok();this.power_=a||b;this.cadence_=c;if(this.need==='power'&&!a&&!b)throw new Error('no power');if(this.need==='cadence'&&!a&&!b&&!c)throw new Error('no cadence');
  const cp=ftms&&await char(ftms,CONTROL);if(cp)try{cp.addEventListener('characteristicvaluechanged',e=>{if(my===this.run)this.answer?.(e.target.value)});await cp.startNotifications();this.control=cp}catch(e){console.warn('trainer control',e)}
  const model=await text(0x2a24),firmware=await text(0x2a26);ok();
  this.notes=[['裝置',this.name+(model?` (${model})`:'')],['韌體',firmware||'沒有提供'],['功率 1818',a?'有':'沒有'],['踏頻 1816',c?'有':csc?'只有車速':'沒有'],['健身器材 1826',ftms?'有':'沒有'],['FTMS 阻力控制 2AD9',this.control?'有':'沒有'],['CycleOps 專用控制',own?'有':'沒有找到']];
  this.set('on')}
 power(o){this.fromPower=true;this.w=o.watts;this.seen=performance.now();if(o.crank&&!this.cadence_)this.turns(o)}
 // the counter and its clock (1/1024 s) both start again from 0 after 65535; the same count twice means that the crank stands still
 turns(o){if(!o.crank)return;const t0=performance.now(),[n,t]=o.crank,p=this.crank;this.crank=o.crank;this.heard=t0;if(!p){this.moved=t0;return}const turns=n-p[0]&65535,rest=t0-this.moved;if(turns)this.moved=t0;if(rest>30000)return;   // after a long rest the clock may have gone round
  const time=(t-p[1]&65535)/1024;if(turns&&time){const r=turns/time*60;if(r<220){this.rpm=r;this.turned=t0}}}
 bike(o){if(o.watts!==undefined&&!this.fromPower){this.w=o.watts;this.seen=performance.now()}if(o.cadence!==undefined&&!this.crank){this.rpm=o.cadence;this.turned=performance.now()}}
 // an unexpected loss: try again, waiting longer each time
 async dropped(){const d=this.dev;if(!d||this.state==='connecting'||this.state==='off'||this.state==='lost')return;const my=this.run=this.run+1;this.set('lost');
  for(const s of[1,2,4,8,15,30]){await wait(s*1000);if(my!==this.run)return;try{await this.link(my);return}catch(e){if(my!==this.run)return;try{d.gatt.disconnect()}catch{}}}
  this.leave();this.set('off',`${this.name} 斷線了，重試幾次都沒有連上。請踩幾下喚醒它，再按一次連接。`)}
 leave(){this.run=(this.run||0)+1;const d=this.dev;this.dev=null;if(d){d.removeEventListener('gattserverdisconnected',this.lost);try{d.gatt.disconnect()}catch{}}this.clear();this.notes=[]}
 async stop(){if(this.ready)await this.flat();this.leave();this.set('off')}
 // one command at a time; the trainer answers 0x80, the command, and 1 when it agreed
 async send(bytes){const c=this.control;if(!c)return false;const op=new Uint8Array(bytes.buffer??bytes)[0];let timer;const reply=new Promise(r=>{timer=setTimeout(()=>r(false),2500);this.answer=v=>{if(v.byteLength>2&&v.getUint8(0)===0x80&&v.getUint8(1)===op)r(v.getUint8(2)===1)}});
  try{await(c.writeValueWithResponse?c.writeValueWithResponse(bytes):c.writeValue(bytes));return await reply}catch(e){console.warn('trainer write',e);return false}finally{clearTimeout(timer);this.answer=null}}
 // slope in percent as the legs should feel it. Called often: sends at most twice a second and moves at most 1 % each time
 slope(percent){this.goal=clamp(percent,-5,12);if(!this.on||!this.control||this.busy)return;const t=performance.now();if(t-(this.at||0)<500)return;const next=this.now+clamp(this.goal-this.now,-1,1);if(this.sent!==null&&Math.abs(next-this.sent)<.1&&t-this.at<5000)return;this.at=t;this.busy=this.push(next).finally(()=>this.busy=null)}
 async push(p){if(!this.ready){if(!await this.send(Uint8Array.of(0))){this.refused('訓練台不接受阻力控制，這次只讀功率。');return}await this.send(Uint8Array.of(7));this.ready=true}
  if(await this.send(slopeBytes(p))){this.now=this.sent=p;this.miss=0}else if((this.miss=(this.miss||0)+1)>3)this.refused('訓練台沒有回應坡度指令，已停止調整阻力。')}
 refused(why){this.control=null;this.ready=false;if(this.on)this.set('on',why)}
 // back to a level road, and hand the resistance back
 async flat(){while(this.busy)await this.busy;if(!this.ready||!this.control)return;this.busy=(async()=>{await this.send(slopeBytes(0));await this.send(Uint8Array.of(1));this.ready=false;this.now=this.goal=0;this.sent=null})().finally(()=>this.busy=null);await this.busy}
}

// The rider's sensors: three places, any of which may be empty, and one device may fill several of them.
// Watts come from the power meter before the trainer, cadence from its own sensor before the others, unless the rider chooses. When a source fails the next one steps in.
export const SLOTS={trainer:'訓練台',power:'功率計',cadence:'踏頻感測器'};
const FIRST={watts:['power','trainer'],rpm:['cadence','power','trainer']};
export class Trainer{
 // onchange(this) after every change; onswitch(what, from, to) when another device takes over while riding
 constructor(onchange=()=>{},onswitch=()=>{}){this.onchange=onchange;this.onswitch=onswitch;this.slots={trainer:null,power:null,cadence:null};this.errors={trainer:'',power:'',cadence:''};this.choice={watts:'auto',rpm:'auto'};this.used={watts:null,rpm:null};this.error=''}
 static get supported(){return!!navigator.bluetooth?.requestDevice}
 // phones and tablets from Apple have no Bluetooth for web pages, whichever browser is used
 static get apple(){return/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1}
 // must be called from a click. all: list every device, for one that does not say what it is
 async pick(slot='trainer',all=false){const filters={trainer:[{services:[CPS]},{services:[FTMS]},...NAMES.map(namePrefix=>({namePrefix}))],power:[{services:[CPS]}],cadence:[{services:[CSC]},{services:[CPS]}]}[slot];let d;
  try{d=await navigator.bluetooth.requestDevice(all?{acceptAllDevices:true,optionalServices:EXTRA}:{filters,optionalServices:EXTRA})}catch(e){if(e.name!=='NotFoundError'){this.errors[slot]=this.error='瀏覽器沒有開啟藍牙搜尋，請確認藍牙已打開，也允許瀏覽器使用藍牙。';this.onchange(this)}return false}
  this.errors[slot]=this.error='';const same=Object.values(this.slots).find(l=>l&&l.dev&&(l.dev===d||l.dev.id&&l.dev.id===d.id)),fits=l=>slot==='cadence'||l.power_;
  if(same&&same.state!=='off'){if(this.slots[slot]===same)return true;if(same.on&&!fits(same)){this.errors[slot]='這個裝置沒有提供功率資料，請換一個裝置。';this.onchange(this);return false}this.drop(slot);this.slots[slot]=same;this.onchange(this);return true}
  this.drop(slot);const l=this.slots[slot]=new Link(d,x=>this.heard(x));return l.open(slot==='cadence'?'cadence':'power')}
 heard(l){for(const k in this.slots)if(this.slots[k]===l){this.errors[k]=l.error;if(l.state==='off')this.slots[k]=null}this.error=l.error;this.onchange(this)}
 // empties one place; the device is let go when no other place uses it
 drop(slot){const l=this.slots[slot];this.slots[slot]=null;if(l&&!Object.values(this.slots).includes(l))return l.stop()}
 async stop(slot){if(slot)await this.drop(slot);else await Promise.all(Object.keys(this.slots).map(k=>this.drop(k)));this.error='';this.onchange(this)}
 get links(){return[...new Set(Object.values(this.slots).filter(Boolean))]}
 can(slot,what){const l=this.slots[slot];return!!l&&(what==='watts'?slot!=='cadence'&&l.power_:l.cadence_||!!l.crank||l.turned>0)}
 // places that can give a number now, best first
 from(what){const o=FIRST[what],c=this.choice[what];return[...(o.includes(c)?[c]:[]),...o.filter(k=>k!==c)].filter(k=>this.slots[k]?.on&&this.can(k,what))}
 source(what){const c=this.from(what),t=performance.now(),fresh=k=>{const l=this.slots[k];return t-(what==='watts'?l.seen:l.heard||l.turned)<4000};let k=c.find(fresh)??c[0]??null;
  // a sensor that has only gone to sleep keeps its place until another one measures something
  if(k!==c[0]&&c.length&&!(what==='watts'?this.slots[k].watts>20:this.slots[k].cadence>0))k=c[0];
  const was=this.used[what];if(k!==was){this.used[what]=k;if(was&&k&&this.slots[was]!==this.slots[k])this.onswitch(what,was,k)}return k}
 get state(){const l=['power','trainer'].map(k=>this.slots[k]).filter(Boolean);return l.some(x=>x.on)?'on':l.some(x=>x.state==='lost')?'lost':l.length?'connecting':'off'}
 get on(){return this.state==='on'}                    // real watts are coming in
 get any(){return this.links.some(l=>l.on)}
 get watts(){const k=this.source('watts');return k?this.slots[k].watts:0}
 get cadence(){const k=this.source('rpm');return k?this.slots[k].cadence:0}
 get name(){return this.links.map(l=>l.name).join('、')}
 get notes(){return this.links.flatMap(l=>l.notes)}
 get control(){return this.slots.trainer?.control}
 slope(p){this.slots.trainer?.slope(p)}
 async flat(){await this.slots.trainer?.flat()}
}
