import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/libs/meshopt_decoder.js';
import {pull,SIZE} from './load.js?v=12311350';
import {PAINTS,GROUPS,TYPES,PRODS,extra,chip,patch} from './paint.js?v=0dbe80c4';
// An old copy of the page kept by the browser has no frame colour row: ask once for the new page.
if(!document.getElementById('placeset')){const u=new URL(location.href);if(!u.searchParams.has('new')){u.searchParams.set('new','1');location.replace(u)}}

const HDMB=[39,22];   // download sizes of the high-detail version: full, phone
const $=id=>document.getElementById(id),stage=$('stage');
// Size M, millimetres. Origin is the bottom bracket, +x forward, +y up, +z the rider's right.
const G={stack:546,reach:388,hta:73,sta:73.5,ht:145,cs:405,drop:69.5,wb:980,rake:45,R:339};
const rad=Math.PI/180,rx=-Math.sqrt(G.cs**2-G.drop**2),fx=rx+G.wb,floor=G.drop-G.R,mid=new THREE.Vector3((rx+fx)/2,238,0);
$('spec').innerHTML=[['Stack（五通到頭管頂的高度）','546 mm'],['Reach（五通到頭管頂的水平距離）','388 mm'],['前後輪距','980 mm'],['後下叉長','405 mm'],['五通下降','69.5 mm'],['頭管長','145 mm'],['頭管角','73.0°'],['座管角','73.5°'],['前叉偏移','45 mm'],['龍頭／把手寬','100 / 400 mm'],['曲柄長','170 mm'],['輪胎／輪框高','700×28c / 50 mm'],['齒盤／飛輪','46-33 / 10-36']].map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');

let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false})}
catch{$('lt').textContent='這個瀏覽器無法顯示 3D（WebGL 沒有開啟）';$('load').classList.add('stuck')}
window.__bikeUp=true;
if(renderer){
renderer.debug.checkShaderErrors=false;
// what is being prepared and how far it is, first over the empty stage and later in the note at the top left
const coming=(t,p)=>{$('lt').textContent=`${t} ${Math.round(Math.min(.99,p)*100)}%`;$('lb').style.transform=`scaleX(${p})`};
const sorry=t=>new Promise(r=>{$('lt').textContent=t;$('load').classList.add('stuck');const b=$('lr');b.hidden=false;b.onclick=()=>{b.hidden=true;$('load').classList.remove('stuck');r()}});
// the graphics driver translates the shaders beside the page before the thing is drawn for the first time, so that nothing stands still
const warm=async o=>{try{await Promise.race([renderer.compileAsync(o,cam,scene),new Promise(r=>setTimeout(r,20000))])}catch(e){console.warn('shaders',e)}};
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;
const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','可以旋轉和縮放的公路車模型');stage.prepend(canvas);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,50,12000);

let studioEnv;
// Studio light: a dim room that gets darker towards the floor, soft boxes above and beside, and two thin strips low down. Baked into an environment map.
{const s=new THREE.Scene(),g=new THREE.SphereGeometry(11,48,32),c=[],p=g.attributes.position,R=[[-1,.12],[-.25,.16],[0,.30],[.35,.42],[1,.5]];for(let i=0;i<p.count;i++){const y=p.getY(i)/11;let v=R[0][1];for(let k=0;k<R.length-1;k++)if(y>=R[k][0])v=R[k][1]+(R[k+1][1]-R[k][1])*Math.min(1,(y-R[k][0])/(R[k+1][0]-R[k][0]));c.push(v,v,v)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 for(const[w,h,x,y,z,i]of[[14,3.2,0,6,0,4.6],[13,2.4,0,3.6,9,6.5],[13,2.4,0,3.6,-9,5.5],[2.4,6,9,2,0,4.5],[2.4,6,-9,2,0,3],[10,.5,0,-.6,9.4,1.6],[10,.5,0,-.6,-9.4,1.4]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 const pm=new THREE.PMREMGenerator(renderer);studioEnv=pm.fromScene(s,.02).texture;scene.environment=studioEnv;scene.environmentIntensity=1}
const sun=new THREE.DirectionalLight(0xffffff,.6);sun.position.set(mid.x+90,2100,150);sun.target.position.set(mid.x,floor,0);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-900,right:900,top:700,bottom:-700,near:500,far:3000});sun.shadow.radius=16;sun.shadow.blurSamples=20;sun.shadow.bias=-.0004;sun.shadow.normalBias=2;scene.add(sun,sun.target);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.ShadowMaterial({opacity:.24}));ground.rotation.x=-Math.PI/2;ground.position.y=floor;ground.receiveShadow=true;scene.add(ground);

const ctl=new OrbitControls(cam,canvas);ctl.enableDamping=!matchMedia('(prefers-reduced-motion:reduce)').matches;ctl.dampingFactor=.08;ctl.minDistance=420;ctl.maxDistance=9000;ctl.maxPolarAngle=Math.PI*.53;ctl.zoomSpeed=.9;ctl.rotateSpeed=.85;
let need=true;const draw=()=>{need=true};ctl.addEventListener('change',draw);

// ---- views: [label, azimuth from the drive side, elevation, target, width that must fit, height that must fit]
const V=[['整車',24,9,mid.toArray(),2060,1340],['側面',0,1,mid.toArray(),2060,1340],['車頭',52,14,[455,505,0],560,460],['傳動',16,5,[-215,20,40],690,440],['正面',90,5,[91,205,0],760,1560],['左側',205,9,mid.toArray(),2060,1340],['坐墊',38,24,[-222,765,0],400,300],['飛輪',24,8,[-330,60,40],430,340],['後方',-48,11,mid.toArray(),1900,1340],['俯視',0,80,[91,420,0],2060,760],['座桿',30,8,[-180,610,0],520,460]],SHOWN=[0,1,2,3,4,8,9,5];
let view=0,fly=null;
// ---- slow turntable, and a view that gives the bike the whole window
function spin(on){if(ctl.autoRotate===on)return;ctl.autoRotate=on;ctl.autoRotateSpeed=-1.6;$('spin').setAttribute('aria-pressed',on);draw()}
function wide(on){document.body.classList.toggle('wide',on);$('wide').setAttribute('aria-pressed',on);$('wide').textContent=on?'回到選配':'放大看車';if(on)scrollTo({top:0})}
$('spin').onclick=()=>{if(view!==0&&view!==1&&view!==5&&view!==8&&!ctl.autoRotate)go(0);spin(!ctl.autoRotate)};$('wide').onclick=()=>wide(!document.body.classList.contains('wide'));
addEventListener('keydown',e=>{if(e.key==='Escape')wide(false)});
const LIFT=27;   // on a phone the view buttons cover the bottom of the picture, so the bike sits a little higher
function pose(v){const[, az,el,t,w,h]=V[v],T=new THREE.Vector3(...t),k=Math.tan(cam.fov*rad/2),H=stage.clientHeight,padH=stage.clientWidth<=640?H/(H-LIFT*2):1.05;const d=Math.max(h*padH/(2*k),w/(2*k*cam.aspect));
 const a=az*rad,e=(world&&el>8&&el<15&&w>1800?el*.45:el)*rad;return{T,P:new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(d).add(T)}}
function go(v,now){view=v;spin(false);[...$('views').children].forEach(b=>{const on=+b.dataset.i===v;b.setAttribute('aria-pressed',on);if(on){const s=$('views');s.scrollTo({left:b.offsetLeft-(s.clientWidth-b.offsetWidth)/2,behavior:now?'auto':'smooth'})}});const p=pose(v);
 if(now||!ctl.enableDamping){fly=null;cam.position.copy(p.P);ctl.target.copy(p.T);ctl.update();draw();return}
 const s0=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)),s1=new THREE.Spherical().setFromVector3(p.P.clone().sub(p.T));let dt=s1.theta-s0.theta;dt-=Math.round(dt/(2*Math.PI))*2*Math.PI;
 fly={t:performance.now(),s0,s1,dt,a:ctl.target.clone(),b:p.T}}
