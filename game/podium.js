// After a race the first three stand on the podium under the finish arch, before the replay is shown.
import * as THREE from 'three';
const TOP=[.52,.36,.24],SIDE=[0,1.02,-1.02],HOLD=8500,clamp=(x,a,b)=>x<a?a:x>b?b:x;     // height of the steps in metres, and how far to the side each one is; how long the ceremony lasts
export class Podium{
 constructor(scene){this.scene=scene;this.on=false}
 build(){const g=this.group=new THREE.Group(),dark=new THREE.MeshStandardMaterial({color:0x1b1d21,roughness:.55}),lip=new THREE.MeshStandardMaterial({color:0xdedbd2,roughness:.6}),box=new THREE.BoxGeometry(1,1,1),part=(m,x,y,z,sx,sy,sz)=>{const b=new THREE.Mesh(box,m);b.position.set(x,y,z);b.scale.set(sx,sy,sz);b.castShadow=b.receiveShadow=true;g.add(b)};
  // the dark box ends inside the pale top: two faces at the same height would flicker as the camera moves
  TOP.forEach((h,i)=>{part(dark,0,h/2-.03,SIDE[i],.86,h+.02,1.0);part(lip,0,h-.012,SIDE[i],.90,.024,1.02);
   const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#e9e7e1';x.font='300 104px "Hanken Grotesk",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(i+1),64,70);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const s=Math.min(.34,h*.8),p=new THREE.Mesh(new THREE.PlaneGeometry(s,s),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.10,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));p.rotation.y=Math.PI/2;p.position.set(.436,h*.5,SIDE[i]);g.add(p)});
  this.scene.add(g)}
 // order = the riders from first to last, as numbers in the list of the race. Nobody stands there alone
 start(now,track,order,me){this.on=order.length>2||order.length===2;if(!this.on)return;if(!this.group)this.build();this.order=order.slice(0,3);this.me=me;this.t0=now;
  // in front of the arch, facing the road the riders come from
  const o=track.at(-3.4,0);this.o={x:o.x,y:o.y+track.crown(0),z:o.z};this.h=Math.atan2(o.tz,o.tx)+Math.PI;this.group.position.set(o.x,this.o.y,o.z);this.group.rotation.set(0,-this.h,Math.atan(o.g||0)*-0);this.group.visible=true}
 stop(){this.on=false;if(this.group)this.group.visible=false}
 // whose turn it is: the ceremony, then the replay (rest = its length in ms, 0 when there is none), and round again
 now(now,rest){if(!this.on)return false;const up=!rest||(now-this.t0)%(HOLD+rest)<HOLD;this.group.visible=up;return up}
 // the places of the riders for the drawing code; everyone else is out of sight
 place(shown,now){const t=(now-this.t0)/1000,c=Math.cos(this.h),s=Math.sin(this.h);shown.forEach((o,i)=>{const k=this.order.indexOf(i);if(k<0){o.y=-900;return}Object.assign(o,{x:this.o.x-s*SIDE[k],y:this.o.y+TOP[k],z:this.o.z+c*SIDE[k],h:this.h,lean:0,crank:0,wheel:0,steer:0,barAngle:0,grade:0,v:0,tuck:0,cheer:0,look:0,sprint:0,pedal:0,feet:k+1,since:t})})}
 // free, wide = the share of the picture's height and width that the result leaves
 camera(cam,free,wide,now){const u=clamp((now-this.t0)%60000/1000/9,0,1),a=this.h+.34-.42*u,d=6.2-.5*u,y=1.36,t=Math.max(1.56/(d*free),1.72/(d*cam.aspect*wide));cam.position.set(this.o.x+Math.cos(a)*d,this.o.y+1.25+.12*u,this.o.z+Math.sin(a)*d);cam.fov=clamp(2*Math.atan(t)*57.3,20,80);cam.up.set(0,1,0);cam.lookAt(this.o.x,this.o.y+y,this.o.z);cam.updateProjectionMatrix()}
}
