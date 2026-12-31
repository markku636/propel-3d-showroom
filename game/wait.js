// What the player sees while something is being prepared, and the preparing itself where the graphics chip needs time.
import * as THREE from 'three';
// how big the files are once unpacked, in bytes, so that a download can be shown as a share. tests/loading.test.mjs keeps the list true
export const SIZE={'light-all':84154,'light-propel':56908,'light-sl':196347,'light-pro':198613,'light-tcr':259605,'fine-all':198042,'fine-propel':179764,'fine-sl':623304,'fine-pro':630362,'fine-tcr':828376,rivals:27011,rider:553692,surface:609835,seal:144133,helmets:144628,people:100391,'scene-mountain':605122,'scene-coast':799523,'scene-city':486790};
export const files=(kind,grade)=>[kind+'-all',...(grade==='tcr'?[]:[kind+'-propel']),kind+'-'+grade];
export const bytes=(kind,grade)=>files(kind,grade).reduce((s,f)=>s+SIZE[f],0);
// turns a small scene into the light of a place. One for the whole game: throwing it away and making it again would throw its shaders away too, and the graphics driver stops everything for that while it is busy with others
let light_=null;export const lit=(renderer,scene,...a)=>(light_??=new THREE.PMREMGenerator(renderer)).fromScene(scene,...a);
export const pause=(ms=0)=>new Promise(r=>setTimeout(r,ms));
// hands the page back for a moment every so often. Where drawing one picture takes long, it works for longer in one go, so that waiting for the pictures does not take most of the time, but never so long that a finger on the screen would notice
export const turns=()=>{let t=performance.now(),long=12;return async()=>{if(performance.now()-t<long)return false;const a=performance.now();await pause();t=performance.now();long=Math.min(150,Math.max(12,(t-a)*1.5));return true}};
const QUIET=9000;   // after this long without any progress the line says that it is slow
// The list of things under way and what to say about them. No page here, so the tests can use it. The newest one that has lasted longer than its `late` is shown, as long as its seen() says that it matters where the player is now
export class Jobs{
 constructor(show=()=>{},now=()=>performance.now()){this.list=[];this.show=show;this.now=now}
 begin(text,{late=250,net=true,seen=()=>true}={}){const j={text,part:0,late,net,seen,t0:this.now(),moved:this.now(),again:null};this.list.push(j);this.show();
  return{get over(){return j.over},say:(t,p,net=j.net)=>{if(j.over)return;if(t&&t!==j.text){j.text=t;j.moved=this.now()}if(p>j.part+.004){j.part=Math.min(1,p);j.moved=this.now()}j.net=net;j.again=null;this.show()},
   end:()=>{if(j.over)return;j.over=true;this.list=this.list.filter(o=>o!==j);this.show()},
   // resolves when the player asks for another try
   fail:t=>new Promise(r=>{j.text=t;j.late=0;j.again=()=>{j.again=null;j.part=0;j.moved=this.now();r()};this.show()})}}
 get now_(){const t=this.now(),l=this.list.filter(j=>j.seen());return l.findLast(j=>j.again)||l.findLast(j=>t-j.t0>=j.late)||null}
 get text(){const j=this.now_;if(!j)return'';return j.again?j.text:this.now()-j.moved>QUIET?j.net?'網路比較慢，還在下載':'這個裝置要多一點時間，還在準備':`${j.text}${j.part>.005?` ${Math.round(Math.min(.99,j.part)*100)}%`:''}`}}
// The small panel. area() gives the middle of the free part of the screen: [x, y]
export class Wait extends Jobs{
 constructor(el,area){super();Object.assign(this,{el,area});this.show=()=>this.paint();el.querySelector('button').onclick=()=>this.now_?.again?.();setInterval(()=>this.list.length&&this.paint(),240)}
 paint(){const el=this.el,j=this.now_,t=this.text;if(el.hidden!==!j)el.hidden=!j;if(!j)return;
  // an open dialog lies above everything else, so the panel goes into it
  const home=document.querySelector('dialog[open]')||document.body;if(el.parentElement!==home)home.append(el);
  const[x,y]=this.area();el.style.left=x+'px';el.style.top=y+'px';
  const s=el.querySelector('span');if(s.textContent!==t)s.textContent=t;el.querySelector('i').style.transform=`scaleX(${j.part})`;el.querySelector('button').hidden=!j.again;el.classList.toggle('stuck',!!j.again)}}

