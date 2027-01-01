// The sides of the rims of CADEX and Giant wheels: satin black carbon, and on it in gloss what the makers put there. What the makers put on their rims, on both sides of both wheels, measured on the photographs in the shop pages of Giant (docs/game.md says which). Only marks of which there is an official file: the word CADEX and the word GIANT from logos.json. They are placed, bent along the rim and made as long as on the real wheel, never drawn anew.
import * as THREE from 'three';
const AY=69.5,OUT=315,STEPS=168,ACROSS=5,SEAM=20,TAU=Math.PI*2;
// word: how long CADEX is against its height. tag: the small strip opposite the valve. label: the black field at the valve of the Giant wheel. Angles run clockwise from the top, as somebody beside the bike sees them
export const LOOKS={max:{word:10.4,tag:'strip'},ultra:{word:9.9,tag:'lines'},cadex65:{word:10.3,guess:true},slr1:{label:9},slr0:{}};
export const INK={black:'#070708',silver:'#9a9995',white:'#dedcd6',dark:'#232324'};
// the parts of one look as plain numbers: where (degrees, mm from the middle), how large (mm) and which way the top of the mark points ('out', 'in', or 'left' for a mark that reads from the hub outwards)
export function plan(look,now){const L=LOOKS[look];if(!L)return[];const lo=now+7,hi=312,r=(lo+hi)/2,l=[];
 if(L.word)for(const at of[90,270])l.push({svg:'cadex',at,r,w:(hi-lo)*L.word,h:hi-lo,top:'out',ink:'black'});
 if(L.tag==='strip'){const h=hi+1-now-1;l.push({box:true,at:0,r:now+1+h/2,w:11,h,ink:'silver'},{svg:'cadex',at:0,r:now+4+15,w:30,h:30/7.27,top:'left',ink:'dark'})}
 if(L.tag==='lines')l.push({box:true,at:-1.7,r:now+1+(hi-now)/4,w:.9,h:(hi-now)/2,ink:'white'},{box:true,at:1.5,r:(now+hi)/2,w:.9,h:hi-now-1,ink:'white'},{svg:'cadex',at:.85,r:now+4+15,w:30,h:30/7.27,top:'left',ink:'white'});
 if(L.label){const m=(now+OUT)/2,w=L.label/360*TAU*m;l.push({box:true,at:180,r:m,w,h:OUT-now,ink:'black'},{svg:'giant',at:180,r:now+(OUT-now)*.45,w:w*.70,h:w*.70/7.82,top:'in',ink:'silver'},{box:true,at:180,r:now+(OUT-now)*.56,w:w*.78,h:.7,ink:'silver'})}return l}
// how far out from the middle of the wheel the rim reaches at each radius, read from the shape of the wheel itself
export function profile(p,cx,from){const z=new Map();for(let i=0;i<p.length;i+=3){const r=Math.hypot(p[i]-cx,p[i+1]-AY);if(r<from-4||r>322)continue;const k=Math.round(r/3);z.set(k,Math.max(z.get(k)||0,Math.abs(p[i+2])))}const ks=[...z.keys()].sort((a,b)=>a-b);
 return r=>{const q=r/3;if(!ks.length)return 15;if(q<=ks[0])return z.get(ks[0]);for(let i=1;i<ks.length;i++)if(q<=ks[i]){const a=ks[i-1],b=ks[i];return z.get(a)+(z.get(b)-z.get(a))*(q-a)/(b-a)}return z.get(ks.at(-1))}}
// both sides of one wheel as thin rings. u goes once round, clockwise as seen from that side, v from the spokes to the tyre
export function shape(p,cx,now){const lo=now+.5,z=profile(p,cx,now),pos=[],uv=[],nrm=[],ix=[];
 for(const side of[1,-1]){const base=pos.length/3;for(let i=0;i<=STEPS;i++)for(let j=0;j<=ACROSS;j++){const u=i/STEPS,v=j/ACROSS,r=lo+(OUT-lo)*v,t=Math.PI/2-side*(u*TAU-SEAM/360*TAU),d=(z(r+1.5)-z(r-1.5))/3,l=Math.hypot(1,d);pos.push(cx+Math.cos(t)*r,AY+Math.sin(t)*r,side*(z(r)+.6));uv.push(u,v);nrm.push(-Math.cos(t)*d/l,-Math.sin(t)*d/l,side/l);
   if(i<STEPS&&j<ACROSS){const b=base+i*(ACROSS+1)+j,c=b+ACROSS+1;ix.push(b,c,b+1,c,c+1,b+1)}}}
 return{pos,uv,nrm,ix}}
