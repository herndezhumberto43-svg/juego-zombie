# altura que se pisa en Nueva Aurora: compara la regla de banquetas con lo que de verdad se ve dibujado
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import numpy as np,json,collections; import cuenta_na as cn
D='/ruta/al/taller/mapa/datos/'; X0,Z0,X1,Z1=-2860,620,-1420,2960; P=.25; W,H=int((X1-X0)/P),int((Z1-Z0)/P)
R=np.load(D+'n_tri_op.npz'); p=R['p']; n=R['n'][...,1].mean(1); cap=R['capa']; k=(n>.9)&(p[...,1].max(1)<3.75)&(p[...,1].min(1)>2.9); p=p[k].astype(np.float64); cap=cap[k]; print('caras',k.sum())
o=np.zeros((H,W),np.float32); oc=np.full((H,W),-1,np.int16); ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)/2
od=np.argsort(p[...,1].mean(1))
for i in od:
    if ar[i]<.02: continue
    a=(p[i][:,[0,2]]-[X0,Z0])/P; lo=np.maximum(np.ceil(a.min(0)-.5),0).astype(int); hi=np.minimum(np.floor(a.max(0)-.5),[W-1,H-1]).astype(int)
    if (hi<lo).any(): continue
    xx=np.arange(lo[0],hi[0]+1)+.5; zz=np.arange(lo[1],hi[1]+1)+.5; u,v=a[1]-a[0],a[2]-a[0]; de=u[0]*v[1]-u[1]*v[0]
    if abs(de)<1e-9: continue
    dx=xx[None,:]-a[0,0]; dz=zz[:,None]-a[0,1]; s=(dx*v[1]-dz*v[0])/de; t=(u[0]*dz-u[1]*dx)/de; m=(s>=-1e-6)&(t>=-1e-6)&(s+t<=1+1e-6); y=p[i,0,1]+s*(p[i,1,1]-p[i,0,1])+t*(p[i,2,1]-p[i,0,1]); q=o[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; m&=y>=q; q[m]=y[m]; oc[lo[1]:hi[1]+1,lo[0]:hi[0]+1][m]=cap[i]
np.savez_compressed(D+'n_suelo.npz',h=o,c=oc); print('cubierto',(o>0).mean(), {float(a):int(b) for a,b in collections.Counter(np.round(o[o>0],2).tolist()).most_common(24)})
