# superficie del agua: río, arroyo, lago y mar, en cuadros de 20 m donde el terreno queda debajo del nivel
import numpy as np
D='/ruta/al/taller/mapa/datos/'; N=2561; H=np.fromfile(D+'k_alto0.bin',np.float32).reshape(N,N); Y=-.42; P=8
b=np.lib.stride_tricks.sliding_window_view(H,(P+1,P+1))[::P,::P].min((2,3))<Y+.02; n=b.shape[0]; X,Z=np.meshgrid(np.arange(n)*20.-3200,np.arange(n)*20.-3200); m=np.maximum(np.abs(X+10),np.abs(Z+10))>390; b&=m
q=[(x,z,x+20,z+20) for x,z in zip(X[b],Z[b])]; L=b[:,-1]; q+=[(3200+i*200,z,3400+i*200,z+200) for i in range(6) for z in range(-4400,4400,200)]; q+=[(x,z,x+200,z+200) for x in range(2600,3200,200) for z in list(range(-4400,-3200,200))+list(range(3200,4400,200))]
v=np.array(q,np.float32); print('cuadros',len(v),'triángulos',len(v)*2); v.tofile(D+'k_agua.bin')
