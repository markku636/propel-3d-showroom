// The high-detail version of the bike: a finer mesh with texture coordinates, and real surface textures (normal, roughness, tint, ambient occlusion).
// Loaded only when it is asked for. Frame colours are still worked out live, so they stay sharp at any zoom; the textures add what the surface feels like.
import * as THREE from 'three';
import {patch} from './paint.js?v=0dbe80c4';
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
export const FILES=small=>['hd-mesh',...['a','b','c'].map(k=>`hd-${small?'s-':''}${k}`)];
// tile = size of one texture repeat in mm, n = depth of the relief, t = how much the colour varies, r = how much the gloss varies, e = how bright worn outer edges get
const KIND={
 paint:{x:'paint',tile:205,n:1,t:.10,r:.10,e:0,peel:1},
 tyre:{x:'tyre',n:1.5,t:.95,r:.7,e:0},
 ud:{x:'ud',tile:102.4,n:.45,t:.46,r:.6,e:0,p:{clearcoat:.35,clearcoatRoughness:.30,anisotropy:.55}},
 gloss:{x:'ud',tile:60,n:.45,t:.60,r:.5,e:.12,c:0x343436,p:{clearcoat:.85,clearcoatRoughness:.12,anisotropy:.55}},
 weave:{x:'weave',tile:30,n:.5,t:.8,r:.5,e:.1,p:{clearcoat:.6,clearcoatRoughness:.16}},
 tape:{x:'tape',tile:88.6,n:.7,t:.7,r:.8,g:1.05,a:.4,e:0,p:{sheen:.35,sheenRoughness:.7}},
 rubber:{x:'rubber',tile:26,n:.8,t:.5,r:.8,e:.03,g:1.12},
 saddle:{x:'saddle',tile:60,n:1.9,t:1.1,r:.8,e:.05,p:{sheen:.25,sheenRoughness:.6}},
 brushed:{x:'brushed',tile:100,n:.8,t:.75,r:.9,e:.25},
 turned:{x:'brushed',disc:1,tile:100,n:.42,t:.36,r:.6,e:.25,p:{anisotropy:.75}},
 polish:{x:'satin',tile:55,n:.10,t:.10,r:.22,e:.35},
 satin:{x:'satin',tile:40,n:.75,t:.6,r:.8,e:1,g:1.25}};
const WHAT=[[/^frame/,'paint'],[/^tyre/,'tyre'],[/^rim_/,'ud'],[/^crank_/,'gloss'],[/^ck_carbon/,'ud'],[/^(carbon|postc)/,'weave'],[/^cage_/,'ud'],[/^(rail_amp|rail_slr)/,'ud'],[/^ck_tape/,'tape'],[/^ck_rubber/,'rubber'],[/^sad_/,'saddle'],[/^cal/,'polish'],[/^(rotor|cas_|casl_|rings_|ringm_|ringx_|crankm_)/,'turned'],[/^spoke/,'ud'],[/^fdt/,'polish'],[/^(chain|metal|postm|fdm|rdm|rdl|cagem|rail_)/,'brushed'],[/./,'satin']];

export async function loadHD({renderer,lite,U,small,get,parse,step}){
 const names=FILES(small),J={};for(const n of names)J[n]=await get(n);
 step('正在準備貼圖',.82);const max=renderer.capabilities.getMaxAnisotropy(),cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true}),tex={},trash=[];
 // four grey pictures become one texture: normal x, normal y, roughness, tint (the sheet: open space, outer edges)
 const pack=async(name,list)=>{let out,W,H;const ch=list.length>2?4:2;for(let k=0;k<list.length;k++){const im=await createImageBitmap(new Blob([bytes(list[k])],{type:'image/webp'}),{colorSpaceConversion:'none'});if(!out){W=im.width;H=im.height;out=new Uint8Array(W*H*ch);cv.width=W;cv.height=H}cx.drawImage(im,0,0);im.close();const d=cx.getImageData(0,0,W,H).data;for(let i=k,j=0;j<d.length;i+=ch,j+=4)out[i]=d[j]}
  const t=new THREE.DataTexture(out,W,H,ch===4?THREE.RGBAFormat:THREE.RGFormat);Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:Math.min(name==='tyre'?16:8,max),needsUpdate:true});renderer.initTexture(t);t.image={data:null,width:W,height:H};tex[name]=t;trash.push(t);await new Promise(r=>setTimeout(r))};
 const mm=J[names[1]].mm;for(const n of names.slice(1)){for(const[k,l]of Object.entries(J[n]))if(Array.isArray(l))await pack(k,l);J[n]=null}
 cv.width=cv.height=1;
 step('正在組合模型',.92);const g=await parse(bytes(J['hd-mesh'].glb).buffer);J['hd-mesh']=null;g.scene.updateMatrixWorld(true);
 const parts={},cockpit=[],coats=[],group=new THREE.Group(),list=[];g.scene.traverse(o=>o.isMesh&&list.push(o));
 for(const o of list){const n=o.material.name,L=lite[n];if(!L)continue;const K=KIND[WHAT.find(w=>w[0].test(n))[1]],ge=o.geometry,sheet=!ge.attributes._hd,l=L.material;let m;
  if(n.startsWith('frame')){m=patch(new THREE.MeshPhysicalMaterial({roughness:.45,metalness:0,clearcoat:1,clearcoatRoughness:.06}),n==='frame_fork',U);coats.push(m)}
  else m=new THREE.MeshPhysicalMaterial({color:K.c??l.color,metalness:l.metalness,roughness:l.roughness,...(K.p||{})});
  detail(m,K,{tD:{value:tex[K.x]},tS:{value:tex.sheet},tP:{value:tex.peel},uD:{value:new THREE.Vector4(sheet?mm/(K.tile||1):K.x==='ud'?102.4/K.tile:1,K.n,K.t,K.r)},uE:{value:new THREE.Vector4(K.e,sheet?1:0,K.peel?mm/41:0,0)}});trash.push(m);
  // world-space copy for the parts that change shape with stem length and bar width
  if(n.startsWith('ck_')){const s=ge.attributes.position,b=new Float32Array(s.count*3),w=new THREE.Vector3();for(let i=0;i<s.count;i++){w.fromBufferAttribute(s,i).applyMatrix4(o.matrixWorld);b.set([w.x,w.y,w.z],i*3)}ge.setAttribute('position',new THREE.BufferAttribute(b.slice(),3));o.userData.base=b}
  const q=new THREE.Mesh(ge,m);if(o.userData.base){q.userData.base=o.userData.base;q.frustumCulled=false;cockpit.push(q)}else{o.matrixWorld.decompose(q.position,q.quaternion,q.scale)}
  q.castShadow=L.castShadow;q.receiveShadow=L.receiveShadow;parts[n]=q;group.add(q);trash.push(ge)}
 return{parts,cockpit,coats,group,textures:tex}}

