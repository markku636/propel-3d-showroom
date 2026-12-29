// Bluetooth link to a smart trainer: finding it, reading power and cadence, staying connected, and passing on the slope of the road.
// Standard services only: Cycling Power (0x1818) for the numbers, Fitness Machine (0x1826) for numbers and resistance.
const CPS=0x1818,FTMS=0x1826,CSC=0x1816,INFO=0x180a,POWER=0x2a63,BIKE=0x2ad2,CONTROL=0x2ad9;
// CycleOps' own control service. The id is unconfirmed, so it is only looked for and reported, never written to.
const OWN='c0f4013a-a837-4165-bab9-654ef70747c6';
const NAMES=['CycleOps','Hammer','Saris','H2'],EXTRA=[CPS,FTMS,CSC,INFO,OWN];
const wait=ms=>new Promise(r=>setTimeout(r,ms)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

// Cycling Power Measurement: watts, and crank turns when the trainer counts them
export function readPower(v){const f=v.getUint16(0,true),o={watts:v.getInt16(2,true)};let i=4;if(f&1)i+=1;if(f&4)i+=2;if(f&16)i+=6;if(f&32&&v.byteLength>=i+4)o.crank=[v.getUint16(i,true),v.getUint16(i+2,true)];return o}
// Indoor Bike Data: every field is optional and they follow each other in a fixed order
export function readBike(v){const f=v.getUint16(0,true),o={};let i=2;if(!(f&1))i+=2;if(f&2)i+=2;if(f&4){o.cadence=v.getUint16(i,true)/2;i+=2}if(f&8)i+=2;if(f&16)i+=3;if(f&32)i+=2;if(f&64&&v.byteLength>=i+2)o.watts=v.getInt16(i,true);return o}
// Indoor Bike Simulation: no wind, slope in hundredths of a percent, rolling resistance .004, wind resistance .51 kg/m
export function slopeBytes(percent){const b=new DataView(new ArrayBuffer(7));b.setUint8(0,0x11);b.setInt16(1,0,true);b.setInt16(3,Math.round(percent*100),true);b.setUint8(5,40);b.setUint8(6,51);return b}

export class Trainer{
 constructor(onchange=()=>{}){this.onchange=onchange;this.state='off';this.name='';this.error='';this.notes=[];this.clear()}
 clear(){this.w=0;this.rpm=0;this.seen=0;this.turned=0;this.crank=null;this.fromPower=false;this.control=null;this.ready=false;this.sent=null;this.goal=0;this.now=0}
 static get supported(){return!!navigator.bluetooth?.requestDevice}
 get on(){return this.state==='on'}
 // a trainer that has gone quiet counts as not pedalling, so the bike never rides on by itself
 get watts(){return this.on&&performance.now()-this.seen<3000?Math.max(0,this.w):0}
 get cadence(){return this.on&&performance.now()-this.turned<3000?this.rpm:0}
 set(state,error=''){this.state=state;this.error=error;this.onchange(this)}
 // must be called from a click. all: list every device, for a trainer that does not say what it is
 async pick(all=false){
  const opt=all?{acceptAllDevices:true,optionalServices:EXTRA}:{filters:[{services:[CPS]},{services:[FTMS]},...NAMES.map(namePrefix=>({namePrefix}))],optionalServices:EXTRA};let d;
  try{d=await navigator.bluetooth.requestDevice(opt)}catch(e){if(e.name!=='NotFoundError')this.set(this.state,'瀏覽器沒有開啟藍牙搜尋，請確認電腦藍牙已打開，也允許瀏覽器使用藍牙。');return false}
  this.leave();this.dev=d;this.name=d.name||'訓練台';this.lost=()=>this.dropped(d);d.addEventListener('gattserverdisconnected',this.lost);
  const my=this.run=(this.run||0)+1;this.set('connecting');
  try{await this.link(my);return this.on}catch(e){if(my!==this.run)return false;console.warn('trainer',e);const why=e.message==='no power'?'這個裝置沒有提供功率資料，請換一個裝置。':'沒有連上。請踩幾下喚醒訓練台，並關掉其他正在連它的 App，再試一次。';this.leave();this.set('off',why);return false}}
 async link(my){const d=this.dev,ok=()=>{if(my!==this.run)throw new Error('replaced')};this.clear();
  let timer;const g=await Promise.race([d.gatt.connect(),new Promise((_,no)=>timer=setTimeout(()=>no(new Error('timeout')),15000))]).finally(()=>clearTimeout(timer));ok();
  const service=async id=>{try{return await g.getPrimaryService(id)}catch{return null}},char=async(s,id)=>{try{return await s.getCharacteristic(id)}catch{return null}};
  const cps=await service(CPS),ftms=await service(FTMS),own=await service(OWN),info=await service(INFO);ok();
  const text=async id=>{const c=info&&await char(info,id);try{return c?new TextDecoder().decode(await c.readValue()).replace(/\0/g,'').trim():''}catch{return''}};
  const listen=async(s,id,f)=>{const c=s&&await char(s,id);if(!c)return false;ok();c.addEventListener('characteristicvaluechanged',e=>{if(my===this.run)f(e.target.value)});await c.startNotifications();return true};
  const a=await listen(cps,POWER,v=>this.power(readPower(v))),b=await listen(ftms,BIKE,v=>this.bike(readBike(v)));ok();if(!a&&!b)throw new Error('no power');
  const cp=ftms&&await char(ftms,CONTROL);if(cp)try{cp.addEventListener('characteristicvaluechanged',e=>{if(my===this.run)this.answer?.(e.target.value)});await cp.startNotifications();this.control=cp}catch(e){console.warn('trainer control',e)}
  const model=await text(0x2a24),firmware=await text(0x2a26);ok();
  this.notes=[['裝置',this.name+(model?` (${model})`:'')],['韌體',firmware||'沒有提供'],['功率 1818',a?'有':'沒有'],['健身器材 1826',ftms?'有':'沒有'],['FTMS 阻力控制 2AD9',this.control?'有':'沒有'],['CycleOps 專用控制',own?'有':'沒有找到']];
  this.set('on')}
 power(o){this.fromPower=true;this.w=o.watts;this.seen=performance.now();if(!o.crank)return;const[n,t]=o.crank,p=this.crank;this.crank=o.crank;if(!p)return;const turns=n-p[0]&65535,time=(t-p[1]&65535)/1024;if(turns&&time){const r=turns/time*60;if(r<220){this.rpm=r;this.turned=performance.now()}}}
 bike(o){if(o.watts!==undefined&&!this.fromPower){this.w=o.watts;this.seen=performance.now()}if(o.cadence!==undefined&&!this.crank){this.rpm=o.cadence;this.turned=performance.now()}}
 // an unexpected loss: try again, waiting longer each time
 async dropped(d){if(d!==this.dev||this.state==='connecting'||this.state==='off'||this.state==='lost')return;const my=this.run=this.run+1;this.set('lost');
  for(const s of[1,2,4,8,15,30]){await wait(s*1000);if(my!==this.run)return;try{await this.link(my);return}catch(e){if(my!==this.run)return;try{d.gatt.disconnect()}catch{}}}
  this.leave();this.set('off','訓練台斷線了，重試幾次都沒有連上。請踩幾下喚醒它，再按一次連接。')}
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
