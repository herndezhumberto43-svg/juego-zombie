# versiones de lejos de los vehículos (una sola textura), con el color de la pintura pasado del modelo completo
import sys,json; sys.path.insert(0,'/ruta/al/taller/taller')
import numpy as np
from preparar import saca,O
def punta(f,s,k,w,t=np.float32): b=open(O+f+'.bin','rb').read(); a,n=s['datos'][k]; return np.frombuffer(b[a:a+n],t).reshape(-1,w)
for v in sys.argv[1:]:
    saca(v,pref=('S1',),sal=v+'b'); j=json.load(open(O+v+'b.json')); g=json.load(open(O+v+'.json')); s=j['sup'][0]; t=g['sup'][0]
    if 'c' in t['datos']:
        A=punta(v,t,'p',3); C=punta(v,t,'c',4); P=punta(v+'b',s,'p',3); R=np.zeros((len(P),4),np.float32)
        for i in range(0,len(P),256): d=((P[i:i+256,None]-A[None])**2).sum(2); k=np.argpartition(d,5,1)[:,:5]; R[i:i+256]=np.median(C[k],1)
        b=open(O+v+'b.bin','rb').read(); s['datos']['c']=[len(b),R.nbytes]; open(O+v+'b.bin','wb').write(b+R.tobytes()); json.dump(j,open(O+v+'b.json','w'))