// the material for shadows as three.js makes it: it draws the far side of things that are drawn from the front
const TURN={[THREE.FrontSide]:THREE.BackSide,[THREE.BackSide]:THREE.FrontSide,[THREE.DoubleSide]:THREE.DoubleSide},PLAIN=[0,1,2].map(side=>new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side}));
// the first shadow of a scene is drawn before its lights are counted, which would ask for a second set of shaders. This counts them
export const count=(renderer,cam,scene)=>renderer.compile(new THREE.Group(),cam,scene);
// Shaders are translated by the graphics driver before anything can be drawn with them. Asked for one by one while drawing, that stops the page for seconds; asked for all at once beforehand, the driver does it beside the page.
// list = the things that will be drawn; look = {env, fog, lights} of the place they will stand in; to = where they are drawn: the canvas (null) or a picture in memory. onto(p) hears how far it is; go() says whether it is still wanted
export async function warm(renderer,cam,list,look,to,{onto=()=>{},go=()=>true}={}){
 const at=new THREE.Scene(),dark=new THREE.Scene();at.environment=look.env;at.fog=look.fog;for(const w of[at,dark])for(const l of look.lights){const c=l.clone(false);c.visible=true;w.add(c)}
 const seen=new Set(),work=[],add=(o,m,scene,rt)=>{const k=[m.id,m.side,o.isInstancedMesh?1:0,o.instanceColor?1:0,o.geometry.attributes.color?.itemSize||0,scene===at?0:1,to.indexOf(rt)].join();if(seen.has(k))return;seen.add(k);work.push([o,m,scene,rt])};
 const near=[];for(const r of list)r.traverse(o=>{if((o.isMesh||o.isPoints||o.isSprite)&&o.material)near.push(o)});
 for(const o of near)for(const m of[o.material].flat())for(const rt of to)add(o,m,at,rt);
 const mem=to.find(Boolean);if(mem&&renderer.shadowMap.enabled)for(const o of near)if(o.castShadow){const side=o.material.shadowSide??TURN[o.material.side],m=o.customDepthMaterial||PLAIN[side];m.side=side;add(o,m,dark,mem)}
 const was=renderer.getRenderTarget(),turn=turns();let n=0;
 // pictures go to the graphics card one at a time, not all with the first frame
 const sent=new Set();for(const o of near)for(const m of[o.material].flat())for(const v of[...Object.values(m),...Object.values(m.uniforms||{}).map(u=>u?.value)])if(v?.isTexture&&!v.isRenderTargetTexture&&v.version>0&&v.image&&!sent.has(v)){sent.add(v);renderer.initTexture(v);if(await turn()&&!go())return}
 // the drawing code only looks at the object's kind, its geometry and its material, so a stand-in with the right material is enough
 for(const[o,m,scene,rt]of work){if(!go())return;const s=Object.create(o,{material:{value:m},children:{value:[]},traverse:{value(f){f(this)}},traverseVisible:{value(){}}});const now=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.compile(s,cam,scene);renderer.setRenderTarget(now);n++;if(await turn())onto(.35*n/work.length)}
 await ready(renderer,p=>onto(.35+.65*p),go);renderer.setRenderTarget(was)}
// waits until the driver has finished every shader that was asked for, and lets each one be looked at once, a few at a time. A browser that cannot do it beside the page stops for one shader at a time instead of for all of them
const known=new WeakSet;
export async function ready(renderer,onto=()=>{},go=()=>true,most=25000){let left=renderer.info.programs.filter(p=>!known.has(p));const n=left.length,t0=performance.now(),turn=turns();let done=0;
 while(left.length&&go()&&performance.now()-t0<most){const rest=[];for(const p of left){if(p.program&&!p.isReady()){rest.push(p);continue}known.add(p);done++;if(p.program)p.getUniforms();if(await turn()){onto(done/n);if(!go())return}}left=rest;if(left.length)await pause(30)}onto(1)}