$('views').innerHTML=SHOWN.map(i=>`<button type="button" data-i="${i}">${V[i][0]}</button>`).join('');
[...$('views').children].forEach(b=>b.onclick=()=>go(+b.dataset.i));
ctl.addEventListener('start',()=>{spin(false);fly=null;[...$('views').children].forEach(b=>b.setAttribute('aria-pressed',false));view=-1});
const zoom=f=>{fly=null;const o=cam.position.clone().sub(ctl.target);o.setLength(Math.min(ctl.maxDistance,Math.max(ctl.minDistance,o.length()*f)));cam.position.copy(ctl.target).add(o);ctl.update();draw()};
$('zin').onclick=()=>zoom(.8);$('zout').onclick=()=>zoom(1.25);
canvas.addEventListener('keydown',e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]}[e.key];if(e.key==='+'||e.key==='=')return zoom(.9);if(e.key==='-')return zoom(1.1);if(!k)return;e.preventDefault();
 const s=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target));s.theta+=k[0];s.phi=Math.min(ctl.maxPolarAngle,Math.max(.05,s.phi+k[1]));cam.position.setFromSpherical(s).add(ctl.target);ctl.update();draw()});

// ---- scenes: the studio is part of this file, the others are fetched when they are picked
const SCENES={studio:['攝影棚','radial-gradient(circle at 50% 40%,#fff,#c9c9cc)'],mountain:['山路','linear-gradient(#8fb9e6 30%,#7f9a8c 45%,#5f7d3e 62%,#4b4d50 64%)'],coast:['海邊','linear-gradient(#a9c8ea 38%,#1f7f93 40%,#2f9aa3 62%,#dcc39a 66%)'],city:['夜景','linear-gradient(#1b2850 35%,#c98f4c 48%,#2b2f45 58%,#14182a)']};
// Wind, waves and light on the water. They move while someone is looking and for half a minute after the last touch, then come to rest, so the page never drains a phone lying on the table. A slow graphics chip gets the still picture.
const calm=matchMedia('(prefers-reduced-motion:reduce)');let lastUse=performance.now(),onView=true,wait_=0,slowN=0,lastTick=0,frozen=false;for(const e of['pointerdown','pointermove','wheel','touchmove','keydown','scroll'])addEventListener(e,()=>{lastUse=performance.now()},{passive:true,capture:true});
new IntersectionObserver(e=>{onView=e[e.length-1].isIntersecting}).observe(stage);
const rested=()=>{frozen=false;slowN=0;lastUse=performance.now()};
function live(now,dt){const left=(lastUse+30000-now)/1000,go=!frozen&&!calm.matches&&onView&&!document.hidden&&left>0;live.on=go;if(!go){slowN=0;return}
 const gap=now-lastTick;lastTick=now;slowN=busy?0:gap>75?slowN+Math.min(gap,300):Math.max(0,slowN-20);if(slowN>1500){frozen=true;return}
 wait_+=dt;if(wait_<(SMALL?.040:.031)&&!need)return;world.time.value+=Math.min(wait_,.1)*Math.min(1,left/2.5);wait_=0;need=true}
live.n=0;
let world=null,place_='studio',want='studio';const studioSun=[sun.position.clone(),sun.color.clone(),sun.intensity,sun.shadow.radius],lowest=ctl.maxPolarAngle;
function light(p,c,i,r,wide=0){Object.assign(sun.shadow.camera,{left:-900-wide,right:900+wide,top:700+wide,bottom:-700-wide,far:wide?5200:3000});sun.shadow.camera.updateProjectionMatrix();sun.position.copy(p);sun.color.copy(c);sun.intensity=i;sun.shadow.radius=r;renderer.shadowMap.needsUpdate=true}
async function setPlace(k,quiet){if(!Object.hasOwn(SCENES,k))k='studio';want=k;marks();if(k===place_)return;let w=null;
 if(k!=='studio'){let got=0;const say_=(t,p)=>{if(!quiet&&want===k)note(t,true,p)};say_(`正在下載${SCENES[k][0]}場景`,0);try{const{buildScene}=await import('./scenes.js?v=12311350');if(want!==k)return;w=await buildScene(k,{renderer,floor,contacts:[rx,fx],url:`./scene-${k}.json?v=0dbe80c4`,onto:n=>say_(`正在下載${SCENES[k][0]}場景`,.7*(got+=n)/SIZE['scene-'+k]),step:()=>say_('正在佈置場景',.72)});if(want===k){say_('正在準備畫面',.88);await warm(w.group)}}catch(e){console.error(e);if(want===k){want=place_;marks();note(`${SCENES[k][0]}場景沒有載入成功，請再點一次。`)}return}
  if(want!==k){w.dispose();return}}
 world?.dispose();world=w;place_=k;rested();ground.visible=!w;scene.environment=w?w.env:studioEnv;scene.environmentIntensity=w?w.envI:1;
 if(w){scene.add(w.group);light(new THREE.Vector3(...w.sun).normalize().multiplyScalar(2300).add(sun.target.position),new THREE.Color(w.sunC),w.sunI,w.shadow,450)}else light(...studioSun);cam.far=w?450000:12000;cam.updateProjectionMatrix();
 stage.dataset.place=k;if(view===0||view===5||view===8)go(view);try{localStorage.setItem('bike-place-1',k)}catch{}if(!quiet)note(k==='studio'?'回到攝影棚。':`換到${SCENES[k][0]}了。`);draw()
 if(w&&!matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)>500&&renderer.capabilities.maxTextureSize>=8192&&!navigator.connection?.saveData)w.sharpen(`./far-${k}.json?v=0dbe80c4`,draw).catch(e=>console.warn('far picture',e))}
$('placeset').innerHTML=Object.entries(SCENES).map(([k,q])=>`<button type="button" data-place="${k}"><i style="background:${q[1]}"></i><span>${q[0]}</span></button>`).join('');
$('placeset').onclick=e=>{const k=e.target.closest('button')?.dataset.place;if(k)setPlace(k)};
function marks(){for(const b of $('placeset').children)b.setAttribute('aria-pressed',b.dataset.place===want)}marks();

// ---- dimension overlay
const dims=new THREE.Group();dims.visible=false;scene.add(dims);const tags=[];
{const Z=95,pts=[],L=(a,b)=>pts.push(...a,Z,...b,Z),tag=(t,x,y)=>{const e=document.createElement('span');e.textContent=t;e.hidden=true;$('labels').append(e);tags.push({e,p:new THREE.Vector3(x,y,Z)})};
 const tick=(x,y,h)=>h?L([x,y-9],[x,y+9]):L([x-9,y],[x+9,y]);
 const by=floor-38;L([rx,by],[fx,by]);tick(rx,by,1);tick(fx,by,1);L([rx,G.drop],[rx,by]);L([fx,G.drop],[fx,by]);tag('前後輪距 980',(rx+fx)/2,by);
 L([0,0],[0,G.stack]);tick(0,G.stack);L([0,G.stack],[G.reach,G.stack]);tick(G.reach,G.stack,1);tick(0,0);tag('Stack 546',0,330);tag('Reach 388',G.reach*.5,G.stack+2);
 L([rx,G.drop],[0,0]);tag('後下叉 405',rx*.52,G.drop*.5-60);
 L([rx,G.drop],[fx,G.drop]);L([70,0],[70,G.drop]);L([0,0],[80,0]);L([rx*.52,G.drop*.5],[rx*.52,G.drop*.5-60]);tag('五通下降 69.5',215,20);
 const h=[Math.cos(G.hta*rad),-Math.sin(G.hta*rad)];L([G.reach-h[0]*150,G.stack-h[1]*150],[G.reach+h[0]*620,G.stack+h[1]*620]);tag('頭管角 73°',G.reach-h[0]*150,G.stack-h[1]*175);
 const s=[-Math.cos(G.sta*rad),Math.sin(G.sta*rad)];L([0,0],[s[0]*820,s[1]*820]);tag('座管角 73.5°',s[0]*650,s[1]*650);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x101010,depthTest:false,transparent:true}));l.renderOrder=9;dims.add(l)}
