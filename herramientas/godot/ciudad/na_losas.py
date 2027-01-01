# altura del piso que se ve en Nueva Aurora (calles, banquetas, pórticos y cuartos) en cuadritos de medio metro, para que los pies queden encima
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import numpy as np,json; import cuenta_na as cn
D='/ruta/al/taller/mapa/datos/'; X0,Z0=-2860,620; h=np.load(D+'n_suelo.npz')['h'].copy(); P=.25; n=0
ro=np.zeros(h.shape,bool)
for q in cn.Cu:
    s=(slice(int((q['z0']-Z0)/P),int((q['z1']-Z0)/P)+1),slice(int((q['x0']-X0)/P),int((q['x1']-X0)/P)+1)); a=h[s]; v,c=np.unique(np.round(a[a>0],2),return_counts=True); f=v[c.argmax()]; m=(a>f+.12)|(a==0); n+=m.sum(); a[m]=f; ro[s]=1
m=~ro&(h>3.44); print('muebles en cuartos',n,'estorbos afuera',m.sum()); h[m]=3.18
m=h[1::2,1::2]; g=np.where(m>0,np.round((m-2.9)*250).clip(1,255),0).astype(np.uint8); open(D+'n_losas.bin','wb').write(g.tobytes()); json.dump({'x':X0,'z':Z0,'p':.5,'w':g.shape[1],'h':g.shape[0]},open(D+'n_losas.json','w')); print(g.shape,np.unique(g,return_counts=True))
