# junta los dibujos de sombra de cada cuadro del campo en un solo archivo y los pasa también al mapa grande
# cada dibujo son tres hojas en gris, una sobre otra: altura de la sombra, cielo y techo
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import numpy as np, io, os, json, time; from PIL import Image; from concurrent.futures import ProcessPoolExecutor as E
D='/ruta/al/taller/mapa/datos/'; C='/ruta/al/taller/app48/campo/'; t0=time.time()
Z=np.load(D+'k_mapas.npz'); NM=set(np.load(D+'n_mapas.npz').files); ks=sorted(set(Z.files)|NM,key=int); I=json.load(open('/ruta/al/taller/mapa/zonas_campo/indice.json')); con={int(k.split('_')[2])*40+int(k.split('_')[1]) for k in I if k[0]=='l'}
CU=json.load(open(D+'k_sitios.json'))['cuartos']; H=np.fromfile(D+'k_alto0.bin',np.float32).reshape(2561,2561)
def alto(x,z): a=np.clip((np.asarray(x)+3200)/2.5,0,2559.99); b=np.clip((np.asarray(z)+3200)/2.5,0,2559.99); i=a.astype(int); k=b.astype(int); f=a-i; g=b-k; return (H[k,i]*(1-f)+H[k,i+1]*f)*(1-g)+(H[k+1,i]*(1-f)+H[k+1,i+1]*f)*g
_z={}
def uno(k):
    Z=_z.setdefault(os.getpid(),None) or _z.__setitem__(os.getpid(),(np.load(D+'k_mapas.npz'),np.load(D+'n_mapas.npz'))) or _z[os.getpid()]; a=Z[int(k in NM)][k].copy()
    if k not in NM: a[...,0]=255-np.round((255-a[...,0].astype(float))*.9) # la nueva cuenta deja lugar para sombras de torres: hasta 80 m ocupa el 90 %
    f0=a.copy(); b=io.BytesIO(); casa=int(k) in con
    for c in CU: # dentro de los cuartos: la luz de interior de la ciudad, y el techo donde va (se había medido debajo del piso)
        X0,Z0=int(k)%40*160-3200,int(k)//40*160-3200; i0,i1=[int(round(np.clip((v-Z0)*2,0,320))) for v in (c['z0'],c['z1'])]; j0,j1=[int(round(np.clip((v-X0)*2,0,320))) for v in (c['x0'],c['x1'])]
        if i1>i0 and j1>j0:
            y,x=np.mgrid[i0:i1,j0:j1]; te=c['h']-alto(X0+(x+.5)/2,Z0+(y+.5)/2); a[i0:i1,j0:j1,1]=71; a[i0:i1,j0:j1,2]=np.round((1-np.sqrt(np.clip(te,0,80)/80))*255)
    if casa: q=a.astype(int); q[...,0]=255-((255-q[...,0]+1)//3*3); q[...,2]=255-((255-q[...,2]+1)//3*3); q[...,1]=np.round(q[...,1]/10)*10; q[a==255]=255; a=q.clip(0,255).astype(np.uint8)
    Image.fromarray(np.concatenate([a[...,i] for i in range(3)],0)).save(b,'WEBP',**(dict(lossless=True,method=4) if casa else dict(quality=82,method=4))); f=f0.astype(np.float32); v=1-f[...,0]/255; h=np.where(v<.9,80*(v/.9)**2,80+(v-.9)*2000); s=np.clip((.6-h)/.6,0,1); s=s*s*(3-2*s); return int(k),b.getvalue(),s.reshape(64,5,64,5).mean((1,3)),(f[...,1]/255).reshape(64,5,64,5).mean((1,3))
if __name__=='__main__':
    tab=np.zeros((1600,2),np.int32); B=b''; S=np.ones((2560,2560),np.float32); G=S.copy()
    with E(4) as e:
        for k,b,s,g in e.map(uno,ks,chunksize=24): tab[k]=(len(B),len(b)); B+=b; y,x=k//40*64,k%40*64; S[y:y+64,x:x+64]=s; G[y:y+64,x:x+64]=g
    open(C+'sombras.dat','wb').write(tab.astype('<i4').tobytes()+B); print(len(ks),'cuadros %.2f MB'%(len(B)/1e6),'%.1f s'%(time.time()-t0))
    v=lambda a:(lambda p:(p[:-1,:-1]+p[1:,:-1]+p[:-1,1:]+p[1:,1:])/4)(np.pad(a,1,mode='edge')); np.savez(D+'k_extra.npz',s=v(S),g=v(G)); print('sombra',1-S.mean(),'cielo',G.mean(),v(S).shape)
