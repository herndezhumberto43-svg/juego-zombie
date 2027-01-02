#!/usr/bin/env python3
# Guarda los movimientos de todos los cuerpos (movs.zm): cada número a lo largo del tiempo en su propio renglón de un PNG, así solo se guarda lo que cambia de un cuadro al siguiente. Sin perder nada.
# movs_zm.py <carpeta con NN.bin> <capas.json> <salida.zm>   (las saca taller/ver_movs.gd)
import sys,os,json,struct,zlib,numpy as np
W,H=360,477
def trozo(n,d): return struct.pack('>I',len(d))+n+d+struct.pack('>I',zlib.crc32(n+d))
def texto(s): e=s.encode(); return struct.pack('<II',4,len(e))+e+b'\0'*(-len(e)%4)
def variant(d): # diccionario de Godot: enteros y otros diccionarios
    o=struct.pack('<II',27,len(d))
    for k,v in d.items(): o+=texto(k)+(variant(v) if isinstance(v,dict) else struct.pack('<Ii',2,v))
    return o
def hoja(a,modo):
    r=a.reshape(H,W*8).T[::-1]; x=r.astype(np.int16); s=x.copy(); s[:,1:]-=x[:,:-1]; s=(s&255).astype(np.uint8); u=x.copy(); u[1:]-=x[:-1]; u=(u&255).astype(np.uint8); L=[]
    for i in range(len(r)):
        op=[(1,s[i])] if modo==1 else [(0,r[i]),(1,s[i])]
        f,v=min(op,key=lambda q:len(zlib.compress(q[1].tobytes(),6))); L.append(bytes([f])+v.tobytes())
    return b'\x89PNG\r\n\x1a\n'+trozo(b'IHDR',struct.pack('>IIBBBBB',H,W*8,8,0,0,0,0))+trozo(b'IDAT',zlib.compress(b''.join(L),9))+trozo(b'IEND',b'')
if __name__=='__main__':
    d,cj,out=sys.argv[1:4]; modo=int(os.environ.get('MODO','1')); F=sorted(f for f in os.listdir(d) if f.endswith('.bin')); P=[hoja(np.fromfile(d+'/'+f,np.uint8),modo) for f in F]; h=variant({'hojas':len(F),'w':W,'h':H,'capas':json.load(open(cj))})
    b=struct.pack('<I',len(h))+h+b''.join(struct.pack('<I',len(p))+p for p in P); open(out,'wb').write(b); print(len(F),'hojas',len(b),'bytes')