const q=new THREE.Vector3();let dimsOn=false;
let side=true;
// The sizes only read from the side, so they step back when the bike is seen from the front, rear or above.
function place(){if(!dimsOn)return;const s=Math.abs(q.copy(cam.position).sub(ctl.target).normalize().z)>.88;if(s!==side){side=s;dims.visible=s;tags.forEach(t=>t.e.hidden=!s);draw()}if(!s)return;const w=stage.clientWidth,h=stage.clientHeight;for(const t of tags){q.copy(t.p).project(cam);const x=(q.x+1)/2*w,y=(1-q.y)/2*h;t.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`}}
$('dims').onclick=()=>{const on=dimsOn=!dimsOn;side=true;dims.visible=on;$('dims').setAttribute('aria-pressed',on);tags.forEach(t=>t.e.hidden=!on);if(on)go(1);draw()};

// ---- the build: what the person has chosen so far, kept in this browser
const BASE={grade:'SL',step:2,type:0,prod:'day',matte:0,main:'WT-001',second:'BU-003',logo:'BU-002',rim:50,crank:170,stem:100,bar:400,cas:36,saddle:'amp',tape:'black',cage:0};
// The two grades, from the spec tables on Giant Taiwan's site: Propel Advanced SL 1 Force and Propel Advanced Pro 0-AXS, size M
const GRADES={SL:{name:'Advanced SL',bike:'Propel Advanced SL 1 Force',post:'一體式座桿',color:'白晝流星',price:258000,stock:{crank:170,cas:36,rim:50,bar:400,stem:100,saddle:'amp'},rings:'46/33T',wheel:'CADEX Ultra 50'},
 PRO:{name:'Advanced Pro',bike:'Propel Advanced Pro 0-AXS',post:'Vector 複合材料座桿',color:'黑',price:188000,stock:{crank:170,cas:33,rim:50,bar:400,stem:100,saddle:'sl'},rings:'48/35T',wheel:'Giant SLR 0 50'}};
// Which factory colour shows: only Advanced SL has more than one, and only while no custom template is chosen.
const prod=()=>cfg.type===0&&cfg.grade==='SL'?cfg.prod:'day',prodName=()=>cfg.grade==='SL'?PRODS[cfg.prod][0]:G_().color;
// The two SL 0 RED colours come with SRAM RED on the maker's page: Miami 33/46, silver 37/50. The bright links and chainrings follow the colour.
const red=()=>cfg.grade==='SL'&&!cfg.type&&cfg.prod!=='day',teeth=()=>red()?(cfg.prod==='silver'?'50/37T':'46/33T'):GRADES[cfg.grade].rings,bigRing=()=>+teeth().slice(0,2);
const G_=()=>GRADES[cfg.grade],STOCK=()=>G_().stock;
// Saddles from the maker's parts pages: name, shape mesh, rail mesh, rail material, size
const SADDLES={amp:['CADEX AMP','amp','amp','官網規格表沒寫',''],slr:['Fleet SLR','fleet','slr','碳纖維，9 mm','145 × 248 mm'],sl:['Fleet SL','fleet','sl','超輕不銹鋼，7 mm','145 × 248 mm'],asl:['Approach SL','app','app','SST 不銹鋼，7 mm','145 × 270 mm'],app:['Approach','app','app','高碳鋼，7 mm','145 × 270 mm']};
const TAPES={black:['黑','#434446'],white:['白','#d8d7d3'],grey:['灰','#7d7f82'],red:['紅','#b3202c'],blue:['藍','#1c4fa8'],yellow:['黃','#d9b900']};
let cfg={...BASE};try{const o=JSON.parse(localStorage.getItem('bike-build-2')||'{}');for(const k in BASE)if(typeof o[k]===typeof BASE[k])cfg[k]=o[k];if(!Object.hasOwn(PRODS,cfg.prod)||!PAINTS[cfg.main]||!PAINTS[cfg.second]||!PAINTS[cfg.logo]||!TYPES[cfg.type]||!SADDLES[cfg.saddle]||![33,36].includes(cfg.cas)||!GRADES[cfg.grade])cfg={...BASE}}catch{}

// ---- logos: each file keeps its own shape and is scaled to fit. The custom templates let the buyer pick the logo colour, so there the file is filled with that colour.
const LOGOS=[['giant','GIANT','下管兩側'],['symbol','車頭標誌','頭管正面'],['propel','PROPEL','上管前段，白晝流星和自選配色還有後下叉兩側'],['cadex','CADEX','前後輪框兩側，只用在 Advanced SL']];
// Official files shown by default, as SVG text by slot. PROPEL is the outlined word from Giant Taiwan's 2026 bike flyer (PDF), only turned upright. Add cadex to logos.json when it arrives.
// The chainstays carry the name on the Advanced SL 1 Force only; the Advanced SL 0 RED and Advanced Pro 0 photos show it on the top tube alone.
const files=fetch('./logos.json?v=0dbe80c4').then(r=>r.json()).then(j=>Object.fromEntries(Object.entries(j).map(([k,s])=>[k,'data:image/svg+xml,'+encodeURIComponent(s)]))).catch(()=>({}));
const areas={},img={};let say=0,open=false;const KEY=k=>k==='giant'?'bike-logo-file':'bike-logo-file-'+k;
const note=(t,hold,part)=>{$('mt').textContent=t+(part===undefined?'':` ${Math.round(Math.min(.99,part)*100)}%`);$('mr').hidden=!hold;$('msg').classList.toggle('busy',!!hold);$('mb').style.transform=`scaleX(${part||0})`;$('msg').hidden=false;clearTimeout(say);if(!hold)say=setTimeout(()=>$('msg').hidden=true,4200)};
function paint(k){const list=k==='giant'?[...(areas.giant||[]),...(areas.fork||[]),...(areas.forklow||[])]:k==='cadex'?[...(areas.cadex50||[]),...(areas.cadex40||[])]:areas[k]||[];
 for(const m of list){const[,slot,n]=m.name.split('_'),im=img[k],hide=(slot==='fork'&&cfg.type!==2||slot==='forklow'&&prod()!=='miami')||slot.startsWith('fork')&&!im||slot==='propel'&&+n<2&&!cfg.type&&(cfg.grade==='PRO'||prod()!=='day')||slot.startsWith('cadex')&&(slot!=='cadex'+cfg.rim||cfg.grade==='PRO');m.visible=!hide&&(!!im||open);if(!m.visible)continue;
 const[aw,ah]=m.userData.size,W=aw>150?2048:1024,H=Math.round(W*ah/aw),c=document.createElement('canvas'),x=c.getContext('2d');c.width=W;c.height=H;
 // TYPE 2 changes colour part way up the down tube, so the name is smaller there and sits below the border.
 const low=slot==='giant'&&cfg.type===2,w0=low?W*.76:W,x0=low&&n==='1'?W-w0:0,own=cfg.type>0&&k!=='cadex',p=PAINTS[cfg.logo],silver=!cfg.type&&(cfg.grade==='PRO'||prod()==='silver')&&k!=='cadex',white=prod()==='miami'&&k!=='cadex';
 if(im){const iw=im.naturalWidth||1000,ih=im.naturalHeight||300,s=Math.min(w0*.96/iw,H*.9/ih);x.drawImage(im,x0+(w0-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);
  if(own){x.globalCompositeOperation='source-in';let f=p.c;if(p.kind>1&&p.kind<4){f=x.createLinearGradient(0,0,W,H);for(let i=0;i<9;i++)f.addColorStop(i/8,i%2?p.c2:p.c)}x.fillStyle=f;x.fillRect(0,0,W,H)}
  if(white){x.globalCompositeOperation='source-in';x.fillStyle='#e9e9ea';x.fillRect(0,0,W,H)}
  if(k==='propel'&&!own&&!silver&&!white){x.globalCompositeOperation='source-in';x.fillStyle=+n<2?'#6b5f57':'#7f776f';x.fillRect(0,0,W,H)}
  if(silver){x.globalCompositeOperation='source-in';const f=x.createLinearGradient(0,0,0,H);[['#a4a8ae',0],['#c3c6ca',.45],['#8f9399',1]].forEach(([c,t])=>f.addColorStop(t,c));x.fillStyle=f;x.fillRect(0,0,W,H)}}
 else{const w=Math.max(4,H*.05);x.fillStyle='rgba(0,80,252,.2)';x.fillRect(0,0,W,H);x.strokeStyle='#0050fc';x.lineWidth=w;x.setLineDash([w*5,w*3]);x.strokeRect(w/2,w/2,W-w,H-w)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();m.material.map?.dispose();m.material.map=t;
 m.material.metalness=im&&own?[0,.4,.1,.5,1][p.kind]:silver?.45:0;m.material.roughness=im&&own&&p.kind===4?(cfg.matte?.36:.14):cfg.matte?.62:.42;m.material.needsUpdate=true}draw()}
async function setLogo(k,url,quiet){const im=new Image();im.src=url;try{await im.decode()}catch{note('這個檔案讀不出圖片，請換 SVG 或 PNG。');return false}
 img[k]=im;paint(k);row(k);if(!quiet)note(`${LOGOS.find(l=>l[0]===k)[1]} 已放上${LOGOS.find(l=>l[0]===k)[2]}。`);return true}
$('rows').innerHTML=LOGOS.map(([k,n,w])=>`<li><div><b>${n}</b><span>${w}</span></div><button type="button" id="off-${k}" hidden>拿掉</button><label class="file"><input id="file-${k}" type="file" accept=".svg,.png,.webp,.jpg,.jpeg,image/*" aria-label="選 ${n} 的檔案"><em id="pick-${k}">選檔案</em></label></li>`).join('');
const row=k=>{$('off-'+k).hidden=!img[k];$('pick-'+k).textContent=img[k]?'換檔案':'選檔案'};
for(const[k]of LOGOS){$('file-'+k).onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const r=new FileReader();r.onload=async()=>{if(await setLogo(k,r.result))try{localStorage.setItem(KEY(k),r.result)}catch{}};r.readAsDataURL(f)};
 $('off-'+k).onclick=()=>{delete img[k];try{localStorage.removeItem(KEY(k))}catch{}paint(k);row(k)}}
$('files').ontoggle=()=>{open=$('files').open&&cfg.step===2;LOGOS.forEach(l=>paint(l[0]))};

// The production bike carries its name in a rainbow foil. The file's shape is untouched; only its fill changes with the viewing angle.
const foil={value:0};
function foilOn(m){m.onBeforeCompile=s=>{s.uniforms.uFoil=foil;s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uFoil;
vec3 band(float t){t=fract(t)*7.;vec3 c[8];c[0]=vec3(.115,.115,.20);c[1]=vec3(.10,.17,.34);c[2]=vec3(.27,.46,.58);c[3]=vec3(.50,.60,.56);c[4]=vec3(.46,.33,.11);c[5]=vec3(.24,.10,.06);c[6]=vec3(.125,.10,.17);c[7]=c[0];int i=int(floor(t));float f=smoothstep(0.,1.,fract(t));for(int k=0;k<7;k++)if(k==i)return mix(c[k],c[k+1],f);return c[0];}`).replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
if(uFoil>.5){vec3 V=normalize(vViewPosition);diffuseColor.rgb=band(1.80-vMapUv.y*1.05-vMapUv.x*.12+dot(normal,V)*1.2+V.x*.7);roughnessFactor=.32;metalnessFactor=.2;}`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n')};return m}

// ---- paint and parts on the model
// Pearl white for Advanced SL and a brown-black metallic for Advanced Pro, matched by eye to the side photos.
const PRODUCTION={SL:'#cccccb',PRO:'#2a2321'};
const U={uA:{value:[0,1,2,3].map(()=>new THREE.Color())},uKind:{value:new THREE.Vector2()},uType:{value:0},uScheme:{value:0},uMatte:{value:0}},parts={},cockpit=[],coats=[];
function applyPaint(){foil.value=cfg.type||cfg.grade==='PRO'||prod()!=='day'?0:1;U.uScheme.value=['day','miami','silver'].indexOf(prod());const a=PAINTS[cfg.main],b=PAINTS[cfg.second],own=cfg.type>0;U.uA.value[0].set(own?a.c:PRODUCTION[cfg.grade]);U.uA.value[1].set(own?a.c2:PRODUCTION[cfg.grade]);U.uA.value[2].set(b.c);U.uA.value[3].set(b.c2);
 U.uKind.value.set(own?a.kind:cfg.grade==='PRO'?1:0,b.kind);U.uType.value=cfg.type;const mt=own&&cfg.matte;U.uMatte.value=mt?1:0;for(const m of coats){m.clearcoat=mt?0:1}LOGOS.forEach(l=>paint(l[0]));draw()}
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
function applyParts(){for(const[n,m]of Object.entries(parts)){const[k,v]=n.split('_');const pro=cfg.grade==='PRO',rings=bigRing(),set=(red()?'R':'')+rings;if(k==='rim')m.visible=+v===cfg.rim;if(k==='spoke'||k==='nip')m.visible=v===cfg.rim+''||v===(cfg.rim===50&&!pro?'c50':'s'+cfg.rim);
  if(k.startsWith('post')||k==='frame'&&(v==='sl'||v==='pro'))m.visible=v===(pro?'pro':'sl');if(k==='ringd'||k==='rings'||k==='ringx')m.visible=v===set;if(k==='rdl'||k==='rdk')m.visible=v===(red()?'red':'force');if(k==='cal'||k==='fdt'||k==='cas'||k==='casl'||k==='chain'||k==='rim'||k==='spoke'||k==='crank'){const[c,j,q]=(red()?{cal:[0xc4c6c9,.9,.26],fdt:[0xc9cbcd,.9,.3],cas:[0x9c978d,1,.36],casl:[0xd4d6d8,.85,.4],chain:[0xd6d3cd,1,.30],rim:[0x323234,.1,.58],spoke:[0x363637,.2,.5],crank:[0x2b2b2d,.2,.38]}:{cal:[0x3b3c3e,.35,.4],fdt:[0x5d5766,.8,.32],cas:[0xaeaba7,1,.32],casl:[0xb6b4b0,1,.34],chain:[0xbdb9b2,1,.32],rim:[0x413f3d,.1,.56],spoke:[0x42403e,.25,.48],crank:[0x3a3938,.25,.4]})[k];m.material.color.set(c);m.material.metalness=j;m.material.roughness=q}if(k==='fd'||k==='fdm'||k==='fdt'){const at=m.userData.at??=m.position.clone(),u=(rings-46)/2;m.position.copy(at);m.position.x-=1.15*u;m.position.y+=3.88*u}if(k==='crank'||k==='crankm')m.visible=+v===cfg.crank;if(k==='cas'||k==='casd'||k==='casl')m.visible=+v===cfg.cas;if(['chain','pul','ringm'].includes(k))m.visible=v===cfg.cas+'-'+rings;if(k==='cage'||k==='cagem')m.visible=cfg.cage===1;if(k==='sad')m.visible=v===SADDLES[cfg.saddle][1];if(k==='rail')m.visible=v===SADDLES[cfg.saddle][2];if(k==='sad'||k==='rail')m.position.y=(m.userData.y0??=m.position.y)+(pro?v==='amp'?5.4:0:v==='amp'?0:-5.4)}   // the two post heads hold the rails at different heights
 // The bar and stem are one moulded part, so a longer stem slides everything ahead of the steerer and a narrower bar moves both ends in.
 const dx=cfg.stem-100,dz=(cfg.bar-400)/2;for(const m of cockpit){const p=m.geometry.attributes.position,b=m.userData.base;for(let i=0;i<b.length;i+=3){const x=b[i],z=b[i+2],a=Math.abs(z);p.array[i]=x+dx*Math.max(ss(420,457,x),ss(28,62,a));p.array[i+2]=z+Math.sign(z)*dz*ss(40,130,a)}p.needsUpdate=true}
 if(parts.ck_tape)parts.ck_tape.material.color.set(TAPES[cfg.tape][1]);paint('cadex');renderer.shadowMap.needsUpdate=true;draw()}


// ---- the five steps of the official page
const nt=n=>'NT$'+n.toLocaleString('en-US'),nameOf=id=>`${PAINTS[id].name} ${id}`;
const STEPS=['車款','等級','塗裝','零件','確認'];let target='main';
const seg=(id,items,cur,cols)=>`<div class="seg" role="group" style="--n:${cols||items.length}">${items.map(([v,t,s,off])=>`<button type="button" data-set="${id}" data-v="${v}" aria-pressed="${v==cur}" ${off?'disabled':''}>${t}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`;
const slots=()=>cfg.type===1?[['main','B','車身顏色'],['logo','C','商標顏色']]:[['main','B','車身主色'],['second','C',cfg.type===2?'前後截色':'前後漸層色'],['logo','D','商標顏色']];
const used=()=>cfg.type===1?[cfg.main]:[cfg.main,cfg.second];
function blocked(p,t){if(cfg.type===2&&p.kind===4)return'電鍍系列不能用在 TYPE 2';if(t==='logo'&&used().includes(p.id))return'商標不能和車身同色'}
// Keeps the build inside the two rules the page states, and says what was changed.
function settle(){if(cfg.type===0)return;const msg=[],ch=[];if(cfg.type===2)for(const[k,d]of[['main','WT-001'],['second','BU-003'],['logo','BU-002']])if(PAINTS[cfg[k]].kind===4){cfg[k]=d;ch.push(slots().find(s=>s[0]===k)[2]+'「'+PAINTS[d].name+'」')}
 if(ch.length)msg.push('電鍍系列不能用在 TYPE 2，已改成'+ch.join('、'));if(used().includes(cfg.logo)){cfg.logo=['BK-001','WT-001','BU-003'].find(c=>!used().includes(c));msg.push('商標不能和車身同色，已改成'+PAINTS[cfg.logo].name)}if(msg.length)note(msg.join('。')+'。')}
const HTML=[
 ()=>seg('model',[['Propel','Propel','3 種版型'],['TCR','TCR','3 種版型',1],['Defy','Defy','1 種版型',1],['Trinity','Trinity','3 種版型',1]],'Propel',2)+`<p>官網客製目前開放這四個車系。這裡只有 Propel 有 3D 模型，其他三個還沒做。</p>`,
 ()=>seg('grade',Object.entries(GRADES).map(([k,g])=>[k,g.name,g.post]),cfg.grade,2)+`<h3>這個等級的 3D 模型</h3><dl><dt>車款</dt><dd>2027 ${G_().bike}，M 號</dd><dt>車架</dt><dd>${cfg.grade==='PRO'?'Advanced':'Advanced SL'} 等級碳纖維</dd><dt>前叉</dt><dd>Advanced SL 等級碳纖維</dd><dt>座桿</dt><dd>${G_().post}</dd><dt>大盤，飛輪</dt><dd>${teeth()}，10-${STOCK().cas}T</dd><dt>輪組</dt><dd>${G_().wheel}</dd><dt>坐墊</dt><dd>${SADDLES[STOCK().saddle][0]}</dd><dt>量產色售價</dt><dd>${nt(G_().price)}</dd></dl><p>規格和售價取自官網車款頁。兩個等級的車架角度和主要尺寸相同，差在碳纖維等級、座桿和配備。換等級時，還是原配的零件會跟著換成新等級的原配，你改過的零件會留著。</p><p>官網寫塗裝版型適用 Propel 系列，沒有逐一列出年式和型號，所以這台能不能客製要問門市。</p>`,
 ()=>{const s=slots();if(!s.some(x=>x[0]===target))target='main';let h=`<h3>版型</h3>`+seg('type',TYPES.map((t,i)=>[i,t[0]]),cfg.type)+`<p>${cfg.type===0&&cfg.grade==='PRO'?'官網這款的「黑」：帶細閃的深棕黑車架，GIANT 字樣是銀色。選 TYPE 1 到 3 就能自己配色。白晝流星、邁阿密霓彩和銀／綠是 Advanced SL 的塗裝，點 3D 畫面下方的「車架顏色」就會連等級一起換。':TYPES[cfg.type][1]}</p>`;
  if(!cfg.type&&cfg.grade==='SL')h+=`<h3>${PRODS[cfg.prod][0]}</h3><p>${PRODS[cfg.prod][2]}</p>${cfg.prod==='day'?'':`<p>官網只在 SL 0 RED 整車（${nt(RED)}）上賣這個塗裝，用的是 SRAM RED 和 CADEX Max 50。這裡換車架和前叉的顏色，變速器、大盤和卡鉗的外觀也換成 SRAM RED 的樣子（沒有放品牌字樣），輪組和其他零件照你選的。</p>`}<p>三款量產色在 3D 畫面下方的「車架顏色」切換。選 TYPE 1 到 3 就能自己配色。</p>`;
  if(cfg.type){const p=PAINTS[cfg[target]];h+=`<h3>A 表面處理</h3>`+seg('matte',[[0,'亮光'],[1,'消光']],cfg.matte)+`<h3>配色</h3><div class="slots" role="group" aria-label="要改哪個顏色">${s.map(([k,l,t])=>`<button type="button" data-target="${k}" aria-pressed="${k===target}"><i style="background:${chip(PAINTS[cfg[k]])}"></i><span>${l} ${t}<small>${PAINTS[cfg[k]].name}</small></span></button>`).join('')}</div>`+
   GROUPS.map(([g,x,f])=>`<h4>${g}${x?`<span>${x}</span>`:''}</h4><div class="chips" role="group" aria-label="${g}">${Object.values(PAINTS).filter(f).map(q=>{const b=blocked(q,target);return`<button type="button" data-set="${target}" data-v="${q.id}" aria-pressed="${q.id===p.id}" ${b?`disabled title="${b}"`:''}><i style="background:${chip(q)}"></i>${q.name}</button>`}).join('')}</div>`).join('')+
   `<p>色名、色號和加價（新台幣）照官網色卡，螢幕上的顏色是從色卡圖取的近似色。官網最後一步的小標色（黑、白、銀）要有官方小標檔才能放，這裡先沒做。</p>`}return h},
 ()=>`<h3>大齒盤，腿長</h3>`+seg('crank',[[165,'165 mm'],[170,'170 mm','M 號原配']],cfg.crank)+`<p>${red()?`${prodName()}照官網裝 SRAM RED，大盤是 ${teeth()}。零件上的品牌字樣沒有放。`:`這個等級的大盤齒數是 ${teeth()}。`}</p>`+`<h3>飛輪，齒比</h3>`+seg('cas',cfg.grade==='PRO'?[[33,'10-33T','原配'],[36,'10-36T','Pro 1-AXS 的規格']]:[[36,'10-36T','原配'],[33,'10-33T','SL 0 RED 的規格']],cfg.cas)+`<h3>前後輪組，框高</h3>`+seg('rim',[[50,'50 mm',G_().wheel+'，原配'],[40,'40 mm','例：SLR 0 40']],cfg.rim)+`<h3>車把手，寬度</h3>`+seg('bar',[[380,'380 mm'],[400,'400 mm','M 號原配']],cfg.bar)+`<h3>車手豎桿，長度 mm</h3>`+seg('stem',[[80,'80'],[90,'90'],[100,'100','原配'],[110,'110']],cfg.stem)+`<h3>坐墊，款式</h3>`+seg('saddle',Object.entries(SADDLES).map(([k,s])=>[k,s[0],[s[4],k===STOCK().saddle?'原配':''].filter(Boolean).join('，')]),cfg.saddle,2)+`<p>座弓材質：${SADDLES[cfg.saddle][3]}。${cfg.saddle==='asl'||cfg.saddle==='app'?'Approach SL 和 Approach 外型相同，差在座弓材質。':'座弓材質跟著款式，不能另外選。'}</p>`+
  `<h3>把手帶顏色<span class="own">原型選項，官網客製頁沒有</span></h3><div class="chips tape" role="group" aria-label="把手帶顏色">${Object.entries(TAPES).map(([k,t])=>`<button type="button" data-set="tape" data-v="${k}" aria-pressed="${k===cfg.tape}"><i style="background:${t[1]}"></i>${t[0]}</button>`).join('')}</div>`+`<h3>水壺架<span class="own">原型選項，官網客製頁沒有</span></h3>`+seg('cage',[[0,'不裝'],[1,'裝兩個','照 SL 0 RED 照片做']],cfg.cage)+
  `<p>官網客製頁列了這六大零件，但沒有寫每項有哪些可選。這裡的選項取自 2027 Propel 的官網規格表和零件頁，哪些真的開放客製、能不能互搭，要由門市確認。11-34T 是 Shimano 車款的規格，這台是 SRAM，所以沒放。官網原配附功率計，這裡沒有另外做選項。</p>`,
 ()=>{const l=lines();return`<h3>價格小計</h3><div id="quote">${quoteHTML()}</div>${priceHTML()}<p>塗裝加價是 2026 年 12 月 25 日、整車價是 12 月 26 日、SL 0 RED 整車價是 12 月 28 日官網上的金額。這是試算，不是報價。</p><h3>配置清單</h3><dl>${l.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl><p>最後的價格、尺寸和零件搭配，由客製化門市確認並簽工單。</p><div class="acts"><button type="button" id="copy" class="main">複製配置清單</button><button type="button" id="reset">重設</button></div><textarea id="text" readonly rows="6" hidden aria-label="配置清單"></textarea><p><a href="https://www.giant-bicycles.com/tw/custom-bike" target="_blank" rel="noopener">官網客製化頁和服務門市</a></p>`}];
function lines(){const own=cfg.type>0,r=[['車款','Propel'],['等級',G_().name+'，M 號'],['座桿',G_().post],['版型',own?TYPES[cfg.type][0]:'量產色，'+prodName()]];if(own){r.push(['表面處理',cfg.matte?'消光':'亮光']);for(const[k,,t]of slots())r.push([t,nameOf(cfg[k])])}
 r.push(['大齒盤',`${teeth()}，腿長 ${cfg.crank} mm`],['飛輪齒比',`10-${cfg.cas}T`],['輪組框高',cfg.rim+' mm'],['把手寬度',cfg.bar+' mm'],['豎桿長度',cfg.stem+' mm'],['坐墊',SADDLES[cfg.saddle][0]],...(cfg.saddle==='amp'?[]:[['座弓材質',SADDLES[cfg.saddle][3]]]),['把手帶（原型選項）',TAPES[cfg.tape][0]],['水壺架（原型選項）',cfg.cage?'裝兩個':'不裝']);return r}
// ---- price subtotal. Bike price and paint surcharges are the ones Giant Taiwan's site shows (paint read 2026-12-25, bikes 2026-12-26).
// The site says a part costs the difference between suggested retail prices but lists none, so parts start from WEB below and can be typed over.
const RED=358000,GRADIENT=3000,bikeKey=()=>cfg.grade==='PRO'?'bikePRO':'bike',bikeP=()=>price[bikeKey()]??G_().price;
// The 50 mm wheelset is a different product in each grade, so its price is kept apart.
const PK=(k,o)=>k==='rim'&&o===50&&cfg.grade==='PRO'?'rim:50PRO':k+':'+o;
const PARTS=[['crank','大齒盤',[[165,'165 mm'],[170,'170 mm']]],['cas','飛輪',[[36,'10-36T'],[33,'10-33T']]],['rim','前後輪組',[[50,'50 mm'],[40,'40 mm']]],['bar','車把手',[[380,'380 mm'],[400,'400 mm']]],['stem','車手豎桿',[[80,'80 mm'],[90,'90 mm'],[100,'100 mm'],[110,'110 mm']]],['saddle','坐墊',Object.entries(SADDLES).map(([k,s])=>[k,s[0]])]];
// Public stand-alone prices read 2026-12-28. Not Giant's custom-swap prices. [NT$, kind, where]. US list prices x 33.031 (Taipei close that day), rounded to NT$100.
const RATE=33.031,us=(n,w)=>[Math.round(n*RATE/100)*100,'us',`${w} US$${n}`],each=(k,o,v)=>Object.fromEntries(o.map(x=>[k+':'+x,v]));
const WEB={...each('crank',[165,170],us(865,'SRAM 官網')),...each('cas',[36,33],us(215,'SRAM 官網')),'rim:50':[95000,'tw','CADEX 台灣官網'],'rim:40':[55800,'shop','SLR 0 40，台灣網路店家'],
 ...each('bar',[380,400],us(650,'捷安特美國官網')),...each('stem',[80,90,100,110],[0,'one','和把手一體，價格算在把手']),
 'saddle:amp':[10800,'tw','CADEX 台灣官網'],'saddle:slr':us(190,'捷安特美國官網'),'saddle:sl':us(90,'捷安特美國官網'),'saddle:asl':us(70,'捷安特美國官網'),'saddle:app':us(50,'捷安特美國官網')};
// No Taiwan price was found for the SLR 0 50, but Giant Japan lists it and the SLR 0 40 at the same price, so the difference counts as 0.
const SAME=new Set(['rim:40|rim:50PRO','rim:50PRO|rim:40']);
const KIND={tw:'官方建議售價',shop:'店家售價，不是官方',one:''},P=k=>price[k]??WEB[k]?.[0];
const srcOf=k=>price[k]!=null?'你填的價格':WEB[k]?(WEB[k][1]==='us'?WEB[k][2]+' 換算，約':[KIND[WEB[k][1]],WEB[k][2]].filter(Boolean).join('，')):k==='rim:50PRO'?'台灣售價沒查到。日本官網和 SLR 0 40 同價，價差先算 0':'';
const SRC=[['CADEX Ultra 50','https://www.cadex-cycling.com/tw/cadex-ultra-50-disc-tubeless'],['CADEX AMP','https://www.cadex-cycling.com/tw/showcase/amp-saddle'],['Fleet SLR','https://www.giant-bicycles.com/us/fleet-slr'],['Fleet SL','https://www.giant-bicycles.com/us/fleet-sl-saddle'],['Approach SL','https://www.giant-bicycles.com/us/approach-sl-saddle'],['Approach','https://www.giant-bicycles.com/us/approach-saddle'],['Contact SLR 0 Aero 一體把','https://www.giant-bicycles.com/us/contact-slr-0-aero-integrated-handlebar-2026'],['Force E1 功率計大盤','https://www.sram.com/en/sram/models/fc-frc-p-e1'],['Force E1 飛輪','https://www.sram.com/en/sram/models/cs-xg-1270-e1'],['SLR 0 40 店家售價','https://biggo.com.tw/s/GIANT+SLR+0/'],['SLR 0 50 日本售價','https://www.giant-bicycles.com/jp/slr-50-0-wheelsystem-2026'],['SLR 0 40 日本售價','https://www.giant-bicycles.com/jp/slr-0-40-disc']];
let price={};try{const o=JSON.parse(localStorage.getItem('bike-prices-1')||'{}');for(const k in o)if(Number.isInteger(o[k])&&o[k]>=0&&o[k]<1e8)price[k]=o[k]}catch{}
const digits=t=>{const s=t.normalize('NFKC').replace(/[^\d]/g,'').slice(0,8);return s?+s:null};
function quote(){const rows=[[`整車 ${G_().name}，量產色售價`,bikeP()]],todo=[],cheap=[];let web=0;
 if(cfg.type){let any=0;for(const[k,,t]of slots()){const p=PAINTS[cfg[k]],e=extra(p);if(e){rows.push([`${t}：${p.name}`,e]);any=1}}if(cfg.type===3){rows.push(['漸層塗裝，先算 1 色',GRADIENT]);any=1}if(!any)rows.push(['塗裝：經典色',0])}else if(prod()!=='day')rows.push(['塗裝：'+prodName(),null]);else rows.push(['塗裝：量產色',0]);
 let same=0;for(const[k,n,opt]of PARTS){const c=cfg[k];if(c===STOCK()[k]){same++;continue}const ka=PK(k,c),kb=PK(k,STOCK()[k]),flat=SAME.has(ka+'|'+kb)&&price[ka]==null&&price[kb]==null,a=flat?0:P(ka),b=flat?0:P(kb),name=`${n}：${opt.find(o=>o[0]===c)[1]}`;
  if(a==null||b==null){todo.push(name);rows.push([name,null])}else{if(price[ka]==null||price[kb]==null)web++;if(a<b)cheap.push(name);rows.push([name,Math.max(0,a-b)])}}
 if(same)rows.push([same===PARTS.length?'零件：全部原配':`零件：其他 ${same} 項原配`,0]);
 return{rows,todo,cheap,web,sum:rows.reduce((s,r)=>s+(r[1]||0),0)}}
const none=t=>t.startsWith('塗裝')?'官網沒有單獨標價':'還沒填價格',money=(n,i,t)=>n==null?`<em>${none(t)}</em>`:i&&n?'+'+nt(n):nt(n);
const short=q=>q.todo.length?`${q.todo.length} 項零件還沒算`:prod()!=='day'?'不含塗裝價差':q.web?'零件用網路售價估算':'塗裝和零件都算了';
const quoteHTML=()=>{const q=quote();return`<dl class="sum">${q.rows.map((r,i)=>`<dt>${r[0]}</dt><dd>${money(r[1],i,r[0])}</dd>`).join('')}<dt>小計</dt><dd>${nt(q.sum)}</dd></dl>`+
 (q.todo.length?`<p>小計還沒包含${q.todo.join('、')}。在下面填原配和這個選項的建議售價，就會算出價差。</p>`:'')+(q.web?`<p>零件價差是用 2026 年 12 月 28 日網路上查到的單買價相減，<b>不是捷安特的客製換件加價</b>。來源在下面，知道實際價格可以直接改。</p>`:'')+(q.cheap.length?`<p>${q.cheap.join('、')}比原配便宜，官網沒寫會不會退價差，所以先不扣。</p>`:'')+
 (prod()!=='day'?`<p>${prodName()}是 SL 0 RED 整車的塗裝，那台官網售價 ${nt(RED)}，配備也不同。官網沒有寫這個塗裝單獨要加多少，所以小計還是用 SL 1 Force 的整車價，沒有算塗裝和 SRAM RED 的價差。</p>`:'')+(cfg.type===3?`<p>官網寫漸層每色加 ${nt(GRADIENT)}，沒寫 TYPE 3 算幾色。這裡先算 1 色，算 2 色就再加 ${nt(GRADIENT)}。</p>`:'')+(cfg.type?`<p>官網沒寫換成 TYPE 版型本身要不要加價。特殊小標另加 ${nt(3000)}，這裡沒有這個選項，所以沒算。</p>`:'')};
const priceHTML=()=>`<details id="prices"${pricesOpen?' open':''}><summary>零件單買價和來源</summary><p>官網寫零件只補建議售價的價差，但沒有列出零件金額。這裡先放 2026 年 12 月 28 日在網路上查到的單買價，門市的換件加價可能不同。你改的價格會蓋過去，只留在這個瀏覽器裡。</p>
 <div class="pr"><b>整車</b><label><span>量產色售價</span><input data-price="${bikeKey()}" inputmode="numeric" autocomplete="off" value="${(bikeP()).toLocaleString('en-US')}"></label></div>`+
 [...PARTS].sort((a,b)=>(cfg[b[0]]!==STOCK()[b[0]])-(cfg[a[0]]!==STOCK()[a[0]])).map(([k,n,opt])=>`<div class="pr"><b>${n}</b>${opt.map(([o,t])=>`<label><span>${t}${o===STOCK()[k]?'，原配':''}<small>${srcOf(PK(k,o))}</small></span><input data-price="${PK(k,o)}" inputmode="numeric" autocomplete="off" placeholder="沒查到" value="${P(PK(k,o))?.toLocaleString('en-US')??''}"></label>`).join('')}</div>`).join('')+`<div class="pr"><b>來源，2026 年 12 月 28 日查</b><p>美元以當天台北外匯收盤 1 美元兌新台幣 33.031 元換算，取到百元，沒有加台灣的稅和運費。</p><p class="src">${SRC.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</p></div><button type="button" id="noprice">改回查到的價格</button></details>`;
let pricesOpen=false;
function totals(){const q=quote();$('total').innerHTML=`<span>小計<small>${short(q)}</small></span><b>${nt(q.sum)}</b>`;const e=$('quote');if(e)e.innerHTML=quoteHTML()}
$('config').addEventListener('input',e=>{const k=e.target.dataset?.price;if(!k)return;const n=digits(e.target.value);if(n==null)delete price[k];else price[k]=n;try{localStorage.setItem('bike-prices-1',JSON.stringify(price))}catch{}const m=e.target.parentNode.querySelector('small');if(m)m.textContent=srcOf(k);totals()});
$('config').addEventListener('focusout',e=>{const k=e.target.dataset?.price;if(k)e.target.value=(k===bikeKey()?bikeP():P(k))?.toLocaleString('en-US')??''});
const textOf=()=>{const q=quote();return['3D 雛形配置清單',...lines().map(r=>r.join('：')),'','價格小計（新台幣）',...q.rows.map((r,i)=>`${r[0]}  ${r[1]==null?none(r[0]):(i&&r[1]?'+':'')+nt(r[1])}`),`小計  ${nt(q.sum)}${q.todo.length||prod()!=='day'?`（${short(q)}）`:''}`,...(q.web?['零件價差用 2026 年 12 月 28 日網路上的單買價估算，不是捷安特的客製換件加價']:[]),'這是試算，不是報價。價格與相容性由客製化門市確認'].join('\n')};
function ui(){frames();$('steps').innerHTML=STEPS.map((s,i)=>`<button type="button" data-step="${i}" aria-current="${i===cfg.step?'step':'false'}"><b>${i+1}</b>${s}</button>`).join('');$('body').innerHTML=HTML[cfg.step]();$('files').hidden=cfg.step!==2;$('back').hidden=cfg.step===0;$('next').hidden=cfg.step===4;if(cfg.step<4)$('next').textContent='下一步：'+STEPS[cfg.step+1];$('total').disabled=cfg.step===4;const pd=$('prices');if(pd)pd.ontoggle=()=>pricesOpen=pd.open;totals()}
const keep=()=>{try{localStorage.setItem('bike-build-2',JSON.stringify(cfg))}catch{}};
const LOOK={grade:10,crank:3,cas:7,rim:1,bar:4,stem:2,tape:2,saddle:6};let look='';   // the view moves to a part when it is first picked, then stays where the person leaves it
const restock=v=>{const a=STOCK(),b=GRADES[v].stock;for(const n in a)if(cfg[n]===a[n])cfg[n]=b[n]};   // parts still at stock follow the grade
// ---- the maker's three frame colours, always on screen under the bike. They belong to Advanced SL in factory paint, so a pick switches those too and says so.
$('frameset').innerHTML=Object.entries(PRODS).map(([k,q])=>`<button type="button" data-frame="${k}"><i style="background:${q[3]}"></i><span>${q[0]}<small>${q[1]}</small></span></button>`).join('');
let ownCage=cfg.cage===1&&prod()==='day';   // the SL 0 RED photos show two bottle cages, the SL 1 photo none: a frame colour brings its own unless the person chose
$('frameset').onclick=e=>{const k=e.target.closest('button')?.dataset.frame;if(!k)return;const was=[];if(cfg.grade!=='SL'){restock('SL');cfg.grade='SL';was.push('等級換成 Advanced SL')}if(cfg.type){cfg.type=0;was.push('版型換成量產色')}cfg.prod=k;if(!ownCage&&cfg.cage!==+(k!=='day')){cfg.cage=+(k!=='day');was.push(cfg.cage?'照官網照片裝上水壺架':'水壺架拿掉')}
 const near=cam.position.distanceTo(ctl.target)<pose(0).P.distanceTo(pose(0).T)*.6;if(near||view===9)go(0);   // a close-up of a part would hide the new colour
 keep();applyPaint();applyParts();refresh();note(`車架換成${PRODS[k][0]}了${was.length?'，'+was.join('，')+'。':'。'}`)};
function frames(){const own=cfg.type>0,sl=cfg.grade==='SL';for(const b of $('frameset').children)b.setAttribute('aria-pressed',!own&&sl&&b.dataset.frame===cfg.prod);$('frameNow').textContent=own?`現在是 ${TYPES[cfg.type][0]} 自選配色`:sl?'點一下就換':`現在是 Advanced Pro 的${prodName()}`}
function set(k,v){if(!(k in cfg))return;if(k in LOOK){if(look!==k)go(LOOK[k]);look=k}else if(view===6||view===7||view===10)go(0);if(k==='grade'&&GRADES[v]&&v!==cfg.grade)restock(v);cfg[k]=typeof BASE[k]==='number'?+v:v;settle();keep();applyPaint();applyParts();refresh()}
// Redraws the step but keeps the focus and scroll position where the person was.
function refresh(){const a=document.activeElement?.dataset,y=$('config').scrollTop;ui();$('config').scrollTop=y;if(a?.set)$('body').querySelector(`[data-set="${a.set}"][data-v="${a.v}"]`)?.focus({preventScroll:true});else if(a?.target)$('body').querySelector(`[data-target="${a.target}"]`)?.focus({preventScroll:true})}
function step(i){if(i!==cfg.step&&(cfg.step===3||cfg.step===1)){look='';go(0)}cfg.step=i;keep();ui();$('files').ontoggle();$('config').scrollTop=0;if(innerWidth<=820&&scrollY>0)scrollTo({top:0});$('steps').children[i].focus({preventScroll:true})}
$('config').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.step)step(+d.step);else if(d.target){target=d.target;refresh()}else if(d.set){if(d.set==='cage')ownCage=true;set(d.set,d.v)}
 else if(b.id==='total')step(4);else if(b.id==='noprice'){price={};try{localStorage.removeItem('bike-prices-1')}catch{}refresh();note('已改回查到的價格。')}
 else if(b.id==='next')step(cfg.step+1);else if(b.id==='back')step(cfg.step-1);
 else if(b.id==='reset'){const s=cfg.step;{const g=cfg.grade;Object.assign(cfg,BASE,GRADES[g].stock,{step:s,grade:g});ownCage=false}keep();applyPaint();applyParts();ui();note('已重設成預設的配色和零件。')}
 else if(b.id==='copy'){const t=textOf();try{await navigator.clipboard.writeText(t);note('已複製配置清單。')}catch{const x=$('text');x.value=t;x.hidden=false;x.focus();x.select();note('請長按或按 Ctrl+C 複製下方文字。')}}});
