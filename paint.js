// Paint data from the colour chart and the three Propel templates on Giant Taiwan's custom-bike page (read 2026-12-24).
// Hex values are sampled from the chart picture, so they are close matches and not paint formulas.
// kind: 0 solid, 1 metallic, 2 hand-made random pattern (SD), 3 colour-shifting (CL), 4 electroplated (EP)
const rows=`WT-001 捷安特白 dcd9d6 0
WT-002 獨角獸白 d6cdb9 1
WT-003 紫櫻白 d2d0ce 1
BK-001 捷安特黑 2b2928 0
BK-002 星鑽黑 32302f 1
BK-003 極光黑 2b2a2b 1
YL-001 極光金 daad01 1
YL-002 檸檬黃 cacd00 0
GY-001 冰晶銀 c8c5b8 1
GY-002 璀璨銀 bdb8b6 1
GY-003 清水模 ada7a6 0
GY-004 鋼鐵灰 595754 1
RD-001 粉櫻桃 fd005f 0
RD-002 寶石紅 a21b30 1
RD-003 玫瑰金 cca390 1
RD-004 環櫻粉 f5888e 0
BU-001 極光藍 3a8db6 1
BU-002 銀河藍 4e5a7e 1
BU-003 鈷藍 0076eb 0
GN-001 湖水綠 6ec9ba 0
GN-002 幻影綠 46463a 1
GN-003 金龜綠 49be00 1
PP-001 星辰紫 9a7d78 1
OG-001 甜橘光 f47f22 1
OG-002 琥珀橙 e64b06 1
SD-001 波賽頓 3f4857 2 b3bcbe
SD-002 森林迷彩 2f2f27 2 8b8b52
SD-003 沙漠風暴 5b4630 2 e1bf92
SD-004 德古拉 2b2526 2 c4302c
SD-005 閃耀冰晶 a9a6a1 2 e6e5e1
CL-001 異星 65506a 3 3f86a6
CL-002 晚霞 d9814f 3 a63f62
CL-003 迷幻叢林 4d6f58 3 2fbd92
CL-004 青草湖畔 5a9480 3 6fc8d6
CL-005 超級變色龍 33473a 3 3a9a6c
CL-006 星際塵埃 85857f 3 3fd0a8
EP-001 閃銀 c4c4ba 4
EP-002 幻影紅 b53a42 4
EP-003 熾焰橘 e24a10 4
EP-004 古銅金 b39c84 4
EP-005 鉻金 cdb400 4
EP-006 惡魔綠 0f9a4e 4
EP-007 清芎藍 0095c2 4
EP-008 海洋之星 2f5fbe 4
EP-009 皇家紫 6a3fae 4
EP-010 靛洋玫瑰 cb3484 4`;
export const PAINTS=Object.fromEntries(rows.split('\n').map(l=>{const[id,name,c,k,c2]=l.split(' ');return[id,{id,name,c:'#'+c,c2:'#'+(c2||c),kind:+k}]}));
export const GROUPS=[['經典塗裝','',p=>p.kind<2],['手工亂紋系列','+3,000／色',p=>p.kind===2],['變色龍系列','+3,000／色',p=>p.kind===3],['電鍍系列','+6,000／色',p=>p.kind===4]];
export const extra=p=>[0,0,3000,3000,6000][p.kind];
export const TYPES=[['量產色','官網這款的「白晝流星」：珍珠白車架，GIANT 字樣是會變色的彩虹光澤。選 TYPE 1 到 3 就能自己配色。'],['TYPE 1','全車一個顏色，再配商標顏色。'],['TYPE 2','車身主色，加上前後截色。電鍍系列不能用在這個版型。'],['TYPE 3','車身主色，往車頭和車尾漸層成第二個顏色。']];
export const chip=p=>p.kind===2?[[12,30,9],[38,75,12],[62,25,10],[88,65,11],[20,88,7],[78,8,6]].map(([x,y,s])=>`radial-gradient(ellipse ${s*2}% ${s*1.5}% at ${x}% ${y}%,${p.c2} 40%,transparent 95%)`).join()+','+p.c:p.kind===3?`linear-gradient(135deg,${p.c},${p.c2})`:p.kind===4?`linear-gradient(180deg,color-mix(in srgb,${p.c},#fff 55%),${p.c} 42%,color-mix(in srgb,${p.c},#000 45%) 56%,${p.c})`:p.kind===1?`linear-gradient(180deg,color-mix(in srgb,${p.c},#fff 28%),${p.c} 60%)`:p.c;

