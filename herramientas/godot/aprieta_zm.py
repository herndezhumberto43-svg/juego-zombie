#!/usr/bin/env python3
# Aprieta las piezas .zm con brotli: por dentro llevan un PNG sin comprimir (el motor deshace los filtros) y por fuera todo junto. pieza.gd abre las dos formas.
# aprieta_zm.py carpeta…            vuelve a apretar los .zm que haya (sin cambiar lo que traen)
# aprieta_zm.py cosas sueltas salida  arma .zm con lo que sacó cosas_zm.gd
import sys,os,struct,zlib,brotli
from multiprocessing import Pool
MARCA=0x42325a5a; VARIAS=0x7fffffff
def trozo(n,d): return struct.pack('>I',len(d))+n+d+struct.pack('>I',zlib.crc32(n+d))
def suelta(b): # el mismo PNG, con los renglones sin comprimir
    n=struct.unpack_from('<I',b)[0]; h=b[:4+n]; p=b[4+n:]; i=8; d=b''; c=None
    while i<len(p):
        L=struct.unpack_from('>I',p,i)[0]; t=p[i+4:i+8]; x=p[i+8:i+8+L]; i+=12+L
        if t==b'IHDR': c=x
        elif t==b'IDAT': d+=x
    return h+b'\x89PNG\r\n\x1a\n'+trozo(b'IHDR',c)+trozo(b'IDAT',zlib.compress(zlib.decompress(d),0))+trozo(b'IEND',b'')
def cierra(q): return struct.pack('<II',MARCA,len(q))+brotli.compress(q,quality=11,lgwin=24)
def aprieta(b): return b if len(b)<8 or struct.unpack_from('<I',b)[0]==MARCA else min(b,cierra(suelta(b)),key=len)
def uno(f):
    b=open(f,'rb').read(); d=aprieta(b)
    if len(d)<len(b): open(f+'.nuevo','wb').write(d); os.replace(f+'.nuevo',f)
    return len(b),len(d)
def cosa(t):
    import numpy as np; sys.path.insert(0,'/ruta/al/taller/mapa'); import zm
    f,s=t; b=open(f,'rb').read(); k=struct.unpack_from('<I',b)[0]; p=4
    if not k:
        V=np.frombuffer(b[4:],'<f4').reshape(-1,3).astype(np.float64); V=np.round(V*128)/128; q=V.reshape(-1,3,3); ok=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)>1e-5; V=q[ok].reshape(-1,3).astype('<f4')+np.float32(0)
        u,pr,inv=np.unique(V,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); o=np.argsort(pr); m=np.empty(len(o),int); m[o]=np.arange(len(o)); I=m[inv].astype('<i4'); u=u[o].astype('<f4'); nt=len(I)//3; an=max(len(u),nt)
        h=zm.variant({'t':nt,'v':len(u)}); r=struct.pack('<I',len(h))+h+zm.png([zm.planos(u.tobytes(),len(u),an),zm.planos(I.tobytes(),nt,an)]); d=aprieta(r)
    else:
        L=[]
        for _ in range(k):
            H=struct.unpack_from('<I',b,p)[0]; h=b[p+4:p+4+H]; nv,ni,*w=struct.unpack_from('<6I',b,p+4+H); p+=28+H; an=max(nv,ni//3); R=[]
            for n,l in ((nv,w[0]),(nv,w[1]),(nv,w[2]),(ni//3,w[3]*3)):
                if l: R.append(zm.planos(b[p:p+n*l],n,an)); p+=n*l
            L.append(struct.pack('<I',len(h))+h+zm.png(R))
        assert p==len(b),f
        d=aprieta(L[0]) if k==1 else cierra(struct.pack('<II',VARIAS,k)+b''.join(struct.pack('<I',len(q))+q for q in map(suelta,L)))
    open(s+'/'+os.path.basename(f)+'.zm','wb').write(d); return len(b),len(d)
if __name__=='__main__':
    if sys.argv[1]=='cosas':
        o=sys.argv[3]; os.makedirs(o,exist_ok=True); g,L=cosa,[(os.path.join(sys.argv[2],f),o) for f in sorted(os.listdir(sys.argv[2]))]
    else: g,L=uno,[os.path.join(c,f) for c in sys.argv[1:] for f in sorted(os.listdir(c)) if f.endswith('.zm')]
    with Pool(int(os.environ.get('N','4'))) as P: R=P.map(g,L,chunksize=2)
    print(len(R),'piezas: de %.2f a %.2f MB'%(sum(a for a,_ in R)/1e6,sum(b for _,b in R)/1e6))