ui();

// ---- surfaces: 1 = soft marbling of carbon layers, 2 = the small raised pattern of bar tape
function surface(m,kind){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vAt;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
 .replace('#include <color_fragment>','#include <color_fragment>\n'+(kind===1?'diffuseColor.rgb*=.86+.28*n3(vAt*vec3(.035,.05,.05))*(.7+.6*n3(vAt*vec3(.5,.11,.2)));':'{float fw=fwidth(vAt.x)+fwidth(vAt.y);float k=abs(fract(vAt.x*.12)-.5)*2.;float l=abs(fract((vAt.y+vAt.z*.6+k*3.)*.36)-.5)*2.;diffuseColor.rgb*=mix(1.,.80+.34*smoothstep(.3,.7,l),clamp(1.4-fw*1.3,0.,1.));}'))};m.customProgramCacheKey=()=>'surf'+kind;return m}

// ---- model
// bike.json holds the binary glTF as base64, so the model also loads where .glb files are not served.
const url='./bike.json?v=0dbe80c4';
try{let bin;for(;;)try{let n=0;coming('正在下載車子',0);bin=atob((await pull(url,k=>coming('正在下載車子',.7*(n+=k)/SIZE.bike))).glb);break}catch(e){console.error(e);await sorry('車子沒有下載成功，看一下網路')}
 coming('正在組合車子',.72);await new Promise(r=>setTimeout(r));const buf=Uint8Array.from(bin,c=>c.charCodeAt(0)).buffer;bin=null;
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf,'');
 gltf.scene.traverse(o=>{if(!o.isMesh)return;const m=o.material;
  if(m.name.startsWith('logo_')){o.material=new THREE.MeshStandardMaterial({roughness:.42,transparent:true,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-120});if(/logo_(giant|symbol)/.test(m.name))foilOn(o.material);o.name=m.name;o.visible=false;(areas[m.name.split('_')[1]]??=[]).push(o);return}
  parts[m.name]=o;
  o.castShadow=true;o.receiveShadow=!m.name.startsWith('chain')&&m.name!=='tyre';
  if(m.name.startsWith('frame')){o.material=patch(new THREE.MeshPhysicalMaterial({roughness:.45,metalness:0,clearcoat:1,clearcoatRoughness:.08}),m.name==='frame_fork',U);coats.push(o.material)}
  else if(/^(rim_|crank_)/.test(m.name))o.material=surface(new THREE.MeshPhysicalMaterial({color:m.color,metalness:m.metalness,roughness:m.roughness,clearcoat:.55,clearcoatRoughness:.22}),1);
  else if(/tape/.test(m.name))surface(m,2);else if(m.name==='ck_carbon')surface(m,1);
  if(m.name.startsWith('ck_'))cockpit.push(o)});
 gltf.scene.updateMatrixWorld(true);
 for(const o of cockpit){const src=o.geometry.attributes.position,b=new Float32Array(src.count*3),w=new THREE.Vector3();for(let i=0;i<src.count;i++){w.fromBufferAttribute(src,i).applyMatrix4(o.matrixWorld);b.set([w.x,w.y,w.z],i*3)}
  const g=o.geometry=o.geometry.clone();g.setAttribute('position',new THREE.BufferAttribute(b.slice(),3));o.userData.base=b;o.removeFromParent();o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);o.frustumCulled=false;scene.add(o)}
 applyPaint();applyParts();
 coming('正在準備畫面',.85);await warm(gltf.scene);scene.add(gltf.scene);$('load').hidden=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const FILES=await files;for(const[k]of LOGOS){let s=FILES[k];try{s=localStorage.getItem(KEY(k))||s}catch{}if(s)await setLogo(k,s,true)}
 document.body.dataset.ready=1;let p0='studio';try{p0=localStorage.getItem('bike-place-1')||p0}catch{}if(p0!=='studio')await setPlace(p0,true)
}catch(e){console.error(e);$('load').hidden=false;sorry('這裡出了問題，沒有準備好').then(()=>location.reload())}

