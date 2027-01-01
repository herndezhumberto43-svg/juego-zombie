# nopales, saguaros y magueyes: mallas ligeras y su textura, todo hecho aquí
import json,numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as gf
A='/ruta/al/taller/arbol/'; T='/ruta/al/taller/app48/tex/'; r=np.random.default_rng(7); S=512
def ru(e,o=4):
    a=np.zeros((S,S)); k=1
    for i in range(o): a+=k*gf(r.standard_normal((S,S)),max(.6,e/2**i),mode='wrap')*max(.6,e/2**i); k*=.55
    return (a-a.min())/(a.max()-a.min())
n1,n2=ru(40),ru(7); y,x=np.mgrid[:S,:S]; I=np.zeros((S,S,3)); L=lambda *c:np.array(c,float)
# izquierda arriba (0..255, 0..255): penca de nopal. Derecha arriba: piel con costillas. Abajo: hoja de maguey a lo ancho
p=L(.20,.26,.115)*(.75+.5*n1)[...,None]+L(.10,.07,.01)*(n2>.62)[...,None]*.5
d=np.zeros((S,S)); w=np.zeros((S,S))
for j in range(9):
    for i in range(8): cx=i*32+(16 if j%2 else 0)+4; cy=j*29+10; q=np.hypot(x-cx,y-cy); d+=np.exp(-(q/3.2)**2); w+=np.exp(-(q/1.3)**2)
p=p*(1-.45*np.clip(d,0,1))[...,None]+L(.55,.47,.32)*np.clip(w,0,1)[...,None]*.8; I[:256,:256]=p[:256,:256]
c=(x%32)/32; rib=.35+.65*np.abs(np.sin(np.pi*c)); esp=np.exp(-((c-.5)/.06)**2)*(np.sin(y*2*np.pi/14)>.55); s=L(.165,.235,.115)*(rib*(.75+.5*n1))[...,None]; s=s*(1-esp[...,None])+L(.58,.50,.36)*esp[...,None]; I[:256,256:]=s[:256,256:]
v=(y-256)/256; m=L(.20,.29,.235)*(.72+.5*n1)[...,None]*(1-.35*np.exp(-((v-.5)/.16)**2))[...,None]; b=(np.minimum(v,1-v)<.05)&(np.sin(x*2*np.pi/18)>-.2); m[b]=L(.33,.20,.09); pu=np.clip((x/S-.93)/.05,0,1)[...,None]; m=m*(1-pu)+L(.10,.05,.03)*pu; se=np.clip((n1*.7+x/S*.6-.72)/.2,0,1)[...,None]; m=m*(1-se*.55)+L(.42,.33,.17)*se*.55; I[256:]=m[256:]
sr=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,None)**(1/2.4)-.055); Image.fromarray((np.clip(sr(I),0,1)*255).round().astype(np.uint8)).save(T+'cactus_c.webp',quality=92)
def penca(P,o,up,f,h,wd,g,N1,N2): # óvalo aplastado: o = base, up = hacia dónde crece, f = frente
    lat=np.cross(up,f); V=[]; 
    for s in (1,-1):
        R=[(0.,0.)]+[(k/N2,a*2*np.pi/N1) for k in range(1,N2+1) for a in range(N1)]
        q=[]
        for k,a in R: X=np.sin(a)*k; Y=np.cos(a)*k; an=wd*(.78+.22*(Y*.5+.5)); z=g*np.sqrt(max(0,1-k*k))*s; q.append((o+lat*X*an+up*(Y*.5+.5)*h+f*z, f*s*(1.05-k)*1.+lat*X*.8+up*Y*.8*.8, (.25+.24*X*.98,.25-.24*Y*.98)))
        for a in range(N1):
            b=(a+1)%N1; t=[(0,1+a,1+b)]+[z for k in range(N2-1) for z in ((1+k*N1+a,1+(k+1)*N1+a,1+(k+1)*N1+b),(1+k*N1+a,1+(k+1)*N1+b,1+k*N1+b))]
            for i in t: P.append([q[j] for j in (i if s>0 else i[::-1])])
def nopal(sem,N1,N2):
    q=np.random.default_rng(sem); P=[]; L_=[]
    def crece(o,up,f,h,n):
        if h<.2: return
        wd=h*.40; penca(P,o-up*h*.05,up,f,h,wd,.045+.03*h,N1,N2)
        if n<=0: return
        for k in range(2 if q.random()<.75 else 1):
            a=(q.uniform(.25,.95))*(1 if k==0 else -1); e=up*np.cos(a)+np.cross(up,f)*np.sin(a); e=e+f*q.normal(0,.22); e/=np.linalg.norm(e); f2=f+np.cross(up,f)*q.normal(0,.5); f2-=e*(f2@e); f2/=np.linalg.norm(f2); crece(o+up*h*.5+np.cross(up,f)*np.sin(a)*wd*.92+up*np.cos(a)*h*.47,e,f2,h*q.uniform(.68,.86),n-1)
    for k in range(3): a=k*2.1+q.random(); f=np.array([np.cos(a),0,np.sin(a)]); u=np.array([-f[2]*.3*(1 if k else 0),1,f[0]*.3*(1 if k else 0)]); u/=np.linalg.norm(u); f-=u*(f@u); f/=np.linalg.norm(f); crece(np.array([np.cos(a)*.12*k,0,np.sin(a)*.12*k]),u,f,.72-.1*k,2 if k<2 else 1)
    return P
