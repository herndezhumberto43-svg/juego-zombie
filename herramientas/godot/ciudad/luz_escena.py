import sys; sys.path[:0]=['/ruta/al/taller/mapa/libs']
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
_c={}
def nueva(T):
    k=(id(T),len(T))
    if k not in _c: s=rs.EmbreeScene(); TriangleMesh(s,T); _c[k]=(s,T)
    return _c[k][0]
