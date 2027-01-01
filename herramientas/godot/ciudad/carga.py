# lee lo que se sacó de la ciudad original
import json,numpy as np
D='/ruta/al/taller/mapa/datos/'
class Saco:
    def __init__(s,pre):
        s.d=json.load(open(D+pre+'datos.json')); s.b=open(D+pre+'geos.bin','rb').read(); s.I=np.fromfile(D+pre+'inst.bin',np.uint32).reshape(-1,4).astype(np.int64); f=np.fromfile(D+pre+'instf.bin',np.float32).reshape(-1,19); s.M=f[:,:16].reshape(-1,4,4).transpose(0,2,1).astype(np.float64); s.C=f[:,16:]; s.g={}
    def geo(s,i):
        if i not in s.g:
            e=s.d['geos'][i]; t=lambda r,w,dt=np.float32: None if r is None else np.frombuffer(s.b,dt,r[1],r[0]).reshape(-1,w) if w>1 else np.frombuffer(s.b,dt,r[1],r[0])
            s.g[i]=dict(p=t(e['p'],3),n=t(e['n'],3),u=t(e['u'],2),c=t(e['c'],3),i=t(e['i'],3,np.uint32).astype(np.int64),t=e['t'])
        return s.g[i]
