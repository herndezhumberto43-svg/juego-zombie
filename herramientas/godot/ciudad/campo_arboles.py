# árboles del campo: lugares en paquete chico, foto de lejos y sombra que proyecta cada clase de árbol
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import numpy as np,json; from PIL import Image; from scipy.ndimage import gaussian_filter as gf, maximum_filter as mx, minimum_filter as mn
D='/ruta/al/taller/mapa/datos/'; R='/ruta/al/taller/arbol/'; A='/ruta/al/taller/app48/'; AZ,EL=np.radians(-65),np.radians(28); DI=np.array([np.cos(AZ),np.sin(AZ)]); PE=np.array([-DI[1],DI[0]]); TG=np.tan(EL)
def lugares():
    d=json.load(open(D+'k0_datos.json')); T=np.array([t for c in d['cuadros'] for t in c['ar']]+json.load(open(D+'n_arboles.json'))); H=np.fromfile(D+'k_alto0.bin',np.float32).reshape(2561,2561); cx=np.floor((T[:,0]+3200)/160).astype(int); cz=np.floor((T[:,2]+3200)/160).astype(int); o=np.lexsort((cx,cz)); T=T[o]; ce=(cz*40+cx)[o]; n=np.bincount(ce,minlength=1600); ini=np.concatenate([[0],np.cumsum(n)]).astype(np.uint32)
    q=np.zeros(len(T),dtype=[('x','<u2'),('z','<u2'),('sx','u1'),('sy','u1'),('g','u1'),('t','u1')]); q['x']=np.round((T[:,0]+3200)*10).clip(0,65535); q['z']=np.round((T[:,2]+3200)*10).clip(0,65535); q['sx']=np.round(T[:,3]*128).clip(0,255); q['sy']=np.round(T[:,4]*128).clip(0,255); q['g']=np.round((T[:,5]/np.pi*.5+.5)*255); r=np.random.default_rng(5); q['t']=(T[:,6]<.5)*2+r.integers(0,2,len(T))
    open(A+'campo/arboles.dat','wb').write(ini.tobytes()+q.tobytes()); print('árboles',len(T),n.max(),(1601*4+len(T)*8)/1e6)
def fotos():
    o=Image.new('RGBA',(1024,512)); [o.paste(Image.open(f).convert('RGBA').crop((1536,512,2048,1024)),(i*512,0)) for i,f in enumerate((R+'pino.png',A+'tex/arbol.webp'))]; o.save(A+'tex/arbol_lejos.webp',quality=92,method=5,exact=True); print(o.size)
def sombras():
    o=np.full((256,512,3),255,np.uint8)
    for i,(n,k,f) in enumerate((('pinos','pin0_0a',R+'pino.png'),('pinos','pin1_0a',R+'pino.png'),('arboles','arb0_0a',A+'tex/arbol.webp'),('arboles','arb1_0a',A+'tex/arbol.webp'))):
        ix=json.load(open(R+n+'.json'))[k]; b=open(R+n+'.bin','rb').read(); c=ix[0][1]; P=np.frombuffer(b,np.float32,c*3,ix[0][0]).reshape(-1,3,3); U=np.frombuffer(b,np.float32,c*2,ix[2][0]).reshape(-1,3,2); im=np.array(Image.open(f).convert('RGBA'))[...,3]; h,w=im.shape
        ar=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1); r=np.random.default_rng(1); M=900000; t=r.choice(len(P),M,p=ar/ar.sum()); u,v=r.random((2,M)); s=u+v>1; u[s]=1-u[s]; v[s]=1-v[s]; B=np.stack([1-u-v,u,v],1); p=(P[t]*B[...,None]).sum(1); q=(U[t]*B[...,None]).sum(1); a=im[(q[:,1]*h).astype(int).clip(0,h-1),(q[:,0]*w).astype(int).clip(0,w-1)]>100; p=p[a]; p=p[p[:,1]>0]
        X=((p[:,[0,2]]@PE+6)/12*128).astype(int).clip(0,127); Y=((-(p[:,[0,2]]@DI)+p[:,1]/TG+4)/24*256).astype(int).clip(0,255); K=np.zeros((256,128)); np.maximum.at(K,(Y,X),p[:,1]); n_=np.zeros((256,128)); np.add.at(n_,(Y,X),1); K=np.maximum(K,mn(mx(K,3),3)); K[n_+0<1]*=(mx(n_,3)[n_<1]>6); v=gf(np.sqrt(K/80),.7); K[0]=K[-1]=0; v[:1]=v[-1:]=0; v[:,:1]=v[:,-1:]=0
        yy,xx=np.mgrid[0:256,0:128]; rr=np.hypot((xx+.5)/128*12-6,(yy+.5)/256*24-4); g=1-.42*np.exp(-(rr/(1.9 if i<2 else 3.))**2)*(rr<5.8); o[:,i*128:i*128+128,0]=np.round(255*(1-v)); o[:,i*128:i*128+128,1]=np.round(255*g); print(k,a.mean().round(2),K.max().round(1),(K>0).mean().round(2))
    Image.fromarray(o).save(A+'tex/arbol_sombra.png',optimize=True)
if __name__=='__main__':
    for f in sys.argv[1:] or ('lugares','fotos','sombras'): globals()[f]()

