# casas, granjas y pueblos del campo: cielo visible en cada esquina (Embree) y mapas de sombra, cielo y techo de cada cuadro
import sys; sys.path[:0]=['/ruta/al/taller/mapa','/ruta/al/taller/mapa/libs']
from carga import *; import time,multiprocessing as mp,io; from modelo import puesto; from PIL import Image; from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
t0=time.time(); CU=160.; MI=3200.; KS=['p','n','uv','c']; TG=np.tan(np.radians(28.)); DI=np.array([.42262,-.90631])
d=json.load(open(D+'k0_datos.json')); H5=np.fromfile('/ruta/al/taller/app48/campo/alturas5.dat',np.float16).reshape(1281,1281).astype(np.float64)
alto=lambda x,z:mc(H5,[(np.asarray(z)+MI)/5,(np.asarray(x)+MI)/5],order=1,mode='nearest')
def parte(R,L):
    for _ in range(9):
        p=R['p']; e=np.stack([np.linalg.norm(p[:,(i+1)%3]-p[:,i],axis=1) for i in range(3)],1); m=e>L[:,None]*1.001; q=m.any(1)
        if not q.any(): break
        k=np.nonzero(q)[0]; i=e[k].argmax(1); j=(i+1)%3; h=(i+2)%3; a=np.arange(len(k)); N={}
        for s in KS: v=R[s][k]; A,B,C=v[a,i],v[a,j],v[a,h]; Mi=(A+B)/2; N[s]=np.concatenate([np.stack([A,Mi,C],1),np.stack([Mi,B,C],1)])
        L=np.concatenate([L[~q],L[k],L[k]]); R={s:np.concatenate([R[s][~q],N[s] if s in KS else np.concatenate([R[s][k]]*2)]) for s in R}
    return R
cel=lambda p:(np.floor((p[:,2]+MI)/CU)*40+np.floor((p[:,0]+MI)/CU)).astype(int)
def escena_lugares():
    R=dict(np.load(D+'k_tri_op.npz')); L=[R['p'].astype(np.float32)]+[puesto((m[0],m[1],m[2])).astype(np.float32) for c in d['cuadros'] for m in c['md'] if m[0][0] in 'evco' or m[0] in('n09','n10')]; U=np.unique(np.concatenate([cel(x.mean(1)) for x in L]))
    q=np.arange(0,161,5.); x,z=np.meshgrid(q,q); i=np.arange(32*33).reshape(32,33)[:,:-1].ravel(); I=np.concatenate([np.stack([i,i+33,i+34],1),np.stack([i,i+34,i+1],1)])
    for c in U: X=x+c%40*CU-MI; Z=z+c//40*CU-MI; L.append(np.stack([X,alto(X,Z),Z],-1).reshape(-1,3)[I].astype(np.float32))
    return np.concatenate(L),U
LEJ=None; cod=lambda q:1-np.where(q<80,.9*np.sqrt(np.clip(q,0,80)/80),.9+np.clip(q-80,0,200)/2000) # altura de la sombra: fina hasta 80 m y gruesa hasta 280
_=None
def escena():
    global _
    if _ is None: O=np.load(D+'k_tapa.npy'); s=rs.EmbreeScene(); TriangleMesh(s,O); _=(s,O)
    return _[0]
NR=48; u=(np.arange(NR)+.5)/NR; fi=np.arange(NR)*2.399963; r=np.sqrt(u); HEM=np.stack([r*np.cos(fi),r*np.sin(fi),np.sqrt(1-u)],1)
def ao(a):
    P,N=a; s=escena(); o=np.zeros(len(P),np.float32); B=40000
    for i in range(0,len(P),B):
        q,n=P[i:i+B],N[i:i+B]; k=len(q); t=np.where(np.abs(n[:,1:2])<.9,np.cross(n,[0,1,0]),np.cross(n,[1,0,0])); t/=np.linalg.norm(t,axis=1)[:,None]; b=np.cross(n,t); W=HEM[:,0][None,:,None]*t[:,None]+HEM[:,1][None,:,None]*b[:,None]+HEM[:,2][None,:,None]*n[:,None]
        z=s.run(np.repeat(q,NR,0).astype(np.float32),W.reshape(-1,3).astype(np.float32),query='DISTANCE').reshape(k,NR); o[i:i+B]=np.where(z>60,1.,.30*np.clip(z/5,0,1)**.7).mean(1)
    return o