function detail(m,K,un){const prev=m.onBeforeCompile;m.defines={...m.defines,...(m.anisotropy>0?{USE_UV:''}:{})};const key=(m.customProgramCacheKey?.()||'')+'';m.customProgramCacheKey=()=>'hd2'+key+(K.peel?'p':'')+(K.disc?'d':'')+(K.g||'')+(K.a||'')+(m.isMeshPhysicalMaterial&&m.anisotropy>0?'a':'');
 m.onBeforeCompile=s=>{prev?.call(m,s);Object.assign(s.uniforms,un);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 _hd;varying vec2 vHu;varying vec2 vHd;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHu=uv;vHd=_hd.rg;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vHu,vHd;uniform sampler2D tD,tS,tP;uniform vec4 uD,uE;float gAo;vec3 gT;
vec3 lift(vec3 n,vec2 k,vec2 uv){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 s=dFdx(uv),t=dFdy(uv);vec3 p=cross(b,n),q=cross(n,a),T=p*s.x+q*t.x,B=p*s.y+q*t.y;float d=max(dot(T,T),dot(B,B));float c=d==0.?0.:inversesqrt(d);return normalize(n+(T*c*k.x-B*c*k.y)*(gl_FrontFacing?1.:-1.));}`)
  .replace('#include <emissivemap_fragment>',`{${K.disc?`vec2 pc=vHu;float pr=max(length(pc),.004),mm=max(1.,floor(6.2832*pr/1.6+.5));vec2 duv=vec2(atan(pc.y,pc.x)*.15915494*mm,pr);vec2 gx=vec2(dot(dFdx(pc),vec2(-pc.y,pc.x))/pr*.6,dot(dFdx(pc),pc)/pr),gy=vec2(dot(dFdy(pc),vec2(-pc.y,pc.x))/pr*.6,dot(dFdy(pc),pc)/pr);vec4 D=textureGrad(tD,duv,gx,gy);`:'vec4 D=texture2D(tD,vHu*uD.x);'}vec2 S=uE.y>.5?texture2D(tS,vHu).rg:vec2(vHd.g,0.);gAo=mix(1.,S.r,${(K.a||1).toFixed(2)});
   vec2 k=(D.rg*2.-1.004)*uD.y;${K.peel?'k*=(.10+1.1*metalnessFactor)*gFl;':''}${K.disc?'gT=normalize((viewMatrix*vec4(-pc.y,pc.x,0.,0.)).xyz);vec3 gR=normalize((viewMatrix*vec4(pc,0.,0.)).xyz);normal=normalize(normal+gT*k.x+gR*k.y);':'normal=lift(normal,k,vHu);'}
   diffuseColor.rgb*=${(K.g||1).toFixed(2)}*max(0.,1.+(D.a*2.-1.)*uD.z${K.peel?'*(.35+metalnessFactor*2.)':''});if(uE.y<.5)diffuseColor.rgb*=vHd.r;
   roughnessFactor=clamp(roughnessFactor+(D.b-.5)*uD.w,.06,1.);
   float ed=sst2(.45,.95,S.g)*uE.x;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*2.2+.035,ed);roughnessFactor=mix(roughnessFactor,roughnessFactor*.72,ed);
   float dirt=1.-sst2(.18,.62,gAo);diffuseColor.rgb*=1.-.22*dirt;roughnessFactor=mix(roughnessFactor,min(1.,roughnessFactor+.18),dirt);
   ${K.peel?`#ifdef USE_CLEARCOAT
   vec2 pk=(texture2D(tP,vHu*uE.z).rg*2.-1.004)*.115;clearcoatNormal=lift(clearcoatNormal,pk,vHu);
   #endif`:''}
}
#include <emissivemap_fragment>`)
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n'+(K.disc?'#ifdef USE_ANISOTROPY\nmaterial.anisotropyT=normalize(gT-normal*dot(gT,normal));material.anisotropyB=cross(normal,material.anisotropyT);\n#endif\n':'')+'#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=mix(.35,1.,sst2(.1,.6,gAo));\n#endif')
  .replace('#include <aomap_fragment>',`{float nv=saturate(dot(geometryNormal,geometryViewDir));float so=clamp(pow(nv+gAo,exp2(-16.*material.roughness-1.))-1.+gAo,0.,1.);reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=so;float dk=mix(1.,gAo,.45);reflectedLight.directDiffuse*=dk;reflectedLight.directSpecular*=dk;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=so;clearcoatSpecularDirect*=dk;
#endif
}`)
  .replace('vec3 lift(','float sst2(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}\nvec3 lift(')}}