// ---- light or high-detail bike. The light one is always there; the other is downloaded the first time it is asked for.
const SMALL=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<=500||renderer.capabilities.maxTextureSize<8192,MB=SMALL?HDMB[1]:HDMB[0];let hd=null,lite=null,fine=false,busy=false;
const label=()=>{const b=$('hd');b.setAttribute('aria-pressed',fine);b.innerHTML=fine?'高精細':`高精細<small>${hd?'已下載':MB+' MB'}</small>`};label();
function swap(on){lite??={parts:{...parts},cockpit:[...cockpit],coats:[...coats]};const a=on?hd:lite,b=on?lite:hd;for(const o of Object.values(b.parts))o.visible=false;for(const[k,o]of Object.entries(a.parts)){o.visible=true;parts[k]=o}
 cockpit.splice(0,9e9,...a.cockpit);coats.splice(0,9e9,...a.coats);if(on&&!hd.group.parent)scene.add(hd.group);fine=on;label();applyPaint();applyParts()}
async function getHD(){const{loadHD,FILES:F}=await import('./hd.js?v=12311350');let got=0;const files=F(SMALL),url=n=>`./${n}.json?v=769092e9`,all=files.reduce((t,n)=>t+SIZE[n],0),get=n=>pull(url(n),k=>{got+=k;note(`正在下載高精細版，約 ${MB} MB`,true,.8*got/all)});
 return loadHD({renderer,lite:parts,U,small:SMALL,get,step:(t,p=.8)=>note(t,true,p),parse:b=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b,'')})}
