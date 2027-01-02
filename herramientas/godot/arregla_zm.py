# quita triángulos de una pieza .zm: arregla_zm.py archivo.zm n1,n2,... (números de triángulo)
import sys,struct,io,os,numpy as np
sys.path.insert(0,'/ruta/al/taller/mapa')
from PIL import Image; from zm import png
def quita(f,T):
    b=open(f,'rb').read(); n=struct.unpack_from('<I',b)[0]; h=bytearray(b[4:4+n]); a=np.asarray(Image.open(io.BytesIO(b[4+n:]))).copy(); assert a.dtype==np.uint8 and a.ndim==2
    d={}; p=8
    for _ in range(struct.unpack_from('<I',h,4)[0]): # dónde está cada número de la ficha
        l=struct.unpack_from('<I',h,p+4)[0]; k=bytes(h[p+8:p+8+l]).decode(); p+=8+l+(-l%4); q=struct.unpack_from('<I',h,p)[0]; ty,an=q&0xffff,q>>16; p+=4; d[k]=(ty,p)
        if ty==4: l=struct.unpack_from('<I',h,p)[0]; p+=4+l+(-l%4)
        elif ty==28: p+=4+8*struct.unpack_from('<I',h,p)[0]
        else: p+={1:4,2:8 if an else 4,3:8 if an else 4,12:16 if not an else 32,16:24 if not an else 48}[ty]
    g=lambda k:struct.unpack_from('<i',h,d[k][1])[0]
    concavo='t' in d; nt=g('t') if concavo else g('i')//3; nv=g('v'); ren=12 if concavo else None; fi=a.shape[0]-(12 if concavo else 0)
    if not concavo:
        w3=2 if nv<=65536 else 4; fi=a.shape[0]-w3*3
    q=np.ones(nt,bool); q[T]=False; m=a[fi:,:nt][:,q]; a[fi:]=0; a[fi:,:m.shape[1]]=m; struct.pack_into('<i',h,d['t' if concavo else 'i'][1],m.shape[1]*(1 if concavo else 3))
    an=max(nv,m.shape[1]); a=a[:,:an] if a.shape[1]>an else a; s=struct.pack('<I',n)+bytes(h)+png([list(a)]); open(f,'wb').write(s); print(os.path.basename(f),'triángulos',nt,'→',m.shape[1],'bytes',len(b),'→',len(s))
if __name__=='__main__': quita(sys.argv[1],[int(x) for x in sys.argv[2].split(',')])
