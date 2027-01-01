# mapas vistos desde arriba: alturas, sombra larga de los edificios por hora del sol y rincones del piso
import sys; sys.path[:0]=['/ruta/al/taller/mapa','/ruta/al/taller/mapa/libs']
from carga import *; import time,multiprocessing as mp; from modelo import puesto; from PIL import Image; from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc, zoom
T='/ruta/al/taller/app48/'; t0=time.time(); N=2048; E=384. # de -384 a 384 m: 0.375 m por punto
d=json.load(open(D+'c_datos.json')); R=dict(np.load(D+'tri_op.npz')); p=R['p']; tam=np.linalg.norm(p.max(1)-p.min(1),axis=1)
GR=('v','c','e'); ok=[m for m in d['modelos'] if m[6] in('ciudad','terrain:645','drive:28')]
import luz_escena as LE
def arbol(t): # copa de los árboles como bola aplastada
    x,z,s=t; a=np.linspace(0,2*np.pi,9)[:-1]; o=[]; 
    for r0,y0,r1,y1 in ((2.1,3.4,2.9,5.2),(2.9,5.2,1.7,7.4)):
        for i in range(8): b,c=a[i],a[(i+1)%8]; A,B,C,Dd=[[x+r0*s*np.cos(b),y0*s,z+r0*s*np.sin(b)],[x+r0*s*np.cos(c),y0*s,z+r0*s*np.sin(c)],[x+r1*s*np.cos(c),y1*s,z+r1*s*np.sin(c)],[x+r1*s*np.cos(b),y1*s,z+r1*s*np.sin(b)]]; o+=[[A,B,C],[A,C,Dd]]
    for i in range(8): b,c=a[i],a[(i+1)%8]; o.append([[x,7.6*s,z],[x+1.7*s*np.cos(b),7.4*s,z+1.7*s*np.sin(b)],[x+1.7*s*np.cos(c),7.4*s,z+1.7*s*np.sin(c)]])
    return np.array(o,np.float32)
grande=tam>1.2; grande&=~np.isin(R['mat'],[88,107,62,20,42]) # postes, antenas y muebles no hacen sombra larga
arb=np.concatenate([arbol(t) for t in d['arboles']])
alto=np.concatenate([p[grande].astype(np.float32)]+[puesto(m).astype(np.float32) for m in ok if m[0][0]=='e']+[arb])
casas=np.concatenate([p.astype(np.float32)]+[puesto(m).astype(np.float32) for m in ok if m[0][0]=='e']+[arb])
todo=np.concatenate([p.astype(np.float32)]+[puesto(m).astype(np.float32) for m in ok if m[0][0] in 'evco']+[arb])
g=(np.arange(N)+.5)/N*2*E-E; X,Z=np.meshgrid(g,g)
def rayos(T_,Q,DI): s=LE.nueva(T_); return s.run(Q.astype(np.float32),DI.astype(np.float32),query='DISTANCE')
def alturas(a):
    T_,i=a; s=LE.nueva(T_); k=np.array_split(np.arange(N),4)[i]; Q=np.stack([X[k].ravel(),np.full(len(k)*N,120.),Z[k].ravel()],1); z=s.run(Q.astype(np.float32),np.tile([0,-1,0],(len(Q),1)).astype(np.float32),query='DISTANCE'); return np.where(z>1e5,0,np.maximum(0,120-z)).reshape(len(k),N)
NR=40; u=(np.arange(NR)+.5)/NR; fi=np.arange(NR)*2.399963; r=np.sqrt(u); HEM=np.stack([r*np.cos(fi),np.sqrt(1-u),r*np.sin(fi)],1).astype(np.float32)
def cielo(a): # cuánto cielo ve el piso (con todo) o el aire a un metro (solo casas y árboles, para lo que se mueve)
    i,q,y,K=a; s=LE.nueva(todo if q else casas); k=np.array_split(np.arange(K),16)[i]; g=(np.arange(K)+.5)/K*2*E-E; o=[]
    for f in np.array_split(k,8): X2,Z2=np.meshgrid(g,g[f]); Q=np.stack([X2.ravel(),np.full(X2.size,y),Z2.ravel()],1).astype(np.float32); z=s.run(np.repeat(Q,NR,0),np.tile(HEM,(len(Q),1)),query='DISTANCE').reshape(-1,NR); o.append(np.where(z>60,1.,.3*np.clip(z/5,0,1)**.7).mean(1).reshape(len(f),K))
    return np.concatenate(o)
def sombra(H,az,el): # altura hasta donde llega la sombra en cada punto: se dobla la distancia en cada paso
    px=N/(2*E); dx,dz=np.cos(az),np.sin(az); S=H.copy(); paso=1.; yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
    while paso<210: s2=mc(S,[yy+dz*paso*.8*px/1.,xx+dx*paso*.8*px/1.],order=1,mode='constant')-paso*.8*np.tan(el); S=np.maximum(S,s2); paso*=1.8
    return S
if __name__=='__main__':
    pool=mp.Pool(4); H=np.concatenate(pool.map(alturas,[(alto,i) for i in range(4)])).astype(np.float32); print('alturas',H.max(),'%.1f'%(time.time()-t0))
    C=np.concatenate(pool.map(cielo,[(i,1,.22,2048) for i in range(16)],chunksize=1)); print('piso',C.mean(),'%.1f'%(time.time()-t0)); A=np.concatenate(pool.map(cielo,[(i,0,1.,1024) for i in range(16)],chunksize=1)); print('aire',A.mean(),'%.1f'%(time.time()-t0)); np.savez(D+'arriba.npz',H=H,C=C,A=A)