def rayos(P,w): s=escena(); return s.run(P.astype(np.float32),np.broadcast_to(np.array(w,np.float32),P.shape).astype(np.float32).copy(),query='DISTANCE')
def base(X,Z,h): # donde se pisa: encima de losas y pisos bajos si cabe una persona parada; debajo de un carro sigue siendo la tierra
    P=np.stack([X.ravel(),h.ravel()+.95,Z.ravel()],1); d=.95-rayos(P,(0,-1,0)); d=np.where((d>.04)&(d<.9),d,0); P[:,1]=h.ravel()+d+.1; u=rayos(P,(0,1,0)); return h+np.where(u>1.85,d,0).reshape(h.shape)
def mapa(c): # cuadro de 160 m a medio metro: sombra, cielo y techo
    px=.5; n=320; x0=c%40*CU-MI; z0=c//40*CU-MI; M=70; g=np.arange(-M*2,n+M*2)*px+px/2; X,Z=np.meshgrid(x0+g,z0+g); h=alto(X,Z); P=np.stack([X.ravel(),np.full(X.size,300.),Z.ravel()],1); H=300-rayos(P,(0,-1,0)).reshape(X.shape); H=np.where((H<h-5)|(H>290),h,H); H=np.maximum(H,h)
    if (H-h)[2*M:-2*M,2*M:-2*M].max()<.35: return c,None
    S=H-h; S[S<.18]=0; s=S.copy()
    for t in np.arange(px,62,px): # el sol entra por DI: lo que está hacia el sol tapa hasta su altura menos lo que baja el rayo
        i,j=int(round(DI[1]*t/px)),int(round(DI[0]*t/px)); q=np.zeros_like(s); a0,a1=max(0,-i),min(len(s),len(s)-i); b0,b1=max(0,-j),min(len(s),len(s)-j); q[a0:a1,b0:b1]=(H-t*TG)[a0+i:a1+i,b0+j:b1+j]; q=np.where(q-h>.05,q-h,0); s=np.maximum(s,np.where(S.max()>0,q,0))
    k=slice(2*M,2*M+n); s=s[k,k]; h=h[k,k]; X=X[k,k]; Z=Z[k,k]
    if LEJ is not None: f=mc(LEJ[0],[(Z-LEJ[2])/LEJ[3]-.5,(X-LEJ[1])/LEJ[3]-.5],order=1,mode='nearest')-h; s=np.maximum(s,np.where(f>.05,f,0))
    # los cerros ya están en el mapa grande: solo cuenta la sombra de cosas
    hs=alto(X[...,None]+DI[0]*np.arange(5,62,5.),Z[...,None]+DI[1]*np.arange(5,62,5.))-np.arange(5,62,5.)*TG-h[...,None]; s=np.where(s<=hs.max(-1)+.1,0,s)
    b=base(X,Z,h); Q=np.stack([X.ravel(),b.ravel()+.25,Z.ravel()],1); te=rayos(Q,(0,1,0)).reshape(n,n)+.25; te=np.where(te>70,0,te+b-h)
    X2,Z2=np.meshgrid(x0+np.arange(0,160.1,1.),z0+np.arange(0,160.1,1.)); P2=np.stack([X2.ravel(),base(X2,Z2,alto(X2,Z2)).ravel()+.12,Z2.ravel()],1); a=ao((P2,np.tile([0.,1,0],(len(P2),1)))).reshape(161,161); y=(np.arange(n)+.5)/2; a=mc(a,np.meshgrid(y,y,indexing='ij'),order=1)
    a=np.clip(a*1.06,0,1); v=lambda q:1-np.sqrt(np.clip(q,0,80)/80); s=gf(s,.5); o=(np.dstack([cod(s),a,v(te)])*255).round().astype(np.uint8); e=6
    return c,o
