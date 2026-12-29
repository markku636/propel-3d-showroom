// The picture is first drawn with its full range of light, then finished here: soft shading where surfaces meet, a little glow around lamps, and a calm film-like colour curve.
import * as THREE from 'three';
export const LIN={value:0};      // 1 while drawing for this step: hand-written materials then hand over linear light
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',H='float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
export class Post{
 constructor(r){this.r=r;this.ao=true;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;
  this.rt=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:4,depthTexture:new THREE.DepthTexture(8,8,THREE.UnsignedIntType)});this.half=[0,1].map(()=>new THREE.WebGLRenderTarget(8,8,{depthBuffer:false}));this.glow=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const sm=(f,u)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,vertexShader:VS,fragmentShader:f,uniforms:u}),P=this.P={value:new THREE.Vector4()},tD={value:this.rt.depthTexture},px=this.px={value:new THREE.Vector2()};
  // P = near, far, half width and half height of the view at distance 1
  const Z='uniform sampler2D tD;uniform vec4 P;float zz(vec2 u){float d=texture2D(tD,u).r;return P.x*P.y/(P.y-d*(P.y-P.x));}vec3 pp(vec2 u){float z=zz(u);return vec3((u*2.-1.)*P.zw*z,z);}';
  this.mAO=sm(`varying vec2 u;uniform vec2 px;${Z}${H}
void main(){vec3 p=pp(u);if(p.z>90.){gl_FragColor=vec4(1.);return;}vec3 a=pp(u+vec2(px.x,0.))-p,b=p-pp(u-vec2(px.x,0.)),c=pp(u+vec2(0.,px.y))-p,d=p-pp(u-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 n=normalize(cross(dy,dx));if(n.z>0.)n=-n;
 float R=.55+p.z*.012,o=0.,w=0.,j=hs(floor(gl_FragCoord.xy))*6.2832;for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,g=float(i)*2.39996+j;vec2 q=u+vec2(cos(g),sin(g))*f*R/p.z/P.zw*.5;vec3 v=pp(q)-p;float l=length(v);float h=max(0.,dot(v,n)/max(l,.001)-.12);o+=h*smoothstep(R*1.6,R*.4,l);w+=1.;}
 gl_FragColor=vec4(vec3(clamp(1.-1.9*o/w,0.,1.)),1.);}`,{tD,P,px});
  this.mBl=sm(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform vec2 d;${Z}void main(){float z=zz(u),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 q=u+d*px*float(i);float k=exp(-float(i*i)/7.)*max(0.,1.-abs(zz(q)-z)/(.04*z+.05));s+=texture2D(t,q).r*k;w+=k;}gl_FragColor=vec4(vec3(s/max(w,.001)),1.);}`,{t:{value:null},d:{value:new THREE.Vector2()},tD,P,px});
  this.mGl=sm('varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=(texture2D(t,u+px*vec2(-.5,-.5)).rgb+texture2D(t,u+px*vec2(.5,-.5)).rgb+texture2D(t,u+px*vec2(-.5,.5)).rgb+texture2D(t,u+px*vec2(.5,.5)).rgb)*.25;c=min(c,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(k,k*1.8,l),1.);}',{t:{value:this.rt.texture},px,k:{value:.8}});
  this.mix=sm(`varying vec2 u;uniform sampler2D t,o,g;uniform float ex,ao,gl,night,time;${Z}${H}
vec3 bl(float l){vec2 e=exp2(l)*vec2(dFdx(u.x),dFdy(u.y))*2.;return(textureLod(g,u+e*vec2(.7,.3),l)+textureLod(g,u+e*vec2(-.3,.7),l)+textureLod(g,u+e*vec2(-.7,-.3),l)+textureLod(g,u+e*vec2(.3,-.7),l)).rgb*.25;}
void main(){vec3 c=texture2D(t,u).rgb;float s=mix(1.,texture2D(o,u).r,ao);c*=mix(vec3(1.),vec3(s),.82);c+=(bl(1.)*.5+bl(2.5)*.35+bl(4.)*.3)*gl;
 c=pow(max(vec3(0.),c*ex-.004)/.18,vec3(1.34))*.18;float l=dot(c,vec3(.2126,.7152,.0722));vec3 a=c*(1.+c/30.)/(1.+c),b=c*((1.+l/30.)/(1.+l));c=clamp(mix(b,a,.6),0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
 c=mix(c,c*c*(3.-2.*c),.30);float e=max(0.,c.g-max(c.r,c.b));c.r+=e*.24;c.g-=e*.16;l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(.92,.94,night));c+=mix(vec3(-.007,-.001,.008),vec3(.010,.004,-.010),smoothstep(.1,.85,l))*(1.-night*.5);
 vec2 v=u-.5;c*=1.-.24*smoothstep(.45,1.05,length(v*vec2(1.05,.9))*1.25);c+=(hs(gl_FragCoord.xy+fract(time)*91.)-.5)*.012;gl_FragColor=vec4(c,1.);}`,{t:{value:this.rt.texture},o:{value:null},g:{value:this.glow.texture},ex:{value:1},ao:{value:1},gl:{value:.1},night:{value:0},time:{value:0},tD,P})}
 size(w,h){w=Math.max(8,w|0);h=Math.max(8,h|0);if(this.w===w&&this.h===h)return;this.w=w;this.h=h;this.rt.setSize(w,h);const a=Math.ceil(w/2),b=Math.ceil(h/2);for(const x of this.half)x.setSize(a,b);this.glow.setSize(Math.ceil(w/4),Math.ceil(h/4))}
 pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.q,this.cam)}
 render(scene,cam,{exposure=1,night=false,time=0,w,h}){const r=this.r,c=r.domElement;this.size(w||c.width,h||c.height);const au=r.shadowMap.autoUpdate;LIN.value=1;r.setRenderTarget(this.rt);if(!r.autoClear)r.clear();r.render(scene,cam);LIN.value=0;r.shadowMap.autoUpdate=false;const t=Math.tan(cam.fov*Math.PI/360)/cam.zoom;this.P.value.set(cam.near,cam.far,t*cam.aspect,t);
  if(this.ao){this.px.value.set(2/this.w,2/this.h);this.pass(this.mAO,this.half[0]);const u=this.mBl.uniforms;u.t.value=this.half[0].texture;u.d.value.set(1,0);this.pass(this.mBl,this.half[1]);u.t.value=this.half[1].texture;u.d.value.set(0,1);this.pass(this.mBl,this.half[0])}
  this.px.value.set(2/this.w,2/this.h);this.mGl.uniforms.k.value=night?.75:1.6;this.pass(this.mGl,this.glow);const u=this.mix.uniforms;u.o.value=this.half[0].texture;u.ao.value=this.ao?1:0;u.ex.value=exposure;u.gl.value=night?.20:.10;u.night.value=night?1:0;u.time.value=time;this.pass(this.mix,null);r.shadowMap.autoUpdate=au}
}
