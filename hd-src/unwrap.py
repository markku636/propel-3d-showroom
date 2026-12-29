# UVs for the high-detail mesh. Turned and long parts get exact UVs that follow the part (tyre, rim, brushed metal, chain, bars); everything else is cut into flat pieces by xatlas and packed into one sheet.
import json,struct,numpy as np,xatlas,time,sys
b=open('/root/work/bike/raw-hd.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
G=json.load(open('/root/work/bike/geom.json'));RX,RY,FX,FY=G['rx'],G['ry'],G['fx'],G['fy']
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0);w=np.dtype(t).itemsize*c
    if s and s!=w:return np.stack([np.frombuffer(B,t,c,o+k*s) for k in range(a['count'])])
    return np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
P={}
for nd in J['nodes']:
    if 'mesh' not in nd:continue
    pr=J['meshes'][nd['mesh']]['primitives'][0];nm=J['materials'][pr['material']]['name']
    if nm.startswith('logo_'):continue
    assert 'translation' not in nd and 'matrix' not in nd and 'rotation' not in nd,nd
    at=pr['attributes'];P[nm]=dict(p=acc(at['POSITION']).astype(np.float32),n=acc(at['NORMAL']).astype(np.float32),c=acc(at['COLOR_0'])[:,0].astype(np.float32) if 'COLOR_0' in at else None,i=acc(pr['indices']).reshape(-1,3).astype(np.uint32))
print(len(P),'parts',sum(len(q['i']) for q in P.values()),'tris')
import re
KIND=[('tyre','ring'),('rim_','ring'),('rotor','disc'),('cas_','disc'),('casd_','disc'),('casl_','disc'),('rings_','disc'),('ringm_','disc'),('ringx_','disc'),('pul_','disc'),('chain_','flat'),('spoke_','flat'),('nip_','flat'),('crankm_','disc'),('crank_','arm'),('ck_carbon','barz'),('postc_pro','post'),('rail_','flat'),('ck_seam','flat'),('ck_tape','wrap')]
kind=lambda k:next((v for a,v in KIND if k.startswith(a)),'atlas')
def split(q,uv,period):   # triangles that cross the start of a turn get their own vertices one turn further on
    i=q['i'].copy();u=uv[:,0][i];lo=u.min(1);hi=u.max(1);bad=np.where(hi-lo>period/2)[0]
    if not len(bad):q['uv']=uv.astype(np.float32);return
    mx=hi[bad][:,None];m=(mx-u[bad])>period/2;src=i[bad][m];un,inv=np.unique(src,return_inverse=True);base=len(q['p']);sub=i[bad];sub[m]=base+inv;i[bad]=sub
    for k in('p','n','c'):
        if q[k] is not None:q[k]=np.concatenate([q[k],q[k][un]])
    e=uv[un].copy();e[:,0]+=period;q['uv']=np.concatenate([uv,e]).astype(np.float32);q['i']=i
def faces(q,uvs,pick):   # one flat projection per triangle: corners shared by two projections are doubled, so no triangle is smeared between them
    N=q['n'][q['i']].sum(1);N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None];lab=pick(N).astype(np.int64);n=len(q['p']);key=(q['i'].astype(np.int64)+n*lab[:,None]).ravel();un,inv=np.unique(key,return_inverse=True);src=un%n;w=un//n
    q['i']=inv.reshape(-1,3).astype(np.uint32);q['uv']=np.stack(uvs)[w,src].astype(np.float32)
    for k in('p','n','c'):
        if q[k] is not None:q[k]=q[k][src]
for k,q in P.items():   # turn round the few triangles that ended up inside out, and close the hair-wide gap where the seat mast meets the frame
    p=q['p'];f=q['i'];c=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);bad=(c*q['n'][f].sum(1)).sum(1)<0;q['i']=f.copy();q['i'][bad]=f[bad][:,::-1]
    if k in('frame_sl','frame_pro'):
        _,ix,w=np.unique(np.round(p,3),axis=0,return_index=True,return_inverse=True);w=w.ravel();g=w[q['i']];e=np.sort(np.concatenate([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]),1);u,cn=np.unique(e,axis=0,return_counts=True);m=np.isin(w,np.unique(u[cn==1]));q['p']=p.copy();q['p'][m]+=np.float32([.284*1.4,-.959*1.4,0])-q['n'][m]*.03;print(k,'edge points moved',m.sum())
