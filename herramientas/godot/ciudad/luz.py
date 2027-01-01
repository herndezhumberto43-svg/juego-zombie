# luz del cielo y rincones, por esquina de triángulo (Embree). Divide antes las caras grandes para que la sombra suave se note
import sys; sys.path[:0]=['/ruta/al/taller/mapa','/ruta/al/taller/mapa/libs']
from carga import *; import time,multiprocessing as mp; from modelo import puesto
t0=time.time(); d=json.load(open(D+'c_datos.json')); R=dict(np.load(D+'tri_op.npz')); R['pa']=np.arange(len(R['p'])); KS=['p','n','uv','c']
def parte(R,L): # parte por la mitad toda arista más larga que L (las caras vecinas parten igual: no quedan huecos)
    for _ in range(7):
        p=R['p']; e=np.stack([np.linalg.norm(p[:,(i+1)%3]-p[:,i],axis=1) for i in range(3)],1); m=e>L[:,None]*1.001; q=m.any(1)
        if not q.any(): break
        k=np.nonzero(q)[0]; i=e[k].argmax(1); j=(i+1)%3; h=(i+2)%3; a=np.arange(len(k)); N={}
        for s in KS: v=R[s][k]; A,B,C=v[a,i],v[a,j],v[a,h]; Mi=(A+B)/2; N[s]=np.concatenate([np.stack([A,Mi,C],1),np.stack([Mi,B,C],1)])
        L=np.concatenate([L[~q],L[k],L[k]]); R={s:np.concatenate([R[s][~q],N[s] if s in KS else np.concatenate([R[s][k]]*2)]) for s in R}
    return R
p=R['p']; tam=np.linalg.norm(p.max(1)-p.min(1),axis=1); dentro=np.array([x.startswith('dentro') for x in d['grupos']])[R['gr']]
L=np.where(np.isin(R['mat'],[37,58]),4.5,np.where(dentro,2.8,np.where(p.mean(1)[:,1]>9,7.,3.2))); print('antes',len(p)); ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1); la=np.linalg.norm(p-np.roll(p,1,axis=1),axis=2).max(1); G=(tam>1.6)&(ar/np.maximum(la,1e-6)>.55); sin=np.isin(R['mat'],[5,55,56,71,72,62,88,59]); G&=~sin; fina=(tam>=1.)&~G; A={s:v[G] for s,v in R.items()}; B={s:v[~G&~fina] for s,v in R.items()}; Z={s:v[fina] for s,v in R.items()}; A=parte(A,L[G]); print('anchas',len(A['p']),'finas',len(Z['p'])); A={s:np.concatenate([A[s],Z[s]]) for s in A}; print('partidas',len(A['p'])+len(B['p']),'%.1f'%(time.time()-t0))
# lo que tapa: toda la ciudad, los modelos puestos y el suelo
oc=[p.astype(np.float32)]+[puesto(m).astype(np.float32) for m in d['modelos'] if m[6] in('ciudad','terrain:645','drive:28') and m[0][0] in 'evco']+[puesto(m).astype(np.float32) for e in d['edificios'] for m in e['modelos']]; g=900.; oc.append(np.array([[[-g,0,-g],[-g,0,g],[g,0,g]],[[-g,0,-g],[g,0,g],[g,0,-g]]],np.float32)); O=np.concatenate(oc); print('tapan',len(O))
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
_=None
def escena(): global _; s=rs.EmbreeScene(); TriangleMesh(s,O.astype(np.float32)); _=s; return s
NR=48; H=np.random.default_rng(1); u=(np.arange(NR)+.5)/NR; fi=np.arange(NR)*2.399963; r=np.sqrt(u); HEM=np.stack([r*np.cos(fi),r*np.sin(fi),np.sqrt(1-u)],1)
def ao(a):
    P,N=a; s=_ or escena(); o=np.zeros(len(P),np.float32); B=40000
    for i in range(0,len(P),B):
        q,n=P[i:i+B],N[i:i+B]; k=len(q); t=np.where(np.abs(n[:,1:2])<.9,np.cross(n,[0,1,0]),np.cross(n,[1,0,0])); t/=np.linalg.norm(t,axis=1)[:,None]; b=np.cross(n,t); D=HEM[:,0][None,:,None]*t[:,None]+HEM[:,1][None,:,None]*b[:,None]+HEM[:,2][None,:,None]*n[:,None]
        z=s.run(np.repeat(q,NR,0).astype(np.float32),D.reshape(-1,3).astype(np.float32),query='DISTANCE'); z=z.reshape(k,NR); o[i:i+B]=np.where(z>60,1.,.30*np.clip(z/5,0,1)**.7).mean(1)
    return o
