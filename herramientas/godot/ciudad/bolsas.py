# las bolsas de basura eran bolas: se quitan de las zonas y en su lugar queda una bolsa real (Poly Haven "trashbag", CC0) en tres niveles
import sys,json; sys.path.append('/ruta/al/taller/arbol/lib')
import numpy as np, fast_simplification as fs; from PIL import Image; from scipy.spatial import cKDTree
D='/ruta/al/taller/mapa/datos/'; Z='/ruta/al/taller/mapa/zonas/'; B='/ruta/al/taller/arbol/bolsa/'; A='/ruta/al/taller/arbol/'
o=np.load(D+'tri_op.npz'); w=(o['mat']==102)&(o['gr']==json.load(open(D+'grupos.json')).index('world:833')); P=o['p'][w]; z=o['pz'][w]; u=np.unique(z); cen=np.array([P[z==k].reshape(-1,3).mean(0) for k in u]); r=np.array([np.ptp(P[z==k].reshape(-1,3),axis=0) for k in u]); print('bolsas',len(u),r.min(0),r.max(0))
I=json.load(open(Z+'indice.json')); T=cKDTree(cen); tot=0; cam=[]
for n in I:
    if n[0] not in 'gdpl': continue
    q=I[n]['d']; b=open(Z+n+'.bin','rb').read(); p=np.frombuffer(b,'<f4',q['p'][1]//4,q['p'][0]).reshape(-1,3); x=np.frombuffer(b,'<i4',q['i'][1]//4,q['i'][0]).reshape(-1,3); c=np.frombuffer(b,'<f4',q['c'][1]//4,q['c'][0]).reshape(-1,4)
    dd,i=T.query(p); osc=(np.abs(c[:,:3]-.012**.5).max(1)<.012); v=(dd<.62)&osc; m=v[x].all(1)
    if m.any(): y=x[~m]; assert q['i'][0]+q['i'][1]==len(b); b=b[:q['i'][0]]+y.astype('<i4').tobytes(); q['i'][1]=y.nbytes; I[n]['t']=len(y); tot+=m.sum(); cam.append(n); open(Z+n+'.bin','wb').write(b)
json.dump(I,open(Z+'indice.json','w')); print('quitados',tot,'de',w.sum(),'zonas',len(cam)); open(A+'bolsas_zonas.txt','w').write(','.join(cam))
rg=np.random.default_rng(9); json.dump([[float(c[0]),float(max(0,c[1]-s[1]/2)),float(c[2]),float(rg.uniform(.95,1.35)),float(rg.uniform(0,6.28))] for c,s in zip(cen,r)],open(D+'bolsas.json','w'))
g=json.load(open(B+'b.gltf')); b=open(B+'b.bin','rb').read(); q=g['meshes'][0]['primitives'][0]
def acc(i): a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; return np.frombuffer(b,t,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
p,n,uv,x=acc(q['attributes']['POSITION']),acc(q['attributes']['NORMAL']),acc(q['attributes']['TEXCOORD_0']),acc(q['indices']).reshape(-1,3).astype(np.int64); print('bolsa',len(x),p.min(0),p.max(0),g['nodes'][0]); p=p-[(p[:,0].min()+p[:,0].max())/2,p[:,1].min()+.012,(p[:,2].min()+p[:,2].max())/2]
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
_,lc=cc(coo_matrix((np.ones(len(x)*2),(np.r_[x[:,0],x[:,1]],np.r_[x[:,1],x[:,2]])),shape=(len(p),len(p))),directed=False); K=cKDTree(p); M={}
for niv,t in (('a',1500),('b',520),('c',120)):
    Q=np.round(p*5000).astype(np.int64); _,pr,inv=np.unique(Q,axis=0,return_index=True,return_inverse=True); J=inv.reshape(-1)[x]; J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])]; v,f=fs.simplify(p[pr].astype(np.float32),J.astype(np.int32),target_count=t,agg=4); ca=np.repeat(lc[K.query(v[f].mean(1))[1]],3); PP=v[f].reshape(-1,3); N=np.zeros_like(PP); U=np.zeros((len(PP),2))
    for k in np.unique(ca): s=ca==k; e=np.nonzero(lc==k)[0]; i=e[cKDTree(p[e]).query(PP[s])[1]]; U[s]=uv[i]; N[s]=n[i]
    M[niv]=[PP.astype('<f4'),N.astype('<f4'),U.astype('<f4')]; print(niv,len(f))
ix={}; bb=b''
for k,v in M.items(): ix[k]=[[len(bb)+sum(y.nbytes for y in v[:i]),y.shape[0]] for i,y in enumerate(v)]; bb+=b''.join(y.tobytes() for y in v)
open(A+'bolsa.bin','wb').write(bb); json.dump(ix,open(A+'bolsa.json','w')); G='/ruta/al/taller/app48/tex/'
for a,s in (('diff','c'),('nor_gl','n'),('arm','o')): Image.open(B+a+'.jpg').convert('RGB').resize((512,512),Image.LANCZOS).save(G+f'bolsa_{s}.webp',quality=90)
