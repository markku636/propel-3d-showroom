// The choosing screen: one bike in a dark photo studio. Drag to turn, wheel or pinch to zoom, four fixed views. A long lens, soft boxes above and behind, and a floor that takes a soft contact shadow and a blurred reflection.
import * as THREE from 'three';
import {Bike,standing,surfaces} from './riders.js?v=01020954';
import {turns,lit} from './wait.js?v=01020954';
import {read} from './finish.js?v=01020954';
import {still} from './human.js?v=01020954';
const GEAR=new THREE.Vector3(-.485,.245,.06);   // the middle of the rear derailleur, in metres
const gradeOf=code=>(read(code)??read('day')).bike,D=Math.PI/180,FOV=15,VIEWS={front:[84,5,1],side:[0,2.5,1],rear:[-62,9,1],top:[-14,62,1]};   // angle round the bike (0 = chain side), height angle, share of the distance at which the whole bike fits
const V=(...a)=>new THREE.Vector3(...a),MAN=[V(.33,1.60,0),V(-.55,1.30,0),V(.30,1.40,.30),V(.30,1.40,-.30)],HEAD=V(.32,1.38,0),SEAL=[V(.30,2.0,0),V(-.5,1.35,0),V(.45,1.56,.32),V(.45,1.56,-.32)],FACE=V(.32,1.60,0);
const FULL='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',NOISE='float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
export class Garage{
 constructor(renderer,canvas,light,logos,small){this.r=renderer;this.models=light;this.logos=logos;this.small=small;this.exposure=1.12;this.light=1;this.still=matchMedia('(prefers-reduced-motion:reduce)').matches;const s=this.scene=new THREE.Scene();
  // what the paint and metal see: a dark room with one large soft box overhead, two strips behind the bike for the rim light, and a wide dim fill in front
  const e=new THREE.Scene();e.add(new THREE.Mesh(new THREE.BoxGeometry(16,9,16),new THREE.MeshBasicMaterial({color:new THREE.Color(.030,.031,.034),side:THREE.BackSide})));
  const box=(w,h,p,i,to=[0,.4,0],tone=[1,1,1])=>{const g=new THREE.PlaneGeometry(w,h,1,1),m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{i:{value:i},t:{value:V(...tone)}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vU;uniform float i;uniform vec3 t;void main(){vec2 d=smoothstep(vec2(0.),vec2(.16),min(vU,1.-vU));gl_FragColor=vec4(t*i*(.25+.75*d.x*d.y),1.);}'}));m.position.set(...p);m.lookAt(...to);e.add(m)};
  box(7.5,2.4,[0,4.2,1.2],10);box(9,1.3,[0,3.6,-5.2],9,[0,.5,0],[.95,.98,1]);box(1.5,5,[6.6,1.7,-2.6],15,[0,.5,0],[.95,.98,1]);box(1.5,5,[-6.6,1.7,-2.6],12,[0,.5,0],[.95,.98,1]);box(8,2.6,[0,2.2,7.4],2.6,[0,.5,0],[1,.98,.95]);box(11,.7,[0,-.05,-7.6],1.6);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.MeshBasicMaterial({color:new THREE.Color(.10,.10,.105)}));fl.rotation.x=-Math.PI/2;fl.position.y=-.5;e.add(fl);s.environment=lit(renderer,e,.012).texture;
  const key=new THREE.DirectionalLight(0xfffaf2,2.1);this.key=key;key.castShadow=true;key.shadow.mapSize.setScalar(small?1024:2048);Object.assign(key.shadow.camera,{left:-1.05,right:1.05,top:.95,bottom:-.95,near:1,far:5});key.shadow.radius=5;key.shadow.bias=-.0003;key.shadow.normalBias=.003;s.add(key);s.environmentIntensity=.92;
  // backdrop: a pool of light on the wall behind, falling off to the corners
  this.mid={value:new THREE.Vector2(.5,.5)};this.asp={value:1};const bg=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{c:this.mid,a:this.asp},vertexShader:FULL,fragmentShader:`varying vec2 vU;uniform vec2 c;uniform float a;${NOISE}
void main(){vec2 d=(vU-c)*vec2(max(a,.8),1.);float r=length(d*vec2(.62,1.));vec3 q=mix(vec3(.128,.130,.134),vec3(.0125,.0138,.0146),smoothstep(.0,.98,r));q*=1.+(hs(gl_FragCoord.xy)-.5)*.05;gl_FragColor=vec4(q,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));bg.frustumCulled=false;bg.renderOrder=-9;s.add(bg);this.bg=bg;
  // floor
  this.rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:0});this.vcam=new THREE.PerspectiveCamera();this.tm={value:new THREE.Matrix4()};
  this.cs=[0,1].map(()=>new THREE.WebGLRenderTarget(512,256,{depthBuffer:true}));this.floor=new THREE.Mesh(new THREE.PlaneGeometry(12,12).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tR:{value:this.rt.texture},tC:{value:null},m:this.tm,k:{value:1}},vertexShader:'uniform mat4 m;varying vec4 vR;varying vec3 vW;void main(){vW=position;vR=m*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tR,tC;uniform float k;varying vec4 vR;varying vec3 vW;${NOISE}
void main(){vec3 v=normalize(vW-cameraPosition);float r=length(vW.xz*vec2(.80,1.)),fade=smoothstep(2.3,.75,r),steep=clamp(-v.y,0.,1.);
 // height at which the mirrored ray meets the bike's middle plane: the higher, the softer
 float t=abs(v.z)>.02?-vW.z/v.z:0.;t=t>0.?t:length(vW.xz)*.4;float h=min(t*-v.y,1.1),lod=log2(1.+h*20.)+.4;vec2 uv=vR.xy/vR.w;float a=hs(gl_FragCoord.xy)*6.2832,rad=.0012+.010*h;vec4 s=vec4(0.);for(int i=0;i<8;i++){float f=float(i)*2.4+a;s+=textureLod(tR,uv+vec2(cos(f),sin(f))*rad*sqrt((float(i)+.5)/8.),lod);}s/=8.;
 vec2 c=abs(vW.x)<1.2&&abs(vW.z)<.6?texture2D(tC,vec2(vW.x/2.4+.5,.5-vW.z/1.2)).rg:vec2(0.);float occ=(1.-.80*c.r)*(1.-.62*c.g);
 float fr=.06+.46*pow(1.-steep,4.);vec3 base=mix(vec3(.076,.077,.080),vec3(.134,.135,.139),smoothstep(1.6,.1,r))*occ;vec3 col=mix(base,vec3(0.),0.)+s.rgb*fr*exp(-h*1.5)*k;col*=1.+(hs(gl_FragCoord.xy+3.)-.5)*.04;gl_FragColor=vec4(col,fade);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));this.floor.renderOrder=-5;s.add(this.floor);
  this.P=standing({},.0,.35);this.bike=this.proxy=new Bike(s,light,light,logos,true);this.bike.place(this.P);this.points();
  this.az=52*D;this.el=5*D;this.k=1.02;this.to={az:26*D,el:5*D,k:1};this.rate=1.6;this.spin=true;this.active=false;this.ptr=new Map();
  canvas.addEventListener('pointerdown',e=>{if(!this.active)return;this.ptr.set(e.pointerId,[e.clientX,e.clientY]);this.spin=false;this.rate=9;this.onhand?.();try{canvas.setPointerCapture(e.pointerId)}catch{}});
  canvas.addEventListener('pointermove',e=>{const a=this.ptr.get(e.pointerId);if(!a||!this.active)return;const b=[e.clientX,e.clientY];if(this.ptr.size===1){this.to.az-=(b[0]-a[0])*.006;this.to.el=Math.min(84*D,Math.max(0,this.to.el+(b[1]-a[1])*.005))}else if(this.ptr.size===2){const o=[...this.ptr].find(q=>q[0]!==e.pointerId)[1],d=(p)=>Math.hypot(p[0]-o[0],p[1]-o[1]);this.zoom(d(a)/Math.max(20,d(b)))}this.ptr.set(e.pointerId,b)});
  for(const t of['pointerup','pointercancel'])canvas.addEventListener(t,e=>this.ptr.delete(e.pointerId));canvas.addEventListener('wheel',e=>{if(!this.active)return;e.preventDefault();this.spin=false;this.rate=7;this.zoom(Math.exp(Math.sign(e.deltaY)*Math.min(60,Math.abs(e.deltaY))*.0022))},{passive:false})}
 // a few hundred points of the bike, so that the camera distance always shows all of it
 points(){const l=[],v=V(),own=this.models.has('sl')?'sl':['pro','tcr'].find(g=>this.models.has(g));for(const m of this.proxy.all){if(m.userData.grade&&m.userData.grade!==own)continue;const p=m.geometry.attributes.position,n=Math.max(1,Math.floor(p.count/160));for(let i=0;i<p.count;i+=n)l.push(v.fromBufferAttribute(p,i).applyMatrix4(m.matrix).clone())}this.pts=l}
 // the rider sits on the bike while their clothes are being chosen: the player's own figure, lent by the race
 rider(on){if(!this.crew||on===!!this.man)return;const l=this.crew.mine;if(on){this.man=still();for(const m of l)this.scene.add(m);this.crew.firstPerson(false)}else{this.man=null;if(this.act)this.stop();for(const m of l)this.crew.scene.add(m);for(const m of Object.values(this.crew.me.mesh))m.visible=true;this.near=false;for(const b of new Set([this.bike,this.proxy]))b.place(this.P);this.points()}}
 // a slow turn of the pedals; near = the camera goes to the head
 ride(dt){if(this.act){this.stage(dt);return}const p=this.man,t=this.clock=(this.clock||0)+dt;this.crew.move(0,p,{x:0,y:0,z:0,h:0,lean:0,crank:t*1.5,wheel:t*4,v:9,sprint:0,pedal:1,seat:1,look:.10*Math.sin(t*.5)},dt,t);this.crew.settle(this.crew.me,[p]);for(const b of new Set([this.bike,this.proxy]))b.place(p.parts)}
 // the player's rider shown on the bike after the choice: waves beside it, hops on, pedals off, sprints and cheers. gone() is called at the end; stop() ends it early
 show_(gone){this.near=false;this.spin=false;const n=this.room&&this.room.w<this.room.h;this.act={t:0,c:.35,w:0,s:0,gone,x:n?.62:.12,z:n?.34:.66,tall:1};this.rate=3}
 stop(){const a=this.act;if(!a)return;this.act=null;if(this.lane)this.lane.visible=false;this.clock=a.c/1.5;a.gone()}
 stage(dt){const a=this.act,p=this.man,t=a.t+=dt,ss=(x,y)=>{const u=Math.min(1,Math.max(0,(t-x)/(y-x)));return u*u*(3-2*u)},on=t>1.7,go=on?ss(1.9,3.6):0,sprint=t>4.1&&t<5.7?1:0,cheer=t>5.9?1:0;
  this.to={az:(60-88*ss(1.8,4.0)+84*ss(4.4,6.2))*D,el:(5-2*go)*D,k:1-.02*go};a.tall=1-ss(1.3,2.4);
  a.c+=dt*go*(6.5+4*sprint)*(cheer?.25:1);const v=go*(9+4*sprint);a.w+=dt*v*3;a.s+=dt*v*.55;
  const still_={x:0,y:0,z:0,h:0,lean:0,barAngle:0};let r;
  if(!on){const u=Math.max(0,(t-1.2)/.5),k=60*D;r={...still_,feet:2,since:t+.6,x:a.x*(1-u),z:a.z*(1-.7*u),y:.42*u*(2-u),h:Math.PI/2-k}}
  else r={...still_,y:Math.max(0,.24*(1-((t-1.7)/.2)**2)),crank:a.c,wheel:a.w,v:9*go+.4,sprint,cheer,pedal:go>.02&&!cheer?1:0,seat:1,look:.25*(1-go)};
  if(on&&!a.on){a.on=true;Object.assign(p,{stand:0,cheer:0,rest:0,drop:0,low:0,turn:0,way:0})}
  this.crew.move(0,p,r,dt,t);this.crew.settle(this.crew.me,[p]);const P=on&&r.y<=0?p.parts:this.P;for(const b of new Set([this.bike,this.proxy]))b.place(P);
  // white dashes on the floor run past below the wheels
  this.lane??=(()=>{const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.46,.03).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:0}},vertexShader:'varying vec3 w;void main(){vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec3 w;uniform float o;void main(){gl_FragColor=vec4(vec3(.62),o*smoothstep(2.1,.9,abs(w.x)));}'}),10);m.frustumCulled=false;m.renderOrder=-4;this.scene.add(m);return m})();this.lane.visible=true;this.lane.material.uniforms.o.value=.55*go;const m=new THREE.Matrix4();for(let i=0;i<10;i++)this.lane.setMatrixAt(i,m.makeTranslation(((i%5)*.92-a.s%4.6+9.2)%4.6-2.3,.004,i<5?.52:-.52));this.lane.instanceMatrix.needsUpdate=true;
  if(t>7.4)this.stop()}
 zoom(f){this.to.k=Math.min(1.35,Math.max(.22,this.to.k*f))}
 look(near){this.spin=this.geared=false;this.rate=3.1;let d=(near?66:52)*D-this.az;d-=Math.round(d/(2*Math.PI))*2*Math.PI;this.to={az:this.az+d,el:(near?4:6)*D,k:1}}
 // close to the derailleur
 gears(){this.view('side');this.geared=true;this.to.az+=9*D;this.to.el=4*D}
 view(n){const[a,e,k]=VIEWS[n];this.spin=false;this.near=this.geared=false;this.rate=3.1;let d=a*D-this.az;d-=Math.round(d/(2*Math.PI))*2*Math.PI;this.to={az:this.az+d,el:e*D,k}}
 // live = a colour tried out in the paint shop, which shows at once without dimming the light
 async paint(prod){const first=!this.prod,own=gradeOf(prod);this.prod=prod;if(!first&&!this.models.has(own)){await this.models.get(own);if(this.prod!==prod)return}   // the old bike stays in the light until the new one is here
  if(!first&&this.active&&!this.live){this.down=true;await new Promise(r=>setTimeout(r,190));if(this.prod!==prod)return}
  const grade=gradeOf(prod),fine=this.close?.models.has(grade)?this.close:null;try{if(fine)await fine.paint(prod);await this.proxy.paint(prod);if(this.prod!==prod)return;this.show(fine??this.proxy);if(!this.live)this.shade()}finally{if(this.prod===prod)this.down=false}
  if(!fine&&this.models2)this.finer(grade).catch(e=>console.warn('finer model',e))}
 // which of the two bikes is seen: the finer one, or the light one, which otherwise only serves the reflection
 show(b){if(b!==this.proxy)this.proxy.vis(false);else this.close?.vis(false);this.bike=b;b.place(this.man?this.man.parts:this.P);b.vis(true)}
 // the finer model of the chosen bike and the surface pictures arrive in the background. models = where finer models come from, surf = the surface pictures on their way
 upgrade(models,surf){this.models2=models;this.surf=surf.then(j=>surfaces(j,this.r,turns()));return this.finer(gradeOf(this.prod))}
 async finer(grade){await Promise.all([this.models2.get(grade),this.surf]);if(gradeOf(this.prod)!==grade)return;const b=this.close??=new Bike(this.scene,this.models2,this.models,this.logos,true);if(this.bike!==b)b.vis(false);b.rims(this.proxy.rim,this.proxy.word||'');b.mech(this.proxy.gear||'').catch(()=>{});do{await b.paint(this.prod);if(gradeOf(this.prod)!==grade)return}while(b.prod!==this.prod);
  // the first time its shaders are made ready while the light one is still on the screen
  if(this.bike!==b&&!this.fine){await this.ready?.(b);if(gradeOf(this.prod)!==grade)return}
  if(this.bike!==b){this.show(b);if(!this.fine)this.onfine?.()}this.fine=true}
 // soft contact shadow: the bike seen from below, darker the closer it is to the floor, then blurred; red = touching, green = overall
 shade(){const r=this.r,s=this.scene,o=new THREE.OrthographicCamera(-1.2,1.2,.6,-.6,.0,2);o.position.set(0,-.001,0);o.up.set(0,0,1);o.lookAt(0,1,0);o.updateMatrixWorld();const both=this.bike!==this.proxy,man=this.man?this.crew.mine:[];for(const m of man)m.visible=false;this.bike.vis(false);this.proxy.vis(true);this.bg.visible=this.floor.visible=false;
  this.dm??=new THREE.ShaderMaterial({side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false,vertexShader:'varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);h=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying float h;void main(){gl_FragColor=vec4(clamp(1.-h/.045,0.,1.),clamp(1.-h/.62,0.,1.)*.9,0.,1.);}'});
  this.bl??=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},vertexShader:FULL,fragmentShader:'varying vec2 vU;uniform sampler2D t;uniform vec2 d;void main(){vec2 s=vec2(0.);float a=0.,b=0.;for(int i=-9;i<=9;i++){float f=float(i),w=exp(-f*f/34.);s.x+=texture2D(t,vU+d*f*.35).r*w;s.y+=texture2D(t,vU+d*f*1.7).g*w;a+=w;}gl_FragColor=vec4(s/a,0.,1.);}'});
  this.q??=Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.bl),{frustumCulled:false});const c=r.getClearColor(new THREE.Color()).clone(),ca=r.getClearAlpha(),au=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setClearColor(0,1);s.overrideMaterial=this.dm;const env=s.environment;r.setRenderTarget(this.cs[0]);r.clear();r.render(s,o);s.overrideMaterial=null;
  let[a,b]=this.cs;for(let i=0;i<3;i++)for(const d of[[1/512,0],[0,1/256]]){this.bl.uniforms.t.value=a.texture;this.bl.uniforms.d.value.set(...d);r.setRenderTarget(b);r.render(this.q,o);[a,b]=[b,a]}r.setRenderTarget(null);this.floor.material.uniforms.tC.value=a.texture;r.setClearColor(c,ca);r.shadowMap.autoUpdate=au;this.bg.visible=this.floor.visible=true;if(both)this.proxy.vis(false);this.bike.vis(true);r.shadowMap.needsUpdate=true}
 mirror(cam){const r=this.r,w=Math.max(2,Math.round(r.domElement.width*(this.small?.35:.5))),h=Math.max(2,Math.round(r.domElement.height*(this.small?.35:.5)));if(this.rt.width!==w||this.rt.height!==h)this.rt.setSize(w,h);const v=this.vcam;v.matrixAutoUpdate=false;cam.updateMatrixWorld();v.matrix.makeScale(1,-1,1).multiply(cam.matrixWorld).multiply(new THREE.Matrix4().makeScale(1,-1,1));v.matrixWorld.copy(v.matrix);v.matrixWorldInverse.copy(v.matrix).invert();v.matrixWorldAutoUpdate=false;v.projectionMatrix.copy(cam.projectionMatrix);v.projectionMatrix.elements[9]*=-1;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  // the picture seen by the mirrored camera is upside down, so its lookup is turned over again
  this.tm.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  const both=this.bike!==this.proxy;if(both){this.bike.vis(false);this.proxy.vis(true)}this.bg.visible=this.floor.visible=false;const au=r.shadowMap.autoUpdate,c=r.getClearColor(new THREE.Color()).clone(),ca=r.getClearAlpha();r.shadowMap.autoUpdate=false;r.setClearColor(0x000000,1);r.setRenderTarget(this.rt);r.clear();r.render(this.scene,v);r.setRenderTarget(null);r.setClearColor(c,ca);r.shadowMap.autoUpdate=au;this.bg.visible=this.floor.visible=true;if(both){this.proxy.vis(false);this.bike.vis(true)}}
 render(cam){if(this.man){const late=this.crew.fits[0]?.seal&&!this.crew.flying;for(const m of Object.values(this.crew.me.mesh))m.visible=!late}   // nobody sits there until the seal has come, rather than somebody else
  this.r.toneMappingExposure=this.exposure*this.light;if(this.el>.004)this.mirror(cam);this.r.render(this.scene,cam)}
 // free = the part of the screen that the words leave for the bike; the bike glides over when that part changes
 frame(cam,dt,to){if(this.man)this.ride(this.still?dt*.25:dt);const free=this.room??={...to},q=this.still||free.W!==to.W||free.H!==to.H?1:1-Math.exp(-dt*8);for(const k of['top','h','x','w'])free[k]+=(to[k]-free[k])*q;free.W=to.W;free.H=to.H;cam.setViewOffset(to.W,to.H,to.W/2-free.x-free.w/2,to.H/2-free.top-free.h/2,to.W,to.H);if(this.spin)this.to.az-=dt*.10;const e=1-Math.exp(-dt*this.rate),t=this.to;this.az+=(t.az-this.az)*e;this.el+=(t.el-this.el)*e;this.k+=(t.k-this.k)*e;if(!this.spin&&this.rate<4)this.rate+=(4-this.rate)*Math.min(1,dt*1.2);this.light+=((this.down?.0:1)-this.light)*(1-Math.exp(-dt*(this.down?16:5)));
  const T=Math.tan(FOV*D/2),ty=T*free.h/free.H*.95,tx=T*free.w/free.H*(to.snug?.94:.88),ce=Math.cos(this.el),f=V(Math.sin(this.az)*ce,Math.sin(this.el),Math.cos(this.az)*ce),r=V(Math.cos(this.az),0,-Math.sin(this.az)),u=V().crossVectors(f,r);const pts=this.man?[...this.pts,...this.crew.isSeal(0)?SEAL:MAN]:this.pts,A=this.act;if(A?.tall>0)for(const[h,q]of[[2.08,.3],[2.08,-.3],[1.3,.5],[0,.35]])pts.push(V((A.x+q*.5)*A.tall,h*A.tall,(A.z+q)*A.tall));let y0=1e9,y1=-1e9;for(const p of pts){const y=p.dot(u);if(y<y0)y0=y;if(y>y1)y1=y}
  const mid=(y0+y1)/2;let d=0;for(const p of pts){const z=p.dot(f);d=Math.max(d,Math.abs(p.dot(r))/tx+z,Math.abs(p.dot(u)-mid)/ty+z)}d*=this.k;const at=u.multiplyScalar(mid);this.hf=(this.hf||0)+((this.near?1:0)-(this.hf||0))*e;if(this.hf>.001){const seal=this.crew?.isSeal(0);at.lerp(seal?FACE:HEAD,this.hf);d*=1-(seal?.46:.60)*this.hf}this.gf=(this.gf||0)+((this.geared?1:0)-(this.gf||0))*e;if(this.gf>.001){at.lerp(GEAR,this.gf);d*=1-.80*this.gf}cam.position.copy(at).addScaledVector(f,d);if(cam.position.y<.03)cam.position.y=.03;cam.up.set(0,1,0);cam.near=Math.max(.05,d-3);cam.far=d+12;cam.fov=FOV;cam.lookAt(at);cam.updateProjectionMatrix();
  this.scene.environmentRotation.y=this.az;this.key.position.set(Math.sin(this.az-.42)*1.7,3,Math.cos(this.az-.42)*1.7);
  this.mid.value.set((free.x+free.w/2)/free.W,1-(free.top+free.h*.46)/free.H);this.asp.value=free.W/free.H}
}