def tubo(P,C,R,n,vr=1.): # columna con costillas; C = centros, R = radios
    C=[np.array(c,float) for c in C]; A=[]
    for i in range(len(C)):
        t=C[min(i+1,len(C)-1)]-C[max(i-1,0)]; t/=np.linalg.norm(t); u=np.cross(t,[0,0,1.]); u/=np.linalg.norm(u); v=np.cross(t,u); A.append((u,v,t))
    l=np.r_[0,np.cumsum([np.linalg.norm(C[i+1]-C[i]) for i in range(len(C)-1)])]; q=lambda i,a:(C[i]+(A[i][0]*np.cos(a*2*np.pi/n)+A[i][1]*np.sin(a*2*np.pi/n))*R[i],A[i][0]*np.cos(a*2*np.pi/n)+A[i][1]*np.sin(a*2*np.pi/n)+(A[i][2]*1.2 if i>=len(C)-2 else 0),(.504+.492*a/n,.004+.49*((l[i]*.5)%1.0 if False else min(l[i]/max(l[-1],.1),1))))
    for i in range(len(C)-1):
        for a in range(n): P.append([q(i,a),q(i+1,a),q(i+1,a+1)]); P.append([q(i,a),q(i+1,a+1),q(i,a+1)])
def saguaro(n,m):
    P=[]; tubo(P,[(0,-.1,0),(0,1.6,0),(.03,3.4,.02),(.02,4.9,0),(.02,5.3,0),(.02,5.5,0)][::1 if m>1 else 1],[.34,.40,.38,.33,.22,.03],n)
    for s,y,z,h in ((1,2.1,.1,1.9),(-1,2.9,-.1,1.4)): tubo(P,[(s*.25,y,0),(s*.72,y+.05,z),(s*.98,y+.42,z),(s*1.0,y+.9,z),(s*1.0,y+h-.2,z),(s*1.,y+h,z)],[.16,.20,.22,.22,.15,.02],max(5,n-3))
    return P
def maguey(sem,n,k):
    q=np.random.default_rng(sem); P=[]
    for i in range(n):
        a=i*2.39996; e=np.radians(18+62*(i/n)**.8)+q.normal(0,.05); d=np.array([np.cos(a),0,np.sin(a)]); w=np.array([-d[2],0,d[0]]); H=(1.18-.25*(i/n))*q.uniform(.88,1.08); W=.115
        C=[]; 
        for j in range(k+1): t=j/k; ang=e+.35*(1-t)-.25*t; C.append((d*(.05+H*t*np.cos(e+.1-.25*t*t))+np.array([0,.02+H*t*np.sin(e+.1-.25*t*t),0]),W*(1-.15*(1-t))*(1-t**2.6)+.004,t))
        for j in range(k):
            (A0,w0,t0),(A1,w1,t1)=C[j],C[j+1]; up=np.cross(w,A1-A0); up/=np.linalg.norm(up); up=up if up[1]>0 else -up
            g=lambda A_,w_,t,s:(A_+w*w_*s+up*abs(s)*w_*.45,up-w*s*.55,(t*.992+.004,.75+.24*s))
            for s in (0,1):
                Q=[g(A0,w0,t0,s-1),g(A1,w1,t1,s-1),g(A1,w1,t1,s),g(A0,w0,t0,s)]; 
                for f in ((0,1,2),(0,2,3)): P.append([Q[z] for z in f]); P.append([(Q[z][0]-up*.012,-Q[z][1],Q[z][2]) for z in f[::-1]])
    return P
fi={}; B=b''
for nom,P,al in (('nopal_0a',nopal(3,10,3),1.9),('nopal_0b',nopal(3,6,1),1.9),('nopal_1a',nopal(11,10,3),1.9),('nopal_1b',nopal(11,6,1),1.9),('sagu_0a',saguaro(14,2),5.5),('sagu_0b',saguaro(7,1),5.5),('magu_0a',maguey(5,26,5),1.2),('magu_0b',maguey(5,20,2),1.2)):
    V=np.array([[v[0] for v in t] for t in P]); N=np.array([[v[1] for v in t] for t in P],float); U=np.array([[v[2] for v in t] for t in P]); N/=np.linalg.norm(N,axis=-1,keepdims=True); fn=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]); mal=(fn*N.mean(1)).sum(1)>0; V[mal]=V[mal][:,[0,2,1]]; N[mal]=N[mal][:,[0,2,1]]; U[mal]=U[mal][:,[0,2,1]]
    V=V.reshape(-1,3); N=N.reshape(-1,3); U=U.reshape(-1,2); h=np.clip(V[:,1]/al,0,1); rr=np.hypot(V[:,0],V[:,2]); ao=np.clip(.42+.5*h+.35*np.clip(rr/.8,0,1),0,1); C=np.repeat(ao[:,None],4,1); C[:,3]=1
    fi[nom]=[]; 
    for x in (V,N,U,C): x=x.astype('<f4'); fi[nom].append([len(B),len(x)]); B+=x.tobytes()
    print(nom,len(V)//3,V.min(0).round(2),V.max(0).round(2))
open(A+'cactus.bin','wb').write(B); json.dump(fi,open(A+'cactus.json','w'))
