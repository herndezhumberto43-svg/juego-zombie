# Nueva Aurora vista desde arriba, a 1 m por punto: altura de lo construido (para el mapa)
import sys; sys.path[:0]=['/ruta/al/taller/mapa','/ruta/al/taller/mapa/libs']
from na_luz import *
monta(np.load(D+'n_tapa.npy')); X,Z=np.meshgrid(np.arange(-2860,-1420)+.5,np.arange(620,2960)+.5); P=np.stack([X.ravel(),np.full(X.size,400.),Z.ravel()],1); h=np.concatenate([rayos(P[i:i+400000],(0,-1,0)) for i in range(0,len(P),400000)]).reshape(X.shape); h=np.where(h>399,3.,400-h); np.save(D+'n_arriba.npy',h.astype(np.float32)); print(h.max(),(h>6).mean())
