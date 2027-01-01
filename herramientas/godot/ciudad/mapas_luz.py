# sombra larga del sol, luz del piso y del aire, y el piso de la ciudad por zonas
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
from carga import *; from PIL import Image; from scipy.ndimage import map_coordinates as mc, gaussian_filter as gf, zoom; import time
T='/ruta/al/taller/app48/tex/'; Q=np.load(D+'arriba.npz'); H,C,A=Q['H'],Q['C'],Q['A']; N=2048; E=384.; px=N/(2*E); AZ,EL=np.radians(-65),np.radians(28); t0=time.time()
def sombra(az,el):
    yy,xx=np.mgrid[0:N,0:N].astype(np.float32); dx,dz=np.cos(az),np.sin(az); S=H.copy(); p=.5
    while p<190: S=np.maximum(S,mc(S,[yy+dz*p*px,xx+dx*p*px],order=1,mode='constant')-p*np.tan(el)); p*=1.7
    return S
def piso():
    import zonas; import os
    d=json.load(open(D+'c_datos.json')); sub={(round((b['x']-60)/120),round((b['z']-60)/120)) for b in d['manzanas'] if b['t']=='h'}; L=[]
    eje=lambda v:abs((v+360+60)%120-60) if abs(v)<=420 else 999
    def tipo(x,z):
        if max(abs(x),abs(z))>373: return 7
        a,b=eje(x),eje(z)
        if a<9 or b<9: return 0 if max(abs(x),abs(z))<369 else 7
        if a<13 or b<13: return 1
        if abs(x+60)<60 and abs(z-60)<60: return 5
        if abs(x-60)<60 and abs(z+60)<60: return 6 if min(abs(x-60),abs(z+60))<2 else 4
        return 4 if (round((x-60)/120),round((z-60)/120)) in sub else 3
    P=[];NN=[];TY=[]
    def cuad(a,b,c,d,n,t): P.extend([[a,b,c],[a,c,d]]); NN.extend([[n]*3]*2); TY.extend([t]*2)
    br=sorted({v for k in range(-3,4) for v in (k*120-13,k*120-9,k*120,k*120+9,k*120+13)}|{k*60 for k in range(-7,8)}|{58,62,-58,-62,369,-369,373,-373}); br=[b for b in br if abs(b)<=420]
    hh=lambda t:.18 if t==1 else 0.
    M={}
    for i in range(len(br)-1):
        for j in range(len(br)-1): M[i,j]=tipo((br[i]+br[i+1])/2,(br[j]+br[j+1])/2)
    for (i,j),t in M.items():
        if max(abs(br[i]+br[i+1]),abs(br[j]+br[j+1]))/2>373: continue # ahí empieza el terreno del campo
        x0,x1,z0,z1=br[i],br[i+1],br[j],br[j+1]; y=hh(t); cuad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],[0,1,0],t)
        if t==1:
            for di,dj,a,b,n in ((1,0,[x1,z1],[x1,z0],[1,0,0]),(-1,0,[x0,z0],[x0,z1],[-1,0,0]),(0,1,[x0,z1],[x1,z1],[0,0,1]),(0,-1,[x1,z0],[x0,z0],[0,0,-1])):
                v=M.get((i+di,j+dj),7)
                if v!=1: cuad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],.18,b[1]],[a[0],.18,a[1]],n,2)
    P=np.array(P,np.float32); n=len(P); R=dict(p=P,n=np.array(NN,np.float32),uv=np.zeros((n,3,2),np.float32),c=np.ones((n,3,3),np.float32),capa=np.array(TY),rug=np.zeros(n),met=np.zeros(n),luz=np.zeros(n),doble=np.zeros(n,bool))
    ind=json.load(open(zonas.SAL+'indice.json')); zonas.IND=ind; [ind.pop(k) for k in [k for k in ind if k[0]=='s']]; zonas.reparte('s',R,np.arange(n),P.mean(1),420.); json.dump(ind,open(zonas.SAL+'indice.json','w')); print('piso',n,'%.1f'%(time.time()-t0))
if __name__=='__main__':
    S=sombra(AZ,EL); b=np.load('/ruta/al/taller/arbol/medio.npz'); cen=b['cen']; r=np.random.default_rng(3); arb=json.load(open(D+'c_datos.json'))['arboles']; S2=S.copy(); G=np.ones((N,N),np.float32); ve=np.array([np.cos(AZ),np.sin(AZ)]); tg=np.tan(EL)
    from scipy.ndimage import maximum_filter
    for x,z,s_ in arb: # cada rama con hojas tapa el sol desde su altura hacia el lado contrario; los huecos dejan pasar manchas de luz
        a=r.random()*6.28; q=cen[r.choice(len(cen),1500)]*s_; X=q[:,0]*np.cos(a)+q[:,2]*np.sin(a)+x; Zz=-q[:,0]*np.sin(a)+q[:,2]*np.cos(a)+z; y=q[:,1]; x0=int((x+E)*px); z0=int((z+E)*px); m=int(26*px); i0,i1,j0,j1=max(0,z0-m),min(N,z0+m),max(0,x0-m),min(N,x0+m); K=np.zeros((i1-i0,j1-j0),np.float32)
        for t in np.arange(0,22,.3): h=y-t*tg; k=h>0; c=((X[k]-ve[0]*t+E)*px).astype(int)-j0; f=((Zz[k]-ve[1]*t+E)*px).astype(int)-i0; w=(c>=0)&(f>=0)&(c<j1-j0)&(f<i1-i0); np.maximum.at(K,(f[w],c[w]),h[k][w].astype(np.float32))
        for t in np.arange(0,5,.25): h=3.2*s_-t*tg; f=int((z-ve[1]*t+E)*px)-i0; c=int((x-ve[0]*t+E)*px)-j0; K[f,c]=max(K[f,c],h) if h>0 else K[f,c]
        S2[i0:i1,j0:j1]=np.maximum(S2[i0:i1,j0:j1],K); yy,xx=np.mgrid[i0:i1,j0:j1]; dd=np.hypot((xx+.5)/px-E-x,(yy+.5)/px-E-z); G[i0:i1,j0:j1]*=1-.42*np.exp(-(dd/(3.9*s_))**2)
    S=S2; C=C*G; v=np.sqrt(np.clip(S,0,80)/80); Image.fromarray(np.round(v*255).astype(np.uint8)).save(T+'sombra_a.png',optimize=True)
    A2=np.clip(zoom(A,2,order=1),0,1)*(.4+.6*G); Image.fromarray((np.stack([C,A2,np.clip(H/80,0,1)],-1)*255).round().astype(np.uint8)).save(T+'luz_ciudad.png',optimize=True); print('mapas %.1f'%(time.time()-t0),'al sol',(S<.3).mean())
