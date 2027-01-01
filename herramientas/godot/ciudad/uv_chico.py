# las hojas se repiten cada 1: a cada pedazo de malla unido se le resta un entero, para que sus números queden chicos y no se redondeen (Godot los guarda en 16 bits)
import json,numpy as np,sys,os
from multiprocessing import Pool
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
M='/ruta/al/taller/mapa/'
def uno(t):
    f,d,nv,cl=t; b=bytearray(open(f,'rb').read()); o,n=d['uv']; uv=np.frombuffer(b,'<f4',n//4,o).reshape(-1,2).astype(np.float64); i=np.frombuffer(b,'<i4',d['i'][1]//4,d['i'][0]).reshape(-1,3); a=np.abs(uv).max() if len(uv) else 0
    if a<=1.5: return f,a,a
    e=np.r_[i[:,[0,1]],i[:,[1,2]]]; N=len(uv); _,c=connected_components(coo_matrix((np.ones(len(e),np.int8),(e[:,0],e[:,1])),shape=(N,N)),directed=False); K=c.max()+1
    lo=np.full((K,2),1e18); hi=-lo; np.minimum.at(lo,c,uv); np.maximum.at(hi,c,uv); s=np.round((lo+hi)/2)
    s[(np.abs(lo)<=1.5).all(1)&(np.abs(hi)<=1.5).all(1)]=0 # letreros y hojas que no se repiten: igual
    q=(uv-s[c]).astype('<f4'); b[o:o+n]=q.tobytes(); g=f+'.tmp'; open(g,'wb').write(b); os.replace(g,f); return f,a,np.abs(q).max()
if __name__=='__main__':
    for dd in sys.argv[1:]:
        I=json.load(open(M+dd+'/indice.json')); L=[(M+dd+'/'+k+'.bin',v['d'],v['v'],k[0]) for k,v in I.items() if 'uv' in v['d'] and k[0]!='c']
        with Pool(4) as P: R=P.map(uno,L,chunksize=8)
        import collections; T=collections.defaultdict(list)
        for f,a,z in R: T[os.path.basename(f)[0]].append((a,z))
        for k,v in T.items(): v=np.array(v); print(dd,k,len(v),'antes: mitad %.1f, mayor %.0f'%(np.median(v[:,0]),v[:,0].max()),' ahora: mitad %.1f, mayor %.1f'%(np.median(v[:,1]),v[:,1].max()))
