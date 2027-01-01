# altura del piso que se ve en planta baja (losas, interiores, explanadas), cada 25 cm: para que los pies queden encima
import numpy as np,json
D='/ruta/al/taller/mapa/datos/'; z=np.load(D+'tri_op.npz',allow_pickle=True); P=z['p']; pz=z['pz']; print(z.files,P.shape)
g=json.load(open(D+'grupos.json'))
a,b,c=P[:,0],P[:,1],P[:,2]; n=np.cross(b-a,c-a); ar=np.linalg.norm(n,axis=1); ny=np.abs(n[:,1])/np.maximum(ar,1e-9); y=P[:,:,1].mean(1); plano=(ny>.95)&(np.ptp(P[:,:,1],axis=1)<.03)
for lo,hi in((.0,.5),(4.5,4.9)):
    k=plano&(y>lo)&(y<hi)&(ar>.3); h,e=np.histogram(y[k],bins=np.arange(lo,hi+.011,.01),weights=ar[k]/2); print([(round(e[i],2),int(h[i])) for i in np.argsort(-h)[:14] if h[i]>20])
S=3072; L=768.; F=np.zeros((S,S),np.float32); k=np.nonzero(plano&(y>.004)&(y<.45)&(ar>.02))[0]
q=pz[k]; lo=P[k][:,:,[0,2]].min(1); hi=P[k][:,:,[0,2]].max(1); o=np.argsort(q,kind='stable'); u,i0=np.unique(q[o],return_index=True); mn=np.minimum.reduceat(lo[o],i0); mx=np.maximum.reduceat(hi[o],i0); gr=dict(zip(u,((mx-mn).min(1)>=2.4))); k=k[[gr[x] for x in q]]; print('triangulos',len(k))
T=(P[k][:,:,[0,2]]+L/2)/L*S-.5; Y=P[k][:,:,1].max(1)
for t,h in zip(T,Y):
    x0,z0=np.maximum(np.ceil(t.min(0)-.01).astype(int),0); x1,z1=np.minimum(np.floor(t.max(0)+.01).astype(int),S-1)
    if x1<x0 or z1<z0: continue
    X,Z=np.meshgrid(np.arange(x0,x1+1),np.arange(z0,z1+1)); d1=t[1]-t[0]; d2=t[2]-t[0]; det=d1[0]*d2[1]-d1[1]*d2[0]
    if abs(det)<1e-9: continue
    ex=X-t[0,0]; ez=Z-t[0,1]; a1=(ex*d2[1]-ez*d2[0])/det; a2=(d1[0]*ez-d1[1]*ex)/det; m=(a1>=-.001)&(a2>=-.001)&(a1+a2<=1.001); v=F[z0:z1+1,x0:x1+1]; v[m]=np.maximum(v[m],h)
U=np.round(F*500).clip(0,255).astype(np.uint8); U.tofile(D+'pisos.raw'); print('cubierto',(U>0).mean(),'max',U.max()/500,np.unique(U[U>0],return_counts=True)[0][:20])