AT=[]
for k,q in P.items():
    t=kind(k);p=q['p'];nn=q['n'];x,y,z=p.T
    if t=='atlas':AT.append(k);continue
    rear=np.hypot(x-RX,y-RY)<np.hypot(x-FX,y-FY) if k.startswith(('tyre','rim_','rotor')) else np.ones(len(p),bool)
    cx,cy=(np.where(rear,RX,FX),np.where(rear,RY,FY)) if k.startswith(('tyre','rim_','rotor','cas')) else (0,0)
    if k.startswith('pul_'):
        c=np.array([[RX+24,RY-66],[RX+4,RY-137]]);w=np.argmin([np.hypot(x-a,y-b2) for a,b2 in c],0);cx,cy=c[w].T
    a=np.arctan2(y-cy,x-cx)/(2*np.pi)%1;r=np.hypot(x-cx,y-cy)
    if t=='ring':
        if k=='tyre':v=np.arctan2(z,r-325)*13.95/62.6+.5;split(q,np.stack([a*-8,v],1),8)
        else:
            H=float(k[4:]);prof=np.hypot(r-300,0)*np.sign(300-r)+0;v=np.where(np.abs(nn[:,2])>.5,(r)/102.4,(r)/102.4+z/102.4);split(q,np.stack([a*18,v*1.],1),18)
    elif t=='disc':
        q['uv']=(np.stack([x-cx,y-cy],1)/100).astype(np.float32)   # the page turns these into angle and radius, so big flat triangles stay exact
    elif t=='flat':
        faces(q,[np.stack([z,y],1)/100,np.stack([x,z],1)/100,np.stack([x,y],1)/100],lambda N:np.argmax(np.abs(N),1))
    elif t=='wrap':   # bar tape: once round the bar is one repeat, the same scale along it
        T=G['tape'];C=np.array(T['C']);L=np.array(T['l']);Fr=np.array(T['F']);pp=np.stack([x,y,np.abs(z)],1);best=np.full(len(p),1e9);U=np.zeros((len(p),2))
        for i in range(len(C)-1):
            d=C[i+1]-C[i];tt=np.clip(((pp-C[i])@d)/(d@d),0,1);w=pp-C[i]-tt[:,None]*d;q2=(w*w).sum(1);m=q2<best;best[m]=q2[m];n0=Fr[i][0]*(1-tt[:,None])+Fr[i+1][0]*tt[:,None];b0=Fr[i][1]*(1-tt[:,None])+Fr[i+1][1]*tt[:,None]
            U[m,0]=(np.arctan2((w*b0).sum(1),(w*n0).sum(1))/(2*np.pi)%1)[m];U[m,1]=((L[i]+tt*(L[i+1]-L[i]))/88.6)[m]
        split(q,U,1)
    elif t=='arm':
        s=np.where(z>0,1,-1);faces(q,[np.stack([x*s,y*s],1)/102.4,np.stack([x*s,(20+np.abs(np.abs(z)-60))*s],1)/102.4],lambda N:np.abs(N[:,2])<=.55)
    elif t=='barz':
        faces(q,[np.stack([z,x],1)/102.4,np.stack([z,y+30],1)/102.4],lambda N:np.abs(N[:,1])<=.55)
    elif t=='post':
        u=x*-.284+y*.959;v=x*.959+y*.284;faces(q,[np.stack([u,v],1)/64,np.stack([u,z],1)/64],lambda N:np.abs(N[:,2])<=.6)
t0=time.time();A=xatlas.Atlas()
for k in AT:A.add_mesh(P[k]['p'],P[k]['i'],P[k]['n'])
co=xatlas.ChartOptions();co.max_iterations=1;co.max_cost=3.0;po=xatlas.PackOptions();po.resolution=4096;po.padding=6;po.bilinear=True;po.create_image=False;po.bruteForce=False
A.generate(co,po);print('atlas',A.width,A.height,'charts',A.chart_count,'sheets',A.atlas_count,'px per mm',A.texels_per_unit,round(time.time()-t0),'s','use',A.get_utilization(0))
for j,k in enumerate(AT):
    vm,ix,uv=A[j];q=P[k];q['p']=q['p'][vm];q['n']=q['n'][vm];q['c']=None if q['c'] is None else q['c'][vm];q['uv']=uv.astype(np.float32);q['i']=ix.astype(np.uint32)
META=dict(w=A.width,h=A.height,ppmm=float(A.texels_per_unit),atlas=AT)
with open('/root/work/bike/hd/mesh.bin','wb') as f:
    hdr=[];o=0;blobs=[]
    for k,q in P.items():
        c=q['c'] if q['c'] is not None else np.full(len(q['p']),255,np.float32);c=c/255 if c.max()>1.5 else c
        v=np.concatenate([q['p'],q['n'],q['uv'],c[:,None]],1).astype(np.float32);hdr.append((k,int(k in AT),len(v),len(q['i']),q['c'] is not None));blobs+=[v.tobytes(),q['i'].tobytes()]
    META['parts']=hdr;json.dump(META,open('/root/work/bike/hd/mesh.json','w'))
    for x in blobs:f.write(x)
open('/root/work/bike/hd/mesh.txt','w').write(f"{A.width} {A.height} {len(hdr)}\n"+''.join(f"{k} {a} {v} {i}\n" for k,a,v,i,_ in hdr))
