# aprieta las piezas del mapa: cada byte de cada esquina va en su propio renglón de un PNG (pieza.gd las vuelve a armar). crudas/<carpeta> -> app/<destino>/*.zm
import sys,os,struct,zlib,numpy as np
from multiprocessing import Pool
M='/ruta/al/taller/mapa/'; A=os.environ.get('SALE','/ruta/al/taller/app48/')
def z(b): c=zlib.compressobj(9,zlib.DEFLATED,15,9); return c.compress(b)+c.flush()
def png(R): # renglones del mismo ancho; cada uno con el filtro que menos pese
    an=R[0][0].size; L=[]; y0=np.zeros(an,np.uint8)
    for r in (q for g in R for q in g):
        x=np.zeros(an,np.uint8); x[:r.size]=r; iz=np.r_[np.uint8(0),x[:-1]]; op=[(0,x),(1,(x-iz).astype(np.uint8)),(2,(x-y0).astype(np.uint8)),(3,(x-((iz.astype(int)+y0)//2)).astype(np.uint8))]; L.append(min((bytes([f])+v.tobytes() for f,v in op),key=lambda b:len(zlib.compress(b,6)))); y0=x
    t=lambda n,d:struct.pack('>I',len(d))+n+d+struct.pack('>I',zlib.crc32(n+d)); return b'\x89PNG\r\n\x1a\n'+t(b'IHDR',struct.pack('>IIBBBBB',an,len(L),8,0,0,0,0))+t(b'IDAT',z(b''.join(L)))+t(b'IEND',b'')
def planos(b,n,an): # de atrás para adelante: al girar la imagen quedan en orden
    a=np.frombuffer(b,np.uint8).reshape(n,-1).T[::-1]; o=np.zeros((len(a),an),np.uint8); o[:,:n]=a; return list(o)
def variant(d): # diccionario de Godot con enteros
    o=struct.pack('<II',27,len(d))
    for k,v in d.items(): e=k.encode(); o+=struct.pack('<II',4,len(e))+e+b'\0'*(-len(e)%4)+struct.pack('<Ii',2,v)
    return o
def uno(t):
    f,s=t; b=open(f,'rb').read(); n=os.path.basename(f)
    if n[0]=='t':
        V=np.round(np.frombuffer(b,'<f4').reshape(-1,3).astype(np.float64)*64)/64; q=V.reshape(-1,3,3); ok=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)>1e-4; V=q[ok].reshape(-1,3).astype('<f4')+np.float32(0)
        if not len(V): return n,len(b),0
        u,pr,inv=np.unique(V,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); o=np.argsort(pr); m=np.empty(len(o),int); m[o]=np.arange(len(o)); I=m[inv].astype('<i4'); u=u[o].astype('<f4'); nt=len(I)//3; an=max(len(u),nt); h=variant({'t':nt,'v':len(u)}); p=png([planos(u.tobytes(),len(u),an),planos(I.tobytes(),nt,an)])
    else:
        H=struct.unpack_from('<I',b)[0]; h=b[4:4+H]; nv,ni,*w=struct.unpack_from('<6I',b,4+H); p=28+H; an=max(nv,ni//3); v=b[p:p+nv*(w[0]+w[1])]; p+=len(v); a=b[p:p+nv*w[2]]; p+=len(a); i=b[p:]; assert len(i)==ni*w[3],n
        R=[planos(v[:nv*8],nv,an)]; 
        if w[1]: R.append(planos(v[nv*8:],nv,an))
        if w[2]: R.append(planos(a,nv,an))
        R.append(planos(i,ni//3,an)); p=png(R)
    d=struct.pack('<I',len(h))+h+p; open(s+'/'+n+'.zm','wb').write(d); return n,len(b),len(d)
if __name__=='__main__':
    import collections
    for c,s in (q.split(':') for q in sys.argv[1:]):
        os.makedirs(A+s,exist_ok=True); L=[(M+'crudas/'+c+'/'+f,A+s) for f in sorted(os.listdir(M+'crudas/'+c))]
        with Pool(4) as P: R=P.map(uno,L,chunksize=4)
        T=collections.defaultdict(lambda:np.zeros(3)); 
        for n,a,b in R: T[n.split('_')[0]]+=[1,a/1e6,b/1e6]
        print(c,{k:np.round(v,1).tolist() for k,v in T.items()},'total',round(sum(b for _,_,b in R)/1e6,1),'MB')
