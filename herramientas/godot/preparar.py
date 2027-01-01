# modelos planos -> geometria lista para Godot (json + bin) y texturas sueltas
import json,struct,sys,os,io
import numpy as np
from PIL import Image
G='/ruta/al/taller/'; P=G+'plano/'; T=G+'app/tex/'; O=G+'taller/geo/'; os.makedirs(O,exist_ok=True)
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=np.dtype(CT[a['componentType']]); c=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or t.itemsize*c
        r=np.ndarray((a['count'],c),t,s.b,o,(st,t.itemsize)).copy()
        if a.get('normalized'): r=r.astype(np.float32)/np.iinfo(t).max
        return r
    def img(s,i):
        m=s.j['images'][s.j['textures'][i]['source']]; v=s.j['bufferViews'][m['bufferView']]; return m.get('name','t'),Image.open(io.BytesIO(s.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))
def tang(p,n,uv,f):
    a,b,c=f[:,0],f[:,1],f[:,2]; e1,e2=p[b]-p[a],p[c]-p[a]; d1,d2=uv[b]-uv[a],uv[c]-uv[a]; r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; k=np.where(np.abs(r)<1e-12,0,1/np.where(np.abs(r)<1e-12,1,r))[:,None]
    t=(e1*d2[:,1:]-e2*d1[:,1:])*k; bt=(e2*d1[:,:1]-e1*d2[:,:1])*k; A=np.zeros_like(p); B=np.zeros_like(p); ar=np.linalg.norm(np.cross(e1,e2),axis=1)[:,None]; nt=lambda x:x/np.maximum(np.linalg.norm(x,axis=1),1e-20)[:,None]*ar
    for i in (a,b,c): np.add.at(A,i,nt(t)); np.add.at(B,i,nt(bt))
    A-=n*(A*n).sum(1)[:,None]; l=np.linalg.norm(A,axis=1); mal=l<1e-9; A=A/np.maximum(l,1e-20)[:,None]; A[mal]=nt2(np.cross(n[mal],[0,1,.01])); w=np.where((np.cross(n,A)*-B).sum(1)<0,-1,1); return np.c_[A,w].astype(np.float32)
def nt2(x): return x/np.maximum(np.linalg.norm(x,axis=-1),1e-9)[...,None]
def textura(nom,im,lado,norm=False):
    k=min(1,lado/max(im.size)); w,h=[max(4,round(x*k/4)*4) for x in im.size]
    if (w,h)!=im.size: im=im.resize((w,h),Image.LANCZOS)
    al=im.mode=='RGBA' and np.asarray(im)[...,3].min()<250; im=im.convert('RGBA' if al else 'RGB'); f=nom+('.webp' if not norm else '.jpg')
    if norm: im.convert('RGB').save(T+f,quality=93,subsampling=0)
    else: im.save(T+f,quality=92,method=5)
    return f