// The frame and fork share one shader patch. It works in bike millimetres, so the template borders sit in the same place on both sides.
export function patch(mat,fork,U){mat.defines={...mat.defines,FORK:fork?1:0};mat.customProgramCacheKey=()=>'paint'+(fork?1:0);mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMm=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vMm;uniform vec3 uA[4];uniform vec2 uKind;uniform float uType,uMatte;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.5+n3(p*2.1+7.)*.28+n3(p*4.3+3.)*.15+n3(p*9.1)*.07;}
float edge(float d){return smoothstep(-.7,.7,d);}
// 0 = main colour, 1 = the second colour at the front and rear ends
float zone(vec3 p){
 if(uType<1.5)return 0.;
#if FORK
 float s=(p.x-388.)*.29237-(p.y-546.)*.9563-145.;
 return uType<2.5?edge(92.-s):1.-smoothstep(95.,285.,s);
#else
 float u=p.x*.6595+p.y*.7517,st=-p.x*.28402+p.y*.95882;
 if(uType<2.5){
  if(p.x>70.)return p.y>440.?1.:edge(u-458.);
  float mast=edge(st-446.);
  float rear=edge(-(p.x*.68+p.y*.73)+(-256.*.68+217.*.73));
  float cs=p.y<82.?edge(-46.-p.x):0.;
  return p.y>385.?mast:max(rear*step(p.x,-120.),cs);
 }
 float dt=smoothstep(455.,600.,u),tt=smoothstep(60.,270.,p.x);
 float front=p.x<40.?0.:mix(dt,max(dt,tt),smoothstep(425.,480.,p.y));
 float rear=(1.-smoothstep(-345.,-150.,p.x))*(1.-step(372.,p.y));
 return max(p.y>480.?tt:front,rear);
#endif
}
void coat(vec3 a,vec3 b,float k,vec3 p,float nv,out vec3 c,out float me,out float ro){
 c=a;me=0.;ro=mix(.42,.62,uMatte);
 if(k>3.5){me=1.;ro=mix(.1,.36,uMatte);c=a*1.12;}
 else if(k>2.5){c=mix(b,a,smoothstep(.25,.92,nv));me=.55;ro=mix(.3,.48,uMatte);}
 else if(k>1.5){float n=fbm(p*vec3(.045,.03,.045)+fbm(p*.02)*3.);float v=smoothstep(.07,.0,abs(n-.5))*.85+smoothstep(.56,.66,n)*.6;c=mix(a,b,clamp(v,0.,1.));me=.15;ro=mix(.4,.6,uMatte);}
 else if(k>.5){float f=h3(floor(p*1.6));c=a*(.93+.22*f*f);me=.42;ro=mix(.34,.52,uMatte);}
}`).replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
{vec3 Ve=normalize(vViewPosition);float g=dot(normal,Ve);if(g<.22){normal=normalize(normal+Ve*(.22-g));clearcoatNormal=normal;}float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.),z=zone(vMm);vec3 c0,c1;float m0,m1,r0,r1;coat(uA[0],uA[1],uKind.x,vMm,nv,c0,m0,r0);coat(uA[2],uA[3],uKind.y,vMm,nv,c1,m1,r1);
diffuseColor.rgb=mix(c0,c1,z);metalnessFactor=mix(m0,m1,z);roughnessFactor=mix(r0,r1,z);}`)};return mat}