if __name__=='__main__':
    escena(); print('escena %.1f'%(time.time()-t0)); pool=mp.Pool(4)
    def corre(P,N):
        if not len(P): return np.zeros(0,np.float32)
        c=np.array_split(np.arange(len(P)),max(4,len(P)//160000)); return np.concatenate(pool.map(ao,[(P[i],N[i]) for i in c],chunksize=1))
    # piezas grandes: por esquina, juntando las que coinciden en lugar y orientación
    P=A['p'].reshape(-1,3).astype(np.float64); N=A['n'].reshape(-1,3).astype(np.float64); ce=np.repeat(A['p'].mean(1),3,0); v=ce-P; l=np.linalg.norm(v,axis=1)[:,None]; Q=P+v*np.minimum(.12,.12/np.maximum(l,1e-6))+N*.03
    kk=np.round(np.c_[P*50,N*4]).astype(np.int64); _u,inv=np.unique(kk,axis=0,return_inverse=True); inv=inv.reshape(-1); cn=np.bincount(inv); print('puntos',len(P),'distintos',len(cn),'%.1f'%(time.time()-t0))
    # hasta tres muestras por punto
    o=np.argsort(inv,kind='stable'); rk=np.empty(len(P),int); ini=np.r_[0,np.cumsum(cn)[:-1]]; rk[o]=np.arange(len(P))-ini[inv[o]]; us=rk<2; val=corre(Q[us],N[us]); su=np.bincount(inv[us],val,len(cn))/np.bincount(inv[us],minlength=len(cn)); A['ao']=su[inv].reshape(-1,3).astype(np.float32); print('grandes %.1f'%(time.time()-t0))
    # piezas chicas: una muestra por pieza (arriba de ella, mirando a todos lados)
    up,ui=np.unique(B['pz'],return_inverse=True); lo=np.full((len(up),3),1e9); hi=-lo; q=B['p'].reshape(-1,3); i3=np.repeat(ui,3); np.minimum.at(lo,i3,q); np.maximum.at(hi,i3,q); top=(lo+hi)/2; top[:,1]=hi[:,1]+.04; nn=np.tile([0.,1,0],(len(up),1)); a=corre(top,nn); me=(lo+hi)/2
    lat=np.zeros(len(up)); 
    for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)): n2=np.tile([dx,.25,dz],(len(up),1)).astype(float); n2/=np.linalg.norm(n2[0]); lat=np.maximum(lat,corre(me+np.array([dx,0,dz])*((hi-lo)/2+.03),n2))
    ny=B['n'][...,1]; alto=np.clip((B['p'][...,1]-lo[ui,1][:,None])/np.maximum(hi-lo,.05)[ui,1][:,None],0,1); B['ao']=np.where(ny>.5,np.maximum(a,.6*lat)[ui][:,None],lat[ui][:,None]*(.55+.45*alto)).astype(np.float32); B['ao'][ny<-.5]*=.5; print('chicas %.1f'%(time.time()-t0))
    R={s:np.concatenate([A[s],B[s]]) for s in A}; np.savez(D+'luz_op.npz',**R); print(len(R['p']),'ao medio',R['ao'].mean(),'%.1f s'%(time.time()-t0))