if __name__=='__main__':
    O,U=escena_lugares(); np.save(D+'k_tapa.npy',O); print('tapan',len(O),'cuadros',len(U),'%.1f'%(time.time()-t0)); del O
    R=dict(np.load(D+'k_tri_op.npz')); R['pa']=np.arange(len(R['p'])); p=R['p'].astype(np.float64); tam=np.linalg.norm(p.max(1)-p.min(1),axis=1); ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1); la=np.linalg.norm(p-np.roll(p,1,axis=1),axis=2).max(1); pista=np.isin(R['mat'],[74])
    G=(tam>1.6)&(ar/np.maximum(la,1e-6)>.55)&~np.isin(R['mat'],[3,61,24,18,127]); L=np.where(pista,20.,3.2); fina=(tam>=1.)&~G; A=parte({s:v[G] for s,v in R.items()},L[G]); B={s:v[~G&~fina] for s,v in R.items()}; Z={s:v[fina] for s,v in R.items()}; A={s:np.concatenate([A[s],Z[s]]) for s in A}; print('partidas',len(A['p']),'chicas',len(B['p']),'%.1f'%(time.time()-t0))
    pool=mp.Pool(4)
    def corre(P,N): c=np.array_split(np.arange(len(P)),max(4,len(P)//60000)); return np.concatenate(pool.map(ao,[(P[i],N[i]) for i in c],chunksize=1))
    P=A['p'].reshape(-1,3).astype(np.float64); N=A['n'].reshape(-1,3).astype(np.float64); ce=np.repeat(A['p'].astype(np.float64).mean(1),3,0); v=ce-P; l=np.linalg.norm(v,axis=1)[:,None]; Q=P+v*np.minimum(.12,.12/np.maximum(l,1e-6))+N*.03
    kk=np.round(np.c_[P*50,N*4]).astype(np.int64); _u,inv=np.unique(kk,axis=0,return_inverse=True); inv=inv.reshape(-1); cn=np.bincount(inv); o=np.argsort(inv,kind='stable'); rk=np.empty(len(P),int); ini=np.r_[0,np.cumsum(cn)[:-1]]; rk[o]=np.arange(len(P))-ini[inv[o]]; us=rk<2; print('puntos',us.sum()); val=corre(Q[us],N[us]); A['ao']=(np.bincount(inv[us],val,len(cn))/np.bincount(inv[us],minlength=len(cn)))[inv].reshape(-1,3).astype(np.float32); print('grandes %.1f'%(time.time()-t0))
    up,ui=np.unique(B['pz'],return_inverse=True); lo=np.full((len(up),3),1e9); hi=-lo; q=B['p'].reshape(-1,3); i3=np.repeat(ui,3); np.minimum.at(lo,i3,q); np.maximum.at(hi,i3,q); top=(lo+hi)/2; top[:,1]=hi[:,1]+.04; a=corre(top,np.tile([0.,1,0],(len(up),1))); me=(lo+hi)/2; lat=np.zeros(len(up))
    for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)): n2=np.tile([dx,.25,dz],(len(up),1)).astype(float); n2/=np.linalg.norm(n2[0]); lat=np.maximum(lat,corre(me+np.array([dx,0,dz])*((hi-lo)/2+.03),n2))
    ny=B['n'][...,1]; h=np.clip((B['p'][...,1]-lo[ui,1][:,None])/np.maximum(hi-lo,.05)[ui,1][:,None],0,1); B['ao']=np.where(ny>.5,np.maximum(a,.6*lat)[ui][:,None],lat[ui][:,None]*(.55+.45*h)).astype(np.float32); B['ao'][ny<-.5]*=.5
    R={s:np.concatenate([A[s],B[s]]) for s in A}; np.savez(D+'k_luz_op.npz',**R); print(len(R['p']),'cielo medio',R['ao'].mean(),'%.1f s'%(time.time()-t0))
    M={c:o for c,o in pool.imap_unordered(mapa,[int(c) for c in U],chunksize=2) if o is not None}; np.savez_compressed(D+'k_mapas.npz',**{str(c):o for c,o in M.items()}); print('mapas',len(M),'%.1f s'%(time.time()-t0))