def saca(mid,pref=('S0','C0','G0'),paint=None,lc=2048,ln=1024,lo=1024,sal=None,filtro=None,limpia=True):
    g=Glb(P+mid+'.glb'); sal=sal or mid; sup=[]; bin=b''; tex={}
    def tx(i,lado,norm=False):
        n,im=g.img(i); k=f'{mid}_{n}'
        if k not in tex: tex[k]=textura(k,im,lado,norm)
        return tex[k]
    for nd in g.j['nodes']:
        if 'mesh' not in nd or (nd['name'][:2] not in pref and nd['name'] not in pref): continue
        tr=np.array(nd.get('translation',[0,0,0]),np.float32); sc=np.array(nd.get('scale',[1,1,1]),np.float32); assert 'rotation' not in nd or abs(nd['rotation'][3])>.9999,(mid,nd)
        for pr in g.j['meshes'][nd['mesh']]['primitives']:
            A=pr['attributes']; p=g.acc(A['POSITION']).astype(np.float32)*sc+tr; n=nt2(g.acc(A['NORMAL']).astype(np.float32)/sc).astype(np.float32); uv=g.acc(A['TEXCOORD_0']).astype(np.float32); f=g.acc(pr['indices']).reshape(-1,3).astype(np.int32); m=g.j['materials'][pr['material']]; mr=m.get('pbrMetallicRoughness',{})
            tt=m.get('pbrMetallicRoughness',{}).get('baseColorTexture',{}).get('extensions',{}).get('KHR_texture_transform')
            if tt: uv=uv*np.array(tt.get('scale',[1,1]),np.float32)+np.array(tt.get('offset',[0,0]),np.float32)
            t=tang(p,n,uv,f); arr={'p':p,'n':n,'t':t,'uv':uv}
            if paint is not None and '_PAINT' in A: k=g.acc(A['_PAINT']).astype(np.float32)[:,:1]; k=k/255 if k.max()>1.01 else k; arr['c']=np.c_[1+(np.array(paint,np.float32)-1)*k,np.ones(len(p),np.float32)].astype(np.float32)
            if filtro=='mascara' and '_PAINT' in A: k=g.acc(A['_PAINT']).astype(np.float32)[:,:1]; k=k/255 if k.max()>1.01 else k; arr['c']=np.c_[k,k,k,np.ones(len(p),np.float32)].astype(np.float32)
            if 'JOINTS_0' in A: w=g.acc(A['WEIGHTS_0']).astype(np.float32); w/=w.sum(1)[:,None]; wi=np.round(w*255).astype(np.int32); wi[np.arange(len(wi)),wi.argmax(1)]+=255-wi.sum(1); arr['j']=g.acc(A['JOINTS_0']).astype(np.uint8); arr['w']=wi.astype(np.uint8)
            arr['i']=f[:,[0,2,1]].astype(np.int32); M={'nombre':m.get('name','m'),'rug':mr.get('roughnessFactor',1),'met':mr.get('metallicFactor',1),'alfa':m.get('alphaMode','OPAQUE'),'corte':m.get('alphaCutoff',.5),'doble':m.get('doubleSided',False),'color':mr.get('baseColorFactor',[1,1,1,1]),'emi':m.get('emissiveFactor',[0,0,0])}
            if 'baseColorTexture' in mr: M['c']=tx(mr['baseColorTexture']['index'],lc)
            if 'normalTexture' in m: M['n']=tx(m['normalTexture']['index'],ln,True); M['ne']=m['normalTexture'].get('scale',1)
            if 'metallicRoughnessTexture' in mr: M['o']=tx(mr['metallicRoughnessTexture']['index'],lo)
            d={}
            for k,v in arr.items(): d[k]=[len(bin),v.nbytes]; bin+=v.tobytes()
            sup.append({'nodo':nd['name'],'mat':M,'datos':d,'vert':len(p),'tri':len(f)})
    json.dump({'sup':sup},open(O+sal+'.json','w')); open(O+sal+'.bin','wb').write(bin); print(sal,[(s['nodo'],s['tri'],s['mat']['alfa']) for s in sup],list(tex.values()),flush=True); return g
if __name__=='__main__':
    q=sys.argv[1]
    if q=='e':
        for e in 'e01 e02 e03 e04 e05 e06 e10 e14 e19 e22 e24'.split(): saca(e,lc=1024 if e!='e02' else 1024,ln=1024,lo=512)
    if q=='v':
        for v,c in dict(v01=[.34,.045,.035],v02=[.11,.17,.24],v03=[.52,.44,.31],v04=None,v08=[.10,.15,.09]).items(): saca(v,paint=c)
    if q=='v2':
        for v,c in dict(v10=[.42,.43,.44],v11=None,v12=[.30,.31,.30],v17=None,v21=None).items(): saca(v,paint=c)
    if q=='o':
        for o in 'o04 o08 o31 o32 o33 o34 o35 o36 n04 n07 n11'.split(): saca(o,lc=1024,ln=512,lo=512)
    if q=='p':
        saca('p_m',pref=('S0','C0'),lc=3072,ln=2048,lo=512); saca('w_ak',lc=1024,ln=1024,lo=512)
        for z in '123457': saca('p_z'+z,pref=('S0','C0'),lc=2048,ln=1024,lo=512)
    if q=='t':
        for f in ('t_suelo','t_muros'):
            g=Glb(P+f+'.glb')
            for m in g.j['materials']:
                for k,i in (('c',m['pbrMetallicRoughness']['baseColorTexture']['index']),('n',m['normalTexture']['index'])): print(textura(f"s_{m['name']}_{k}",g.img(i)[1],1024,k=='n'))