export class RimMark{
 constructor(scene,svg,blend,wide=4096){this.scene=scene;this.svg=svg;this.wide=wide;this.spin={value:0};this.size={value:wide};this.list=[];this.drawn=new Map();this.shown=true;
  const m=this.mat=new THREE.MeshStandardMaterial({...blend,color:0x393938,roughness:.5,metalness:0,envMapIntensity:1,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});m.visible=false;
  m.onBeforeCompile=s=>{s.uniforms.uSpin=this.spin;s.uniforms.uSize=this.size;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSpin,uSize;float inkA=0.;').replace('#include <map_fragment>',`
 vec4 ink=vec4(0.);float w=uSpin/6.28319;
 if(w<.0015)ink=texture2D(map,vMapUv);
 else{float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5,b=clamp(log2(w*uSize/20.),0.,3.5);for(int k=0;k<20;k++)ink+=texture2D(map,vec2(vMapUv.x+((float(k)+j-9.5)/20.)*w,vMapUv.y),b)/20.;}
 inkA=ink.a;diffuseColor.rgb=ink.rgb+diffuseColor.rgb*(1.-ink.a);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.52,.13,inkA);')};m.customProgramCacheKey=()=>'rim2'}
 // the marks of one look, unrolled into a strip. Kept, so that going back to a wheel costs nothing
 async strip(look,now){const key=look+now;if(this.drawn.has(key))return this.drawn.get(key);const job=(async()=>{const l=plan(look,now),W=this.wide,H=W/32,lo=now+.5,sy=H/(OUT-lo),c=document.createElement('canvas'),x=c.getContext('2d');c.width=W;c.height=H;
  for(const o of l){const sx=W/(TAU*o.r),X=((o.at+SEAM+360)%360)/360*W,Y=H-(o.r-lo)*sy;x.save();x.translate(X,Y);x.scale(sx,sy);if(o.top==='in')x.rotate(Math.PI);if(o.top==='left')x.rotate(-Math.PI/2);
   if(o.box){x.fillStyle=INK[o.ink];x.fillRect(-o.w/2,-o.h/2,o.w,o.h)}else x.drawImage(await this.word(o.svg,INK[o.ink]),-o.w/2,-o.h/2,o.w,o.h);x.restore()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;t.premultiplyAlpha=true;return t})();this.drawn.set(key,job);return job}
 // an official file in one colour
 async word(name,ink){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(this.svg[name]);await im.decode();const v=this.svg[name].match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number),c=document.createElement('canvas');c.width=2048;c.height=Math.round(2048*v[3]/v[2]);const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);x.globalCompositeOperation='source-in';x.fillStyle=ink;x.fillRect(0,0,c.width,c.height);return c}
 async look(name,now){const key=name+now;if(this.key===key)return;this.key=key;const t=await this.strip(name,now);if(this.key!==key)return;this.mat.map=t;if(!this.mat.visible){this.mat.visible=true;this.mat.needsUpdate=true}}
 // wheel: the mesh that it lies on. now: the radius at which its rim begins
 lay(i,on,wheel,cx,now){const o=this.list[i]??=(()=>{const o=new THREE.Mesh(new THREE.BufferGeometry(),this.mat);o.matrixAutoUpdate=false;o.frustumCulled=false;o.renderOrder=2;o.userData.on=on;this.scene.add(o);return o})(),g=wheel.geometry,key=g.uuid+now;if(o.userData.key===key)return;o.userData.key=key;const s=shape(g.attributes.position.array,cx,now),n=new THREE.BufferGeometry();n.setAttribute('position',new THREE.Float32BufferAttribute(s.pos,3));n.setAttribute('uv',new THREE.Float32BufferAttribute(s.uv,2));n.setAttribute('normal',new THREE.Float32BufferAttribute(s.nrm,3));n.setIndex(s.ix);o.geometry.dispose();o.geometry=n}
 show(on){for(const o of this.list)o.visible=on}
 place(P){for(const o of this.list){o.matrix.copy(P[o.userData.on]);o.matrixWorldNeedsUpdate=true}}
}