async function setFine(on){if(busy||on===fine)return;if(on&&!hd){if(!document.body.dataset.ready)return note('車子還在載入，等一下再點。');busy=true;$('hd').disabled=true;try{hd=await getHD();note('正在準備畫面',true,.96);await warm(hd.group);swap(true);note('換成高精細版了，放大看漆面、輪胎和把帶最明顯。')}catch(e){console.error(e);note('高精細版沒有載入成功，請再點一次。')}busy=false;$('hd').disabled=false;label();return}
 swap(on);note(on?'換成高精細版了。':'換回輕量版了。')}
$('hd').onclick=()=>setFine(!fine);

let first=true;
function size(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;
 cam.setViewOffset(w,h,0,w<=640?LIFT:h*.02,w,h);cam.updateProjectionMatrix();if(first||view>=0){go(Math.max(view,0),true);first=false}draw()}
new ResizeObserver(size).observe(stage);
const sph=new THREE.Spherical();
let last=0;
renderer.setAnimationLoop(now=>{
 if(fly){const t=Math.min(1,(now-fly.t)/700),e=t*t*(3-2*t);sph.set(fly.s0.radius+(fly.s1.radius-fly.s0.radius)*e,fly.s0.phi+(fly.s1.phi-fly.s0.phi)*e,fly.s0.theta+fly.dt*e);ctl.target.lerpVectors(fly.a,fly.b,e);cam.position.setFromSpherical(sph).add(ctl.target);if(t>=1)fly=null;need=true}
 const dt=Math.min(.1,(now-last)/1000);ctl.update(dt);last=now;if(world)live(now,dt);if(!need)return;need=false;if(live.on)live.n++;if(world){world.tick(cam)&&cam.lookAt(ctl.target);cam.updateMatrixWorld();world.mirror?.(renderer,scene,cam)}renderer.render(scene,cam);place();});
window.__bike={live,get still(){return frozen},set still(v){frozen=v},get world(){return world},touch(){lastUse=performance.now()},parts,cam,ctl,go,draw,THREE,scene,cfg,set,setPlace,setFine,get fine(){return fine},get hd(){return hd},renderer,get place(){return place_}};
}
