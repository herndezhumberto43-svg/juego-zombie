# cuánto pavimento queda al sol según hacia dónde esté y qué tan alto
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import numpy as np; import runpy
from scipy.ndimage import map_coordinates as mc
D='/ruta/al/taller/mapa/datos/'; H=np.load(D+'arriba.npz')['H'][::4,::4]; N=512; E=384.; px=N/(2*E); yy,xx=np.mgrid[0:N,0:N].astype(np.float32); g=(np.arange(N)+.5)/N*2*E-E; X,Z=np.meshgrid(g,g); m=lambda v:np.abs((v+360+60)%120-60)
def somb(az,el):
    dx,dz=np.cos(az),np.sin(az); S=H.copy(); p=1.
    while p<210: S=np.maximum(S,mc(S,[yy+dz*p*.8*px,xx+dx*p*.8*px],order=1,mode='constant')-p*.8*np.tan(el)); p*=1.8
    return S
calle=((m(X)<9)|(m(Z)<9))&(np.abs(X)<360)&(np.abs(Z)<240); centro=calle&(Z<100)&(X>-250)
for az in (-76,-65,-55,-45):
    for el in (22,28,34,42): S=somb(np.radians(az),np.radians(el)); print(az,el,'calles al sol %.2f'%(S[centro]<.4).mean(), 'NS %.2f EO %.2f'%((S[centro&(m(X)<9)]<.4).mean(),(S[centro&(m(Z)<9)]<.4).mean()))
