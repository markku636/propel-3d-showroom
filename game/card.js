import {tr} from './i18n.js?v=01021216';
import {NAME} from './name.js?v=01021216';
// The picture of a result: a photograph of the rider's own bike on the road that was ridden, with the place, the time and the track over it. Everything is drawn in this browser; nothing is sent anywhere until the rider shares it.
const $=id=>document.getElementById(id),put=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
export const SIZES={post:{name:tr('貼文'),w:1080,h:1350},story:{name:tr('限時動態'),w:1080,h:1920}};
const FONT='"Hanken Grotesk","Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif',INK='#f4f2ec',DIM='rgba(244,242,236,.74)',MARK='#a9cbd6';
// what the picture says, from a finished ride. Heart rate and watts are only there when the rider asks for them; body weight and watts per kilo never
export function lines(f,show={}){const out=[];if(f.best)out.push([tr('最快單圈'),f.best]);if(f.speed)out.push([tr('平均時速'),f.speed+' km/h']);if(f.held)out.push([tr('達標時間'),f.held]);if(f.together)out.push([tr('一起騎'),f.together]);
 if(show.watts&&f.watts)out.push([tr('平均功率'),f.watts+' W']);if(show.pulse&&f.pulse)out.push([tr('平均心率'),f.pulse+' bpm']);return out}
