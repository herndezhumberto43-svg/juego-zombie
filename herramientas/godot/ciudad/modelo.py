# triángulos sencillos de un modelo (nivel 2 = el más ligero), para sombras y rincones
import sys; sys.path.insert(0,'/ruta/al/taller/taller')
import numpy as np; from preparar import Glb
P='/ruta/al/taller/plano/'; _g={}; _t={}
def tri(i,p=0,n=2):
    k=(i,p,n)
    if k in _t: return _t[k]
    g=_g.setdefault(i,Glb(P+i+'.glb')); o=[]
    for nv in range(n,-1,-1):
        for nd in g.j['nodes']:
            if 'mesh' in nd and nd['name'] in(f'S{nv}_{p}',f'C{nv}_{p}'):
                t=np.array(nd.get('translation',[0,0,0]),np.float64); s=np.array(nd.get('scale',[1,1,1]),np.float64)
                for pr in g.j['meshes'][nd['mesh']]['primitives']: o.append((g.acc(pr['attributes']['POSITION']).astype(np.float64)*s+t)[g.acc(pr['indices']).reshape(-1).astype(int)].reshape(-1,3,3))
        if o: break
    _t[k]=np.concatenate(o) if o else np.zeros((0,3,3)); return _t[k]
def puesto(m,n=2): T=tri(m[0],m[1],n); M=np.array(m[2]).reshape(4,4).T; return T@M[:3,:3].T+M[:3,3]
