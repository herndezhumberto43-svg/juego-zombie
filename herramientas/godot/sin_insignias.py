#!/usr/bin/env python3
# Borra la bandera y los parches de una unidad real del uniforme del soldado infectado: copia tela de la misma manga, con orillas suaves, y respeta la sangre.
# sin_insignias.py entrada_c.webp entrada_n.jpg salida_c.webp salida_n.jpg
import sys,numpy as np
from PIL import Image,ImageFilter
T=[((130,538,212,650),(130,700)),((812,540,893,650),(130,700)),((569,948,599,978),(150,718))] # (lo que se tapa), (de dónde sale la tela)
def tapa(a,e,sangre):
    o=a.copy()
    for (x0,y0,x1,y1),(sx,sy) in T:
        x0,y0,x1,y1,sx,sy=[int(v*e) for v in (x0,y0,x1,y1,sx,sy)]; h,w=y1-y0,x1-x0; b=max(2,int(6*e)); m=np.zeros((h,w),np.uint8); m[b:-b,b:-b]=255
        m=np.asarray(Image.fromarray(m).filter(ImageFilter.GaussianBlur(b*.5)),float)/255; d=a[y0:y1,x0:x1].astype(float); s=a[sy:sy+h,sx:sx+w].astype(float)
        if sangre:
            r=np.clip((d[...,0]-1.35*np.maximum(d[...,1],d[...,2])-4)/16,0,1); az=np.zeros((h,w))
            if x0<300*e: r=az # aquí no hay sangre: lo rojo es la bandera
            r=np.asarray(Image.fromarray((r*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)),float)/255; m=m*(1-r)
        o[y0:y1,x0:x1]=(d*(1-m[...,None])+s*m[...,None]).round()
    return o
if __name__=='__main__':
    c,n,oc,on=sys.argv[1:5]; C=np.asarray(Image.open(c).convert('RGB')); N=np.asarray(Image.open(n).convert('RGB'))
    Image.fromarray(tapa(C,1,True)).save(oc,quality=93,method=6); Image.fromarray(tapa(N,N.shape[1]/C.shape[1],False)).save(on,quality=93)
