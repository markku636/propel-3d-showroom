// The CADEX word mark on the rims, twice on each side of both wheels, where the real wheels have it: across the two ends of the spoke circle that lie level, feet to the hub. The shape is the official file from logos.json, only bent along the rim.
import * as THREE from 'three';
const AY=69.5,RING=314,STEPS=72,ACROSS=4;
// how far out from the middle of the wheel the rim reaches at each radius, read from the shape of the wheel itself
export function profile(p,cx,from){const z=new Map();for(let i=0;i<p.length;i+=3){const r=Math.hypot(p[i]-cx,p[i+1]-AY);if(r<from-4||r>322)continue;const k=Math.round(r/3);z.set(k,Math.max(z.get(k)||0,Math.abs(p[i+2])))}const ks=[...z.keys()].sort((a,b)=>a-b);
 return r=>{const q=r/3;if(!ks.length)return 15;if(q<=ks[0])return z.get(ks[0]);for(let i=1;i<ks.length;i++)if(q<=ks[i]){const a=ks[i-1],b=ks[i];return z.get(a)+(z.get(b)-z.get(a))*(q-a)/(b-a)}return z.get(ks.at(-1))}}
// both sides of one wheel as half rings, so that the word can smear along the rim when the wheel turns fast. u runs along the word and is 0 to 1 over the word itself, v from its feet to its top
export function shape(p,cx,now,aspect){const lo=now+6,hi=RING,z=profile(p,cx,now),mid=(lo+hi)/2,half=(hi-lo)*aspect/mid/2,pos=[],uv=[],nrm=[],ix=[];
 for(const side of[1,-1])for(const at of[0,Math.PI]){const base=pos.length/3;for(let i=0;i<=STEPS;i++)for(let j=0;j<=ACROSS;j++){const a=(i/STEPS-.5)*Math.PI,v=j/ACROSS,r=lo+(hi-lo)*v,t=at-side*a,d=(z(r+1.5)-z(r-1.5))/3,l=Math.hypot(1,d);pos.push(cx+Math.cos(t)*r,AY+Math.sin(t)*r,side*(z(r)+.7));uv.push(.5+a/half/2,v);nrm.push(-Math.cos(t)*d/l,-Math.sin(t)*d/l,side/l);
   if(i<STEPS&&j<ACROSS){const b=base+i*(ACROSS+1)+j,c=b+ACROSS+1;ix.push(b,c,b+1,c,c+1,b+1)}}}
 return{pos,uv,nrm,ix,half}}
export class RimMark{
 constructor(scene,svg,blend){this.scene=scene;this.svg=svg;this.spin={value:0};this.half={value:1};this.list=[];const v=svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);this.aspect=v[2]/v[3];
  const m=this.mat=new THREE.MeshStandardMaterial({...blend,color:0x92969a,roughness:.34,metalness:.5,envMapIntensity:1.3,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});m.visible=false;
  m.onBeforeCompile=s=>{s.uniforms.uSpin=this.spin;s.uniforms.uHalf=this.half;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSpin,uHalf;').replace('#include <map_fragment>',`
 float dx=fwidth(vMapUv.x),A=0.,w=uSpin/uHalf*.5;
 if(w<.01)A=vMapUv.x<0.||vMapUv.x>1.?0.:texture2D(map,vMapUv).a;
 else for(int k=0;k<14;k++){float u=vMapUv.x+(float(k)-6.5)/14.*w;A+=u<0.||u>1.?0.:texture2D(map,vec2(u,vMapUv.y),2.5).a/14.;}
 diffuseColor.a*=A;`)};this.draw()}
 async draw(){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(this.svg);await im.decode();const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024/this.aspect);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const t=new THREE.CanvasTexture(c);t.anisotropy=8;this.mat.map=t;this.mat.visible=true;this.mat.needsUpdate=true}
 // wheel: the mesh that it lies on. now: the radius at which its rim begins
 lay(i,on,wheel,cx,now){const o=this.list[i]??=(()=>{const o=new THREE.Mesh(new THREE.BufferGeometry(),this.mat);o.matrixAutoUpdate=false;o.frustumCulled=false;o.renderOrder=2;o.userData.on=on;this.scene.add(o);return o})(),g=wheel.geometry,key=g.uuid+now;if(o.userData.key===key)return;o.userData.key=key;const s=shape(g.attributes.position.array,cx,now,this.aspect),n=new THREE.BufferGeometry();n.setAttribute('position',new THREE.Float32BufferAttribute(s.pos,3));n.setAttribute('uv',new THREE.Float32BufferAttribute(s.uv,2));n.setAttribute('normal',new THREE.Float32BufferAttribute(s.nrm,3));n.setIndex(s.ix);o.geometry.dispose();o.geometry=n;this.half.value=s.half}
 show(on){for(const o of this.list)o.visible=on}
 place(P){for(const o of this.list){o.matrix.copy(P[o.userData.on]);o.matrixWorldNeedsUpdate=true}}
}
