# retoques a los datos del campo ya juntados (sin repetir el cálculo de luz)
import numpy as np
D='/ruta/al/taller/mapa/datos/'
for f in ('k_tri_op','k_luz_op'):
    O=dict(np.load(D+f+'.npz')); k=(O['mat']==58)&(O['capa']==8)&(np.abs(O['n'][:,0,1])<.5); O['capa'][k]=2; O['c'][k]=[.60,.56,.48]; np.savez(D+f+'.npz',**O); print(f,k.sum())
