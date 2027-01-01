# repite solo los mapas de sombra y cielo de cada cuadro
import numpy as np,time,sys,multiprocessing as mp
from campo_sitios import *
if __name__=='__main__':
    t0=time.time(); Z=np.load(D+'k_mapas.npz'); U=[int(k) for k in Z.files]; V=[int(v) for v in sys.argv[1:]] or U
    with mp.Pool(4) as p: M={c:o for c,o in p.imap_unordered(mapa,V,chunksize=4) if o is not None}
    print(len(M),'%.1f s'%(time.time()-t0))
    if len(sys.argv)==1: np.savez_compressed(D+'k_mapas.npz',**{str(c):o for c,o in M.items()})
    else:
        for c in V: a=Z[str(c)].astype(int); b=M[c].astype(int); print(c,'cielo antes/ahora',a[...,1].mean().round(1),b[...,1].mean().round(1),'distinto',(abs(a[...,1]-b[...,1])>25).mean().round(4))