export const fileName=d=>`ride-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}.jpg`;
const dateText=d=>`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
// cuts a text that is too long for its place
export function fit(x,t,w){if(x.measureText(t).width<=w)return t;while(t.length>1&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'}
export function draw(cv,photo,f,show,size){const{w,h}=size,x=cv.getContext('2d'),M=72;cv.width=w;cv.height=h;
 // the photograph fills the picture
 const k=Math.max(w/photo.width,h/photo.height);x.drawImage(photo,(w-photo.width*k)/2,(h-photo.height*k)/2,photo.width*k,photo.height*k);
 const shade=(y0,y1,a0,a1)=>{const g=x.createLinearGradient(0,y0,0,y1);for(let i=0;i<=8;i++){const t=i/8,s=t*t*(3-2*t);g.addColorStop(t,`rgba(13,14,16,${a0+(a1-a0)*s})`)}x.fillStyle=g;x.fillRect(0,Math.min(y0,y1),w,Math.abs(y1-y0))};
 const story=h>1600,foot=h-(story?250:M),rows=lines(f,show),ry=foot-86,low=ry;shade(low-560,h,0,.90);shade(0,story?460:280,.66,0);
 const text=(t,X,Y,px,{c=INK,wt=300,al='left',max=0}={})=>{x.font=`${wt} ${px}px ${FONT}`;x.textAlign=al;x.fillStyle=c;x.fillText(max?fit(x,t,max):t,X,Y)};x.textBaseline='alphabetic';
 const top=story?190:M+34;text(NAME,M,top,34,{wt:400});text(dateText(f.date),w-M,top,30,{c:DIM,al:'right'});
 // the line of the road, with a mark where it starts
 {const P=f.map,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),S=216/Math.max(x1-x0,y1-y0),ox=w-M-108-(x0+x1)/2*S,oy=low-250-(y0+y1)/2*S;x.lineJoin='round';x.lineCap='round';for(const[c,l]of[['rgba(13,14,16,.45)',13],[INK,5]]){x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo'](ox+p[0]*S,oy+p[1]*S));x.closePath();x.strokeStyle=c;x.lineWidth=l;x.stroke()}x.beginPath();x.arc(ox+P[0][0]*S,oy+P[0][1]*S,10,0,7);x.fillStyle=MARK;x.fill();x.lineWidth=4;x.strokeStyle='#121315';x.stroke()}
 const wide=w-2*M-270;
 if(f.name)text(f.name,M,low-362,36,{c:MARK,wt:400,max:wide});
 text(f.title,M,low-290,64,{wt:300,max:wide});text(f.where,M,low-236,32,{c:DIM,wt:400,max:wide});
 text(f.time,M,low-92,148,{wt:200,max:w-2*M});
 // one row of small figures
 const n=Math.max(3,rows.length);rows.forEach(([a,b],i)=>{const X=M+i*(w-2*M)/n;text(a,X,low-34,27,{c:DIM,wt:400});text(b,X,low+10,[42,38,33][n-3],{wt:300})});
 x.fillStyle='rgba(244,242,236,.28)';x.fillRect(M,foot-46,w-2*M,1.5);text(f.bike,M,foot,28,{c:INK,wt:400,max:(w-2*M)*.58});text(tr('設計討論用雛形，非官方產品'),w-M,foot,22,{c:DIM,al:'right'})}
export class Card{
 // on: {facts() → what the ride came to, photo(w, h, n) → a canvas, dare: opens the challenge link, or null}
 constructor(store,on){Object.assign(this,{store,on});this.size='post';this.show={watts:false,pulse:false};this.shot=0;this.blob=null;this.file=null;
  const touch=matchMedia('(pointer:coarse)').matches,apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;this.apple=apple;
  // can this browser hand a picture to other apps? Asked with a real file, because sharing a link and sharing a file are two different things
  let can=false;try{can=!!navigator.canShare?.({files:[new File([new Uint8Array(4)],'a.jpg',{type:'image/jpeg'})]})}catch{}this.can=can&&(touch||apple);
  $('s-size').innerHTML=Object.entries(SIZES).map(([k,s])=>`<button type="button" data-v="${k}">${s.name}</button>`).join('');$('s-size').onclick=e=>{const v=e.target.dataset?.v;if(v){this.size=v;this.make()}};
  $('s-shot').onclick=()=>{this.shot++;this.make()};for(const k of['watts','pulse'])$('s-'+k).onchange=e=>{this.show[k]=e.target.checked;this.make()};
  $('s-name').onchange=()=>{this.on.name($('s-name').value);$('s-name').value=this.on.name();this.make()};
  $('s-go').onclick=()=>this.send();$('s-copy').onclick=()=>this.copy();$('s-dare').onclick=()=>{$('card').close();this.on.dare()};$('s-close').onclick=()=>$('card').close()}
 async open(){const f=this.on.facts();this.shot=0;$('s-name').value=this.on.name();$('s-watts').checked=this.show.watts=false;$('s-pulse').checked=this.show.pulse=false;$('s-wr').hidden=!f.watts;$('s-pr').hidden=!f.pulse;$('s-dr').hidden=!this.on.canDare();$('card').showModal();await this.make()}
 async make(){const run=this.run=(this.run||0)+1,s=SIZES[this.size],f={...this.on.facts(),name:this.on.name()};this.file=null;for(const b of $('s-size').children)b.setAttribute('aria-pressed',b.dataset.v===this.size);$('s-go').disabled=$('s-copy').disabled=true;this.words();const busy=this.on.wait?.(tr('正在拍照'));try{await this.shoot(run,s,f)}finally{busy?.end()}}
 async shoot(run,s,f){
  // let the dialog show itself before the browser is busy
  await new Promise(r=>setTimeout(r,30));await Promise.race([Promise.all([200,300,400].map(w=>document.fonts?.load(`${w} 40px "Noto Sans TC"`,f.title+f.where+f.bike+(f.name||'')+NAME+[tr('設計討論用雛形，非官方產品'),tr('最快單圈'),tr('平均時速'),tr('平均功率'),tr('平均心率'),tr('達標時間'),tr('一起騎')].join('')).catch(()=>{}))),new Promise(r=>setTimeout(r,1500))]);if(run!==this.run)return;
  const cv=this.cv??=document.createElement('canvas');draw(cv,this.on.photo(s.w,s.h,this.shot),f,this.show,s);const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));if(run!==this.run||!blob)return;
  this.blob=blob;this.file=new File([blob],fileName(f.date),{type:'image/jpeg'});
  // a data address, so that pressing on the picture can save it in browsers inside other apps too
  const url=await new Promise(r=>{const q=new FileReader();q.onload=()=>r(q.result);q.readAsDataURL(blob)});if(run!==this.run)return;const i=$('s-pic');i.width=s.w;i.height=s.h;i.src=url;i.alt=tr`成績圖：${f.title}，${f.where}，${f.time}`;$('s-go').disabled=$('s-copy').disabled=false}
 words(t){put('s-go',this.can?tr('分享圖片'):this.apple||matchMedia('(pointer:coarse)').matches?tr('儲存圖片'):tr('下載圖片'));$('s-copy').hidden=this.can||!(navigator.clipboard?.write&&window.ClipboardItem);put('s-copy',tr('複製圖片'));
  put('s-tip',t||(this.can?this.apple?tr('按「分享圖片」後選 LINE 或 Instagram。要存到照片，選「儲存影像」。'):tr('按「分享圖片」後選 LINE、Instagram 或相簿。'):matchMedia('(pointer:coarse)').matches?tr('這個瀏覽器不能直接傳圖片。長按上面的圖就能儲存，再到 LINE 或 Instagram 貼上。'):tr('下載後就能傳到 LINE 或 Instagram，也可以直接複製再貼上。')))}
 // the file is ready before the press: a browser only lets a page share while the press is still fresh
 async send(){const f=this.file;if(!f)return;if(this.can)try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return;this.can=false;this.words(tr('傳不出去。長按上面的圖就能儲存，再到 LINE 或 Instagram 貼上。'));return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);put('s-tip',this.apple||matchMedia('(pointer:coarse)').matches?tr('沒有看到檔案的話，長按上面的圖也能儲存。'):tr('已下載。'))}
 async copy(){try{const c=document.createElement('canvas');c.width=this.cv.width;c.height=this.cv.height;c.getContext('2d').drawImage(this.cv,0,0);await navigator.clipboard.write([new ClipboardItem({'image/png':new Promise(r=>c.toBlob(r,'image/png'))})]);put('s-copy',tr('已複製'))}catch{put('s-copy',tr('複製不了，請用下載'))}setTimeout(()=>put('s-copy',tr('複製圖片')),2200)}
}
