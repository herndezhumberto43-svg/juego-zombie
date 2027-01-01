# de un abeto real (Poly Haven, CC0; 1.5 millones de triángulos) saca pinos ligeros: tronco + una lámina doblada por rama, fotografiada de la rama real
import sys,json,time; sys.path[:0]=['/ruta/al/taller/mapa','/ruta/al/taller/arbol/lib']
import numpy as np; from PIL import Image; from scipy.spatial import cKDTree; import arbol as ar
A='/ruta/al/taller/arbol/pino/'; SAL='/ruta/al/taller/arbol/'; t0=time.time(); rng=np.random.default_rng(5)
g=json.load(open(A+'p.gltf')); b=np.memmap(A+'fir_sapling_medium.bin',np.uint8)
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; n=a['count']*w; return np.frombuffer(b[o:o+n*np.dtype(t).itemsize].tobytes(),t).reshape(-1,w)
def lee(m): return [(acc(p['attributes']['POSITION']).astype(float),acc(p['indices']).reshape(-1,3).astype(np.int64),acc(p['attributes']['TEXCOORD_0']).astype(float),acc(p['attributes']['NORMAL']).astype(float)) for p in g['meshes'][m]['primitives'][:2]]
tx=lambda f:np.asarray(Image.open(A+f).convert('RGB'),np.float64); hoja=tx('twigs_diff_2k.jpg'); alf=np.asarray(Image.open(A+'twigs_alpha_2k.png').convert('L')).astype(np.uint8); cor=tx('textures/fir_sapling_medium_branches_diff_1k.jpg'); lleno=np.full(cor.shape[:2],255,np.uint8)
hoja=np.clip(hoja*[1.0,1.06,.92],0,255)
def ramas(m):
    (Pr,Ir,Ur,Nr),(Ph,Ih,Uh,Nh)=lee(m); kr,lr=ar.partes(Pr,Ir); kh,lh=ar.partes(Ph,Ih); Tr=Pr[Ir]; Th=Ph[Ih]; n=np.bincount(lr); tr=n.argmax(); ch=np.stack([np.bincount(lh,Th.mean(1)[:,i],kh)/np.bincount(lh) for i in range(3)],1)
    r=[i for i in range(kr) if i!=tr]; pt=np.concatenate([Tr[lr==i].reshape(-1,3) for i in r]); de=np.concatenate([np.full((lr==i).sum()*3,i) for i in r]); _,q=cKDTree(pt).query(ch); return dict(Pr=Pr,Ir=Ir,Ur=Ur,Nr=Nr,Ph=Ph,Ih=Ih,Uh=Uh,Nh=Nh,lr=lr,lh=lh,Tr=Tr,Th=Th,tr=tr,r=r,due=de[q],ch=ch)
def marco(X,i): # eje de la rama: del tronco a la punta; el ancho y la altura salen de sus agujas
    q=X['Tr'][X['lr']==i].reshape(-1,3); d=np.hypot(q[:,0],q[:,2]); a=q[d<np.quantile(d,.08)].mean(0); c=X['ch'][X['due']==i]; 
    if len(c)<20: return None
    e=c-a; f=e@(lambda v:v/np.linalg.norm(v))(c.mean(0)-a); u=c[f>np.quantile(f,.93)].mean(0)-a; u/=np.linalg.norm(u); w=np.cross(u,[0,1,0]); w/=np.linalg.norm(w); n=np.cross(w,u); l=np.quantile(e@u,.995)*1.04; an=np.quantile(np.abs(e@w),.985)*1.06; al=np.quantile(np.abs(e@n),.97); return dict(a=a,u=u,w=w,n=n,l=l,an=an,al=al,num=len(c),i=i)
V=[ramas(0),ramas(1)]; M=[[m for m in (marco(X,i) for i in X['r']) if m] for X in V]; print('ramas',[len(m) for m in M],[(round(m['l'],2),round(m['an'],2),round(m['al'],2),m['num']) for m in M[0][:8]],'%.1f'%(time.time()-t0))
def retrato(X,m,N=1024): # la rama vista desde arriba: x a lo largo, y a lo ancho
    k=(X['due']==m['i'])[X['lh']]; kk=X['lr']==m['i']; c=m['a']+m['u']*m['l']*.5; rx,ry=m['l']*.5,m['an']; z=np.full((N,N),-1e9); img=np.zeros((N,N,3))
    for P,U,Nn,tex,al in ((X['Th'][k],X['Uh'][X['Ih'][k]],X['Nh'][X['Ih'][k]],hoja,alf),(X['Tr'][kk],X['Ur'][X['Ir'][kk]],X['Nr'][X['Ir'][kk]],cor,lleno)):
        q=P-c; S=np.stack([(q@m['u']/rx*.5+.5)*N,(.5-q@m['w']/ry*.5)*N,q@m['n']],-1); nm=Nn.mean(1); nm/=np.maximum(np.linalg.norm(nm,axis=1),1e-9)[:,None]; l=np.abs(nm@m['n']); dep=np.clip(.5+S[:,:,2].mean(1)/(2*max(m['al'],.1)),0,1); ar.pinta(S,U,(.5+.5*l)*(.45+.65*dep),tex,al,img,z,N)
    return img,z>-1e8
# seis ramas distintas: las más tupidas de cada tamaño
L=[(X,m) for X,Y in zip(V,M) for m in Y]; L.sort(key=lambda z:-z[1]['num']/(z[1]['l']*z[1]['an'])); gr=sorted(L[:60],key=lambda z:-z[1]['l']); sel=[gr[i] for i in (0,4,9,15,24,36)]; At=np.zeros((1024,2048,4)); asp=[]
for i,(X,m) in enumerate(sel): im,ma=retrato(X,m); At[(i//4)*512:(i//4)*512+512,(i%4)*512:(i%4)*512+512]=ar.baja(im,ma,512); asp.append(m['l']/m['an']); print('rama',i,round(m['l'],2),round(m['an'],2),'cubre %.2f'%ma.mean(),'%.1f'%(time.time()-t0))
At[512:1024,1024:1536]=np.dstack([np.asarray(Image.fromarray(cor.astype(np.uint8)).resize((512,512),Image.LANCZOS),float),np.full((512,512),255.)])
X=V[0]; alto=max(X['Th'][...,1].max(),X['Tr'][...,1].max()); an=np.quantile(np.abs(X['Th'].reshape(-1,3)[:,[0,2]]),.998)*1.02; cc=np.array([0,alto/2,0]); im,ma=ar.foto([(X['Th'],X['Uh'][X['Ih']],X['Nh'][X['Ih']],hoja,alf),(X['Tr'],X['Ur'][X['Ir']],X['Nr'][X['Ir']],cor,lleno)],cc,[0,0,1],1,rr=(an,alto/2*1.01)); At[512:1024,1536:2048]=ar.baja(im,ma,512); print('entero alto',alto,'ancho',an,'cubre %.2f'%ma.mean())
Image.fromarray(At.round().astype(np.uint8),'RGBA').save(SAL+'pino.png'); np.savez(SAL+'pino.npz',c0=V[0]['ch'][::3],c1=V[1]['ch'][::3],alto=alto,an=an)
BB=(2/4.,1/2.) # cuadro de corteza
def tronco(X,lados,cortes):
    q=X['Tr'][X['lr']==X['tr']].reshape(-1,3); y0,y1=q[:,1].min(),q[:,1].max(); ys=np.linspace(0,1,cortes+1)**.9*(y1-y0)+y0; C=[];R=[]
    for y in ys: s=q[np.abs(q[:,1]-y)<(y1-y0)/24]; c=s.mean(0) if len(s) else C[-1]; C.append(np.array([c[0],y,c[2]])); R.append(np.linalg.norm((s-c)[:,[0,2]],axis=1).mean() if len(s) else R[-1]*.6)
    R=np.minimum.accumulate(np.maximum(R,.012)); R[0]*=1.25; P=[];N=[];U=[];Cc=[]; C[0][1]=-.35
    for i in range(cortes):
        for a in range(lados):
            for x,c in ((0,0),(1,0),(1,1),(0,0),(1,1),(0,1)): t=(a+c)/lados*2*np.pi; n=np.array([np.cos(t),.05,np.sin(t)]); k=i+x; P.append(C[k]+n*R[k]); N.append(n); U.append([.5+.25*(.02+.5*(a+c)/lados),.5+.5*(.02+.94*((ys[k]-y0)/2.2%1 if False else (k/cortes)))]); Cc.append([1,1,1,.5+.3*min(1,max(0,1-ys[k]/2.))])
    return P,N,U,Cc
def copa(Y,X,nivel,sem):
    r=np.random.default_rng(sem); P=[];N=[];U=[];C=[]; top=max(m['a'][1] for m in Y)+.6; H=X['ch'][:,1].max(); Rm=np.quantile(np.hypot(X['ch'][:,0],X['ch'][:,2]),.98); Y=sorted(Y,key=lambda m:-m['l']*m['an'])
    if nivel==1: # las ramas chicas vecinas se juntan en menos láminas más anchas
        Z=[]; us=set()
        for i,m in enumerate(Y):
            if i in us: continue
            q=[j for j in range(i+1,len(Y)) if j not in us and abs(Y[j]['a'][1]-m['a'][1])<.5 and Y[j]['u']@m['u']>.55][:1]; us|=set(q); e=dict(m)
            if q: o=Y[q[0]]; u=m['u']*m['l']+o['u']*o['l']; e['u']=u/np.linalg.norm(u); e['w']=np.cross(e['u'],[0,1,0]); e['w']/=np.linalg.norm(e['w']); e['n']=np.cross(e['w'],e['u']); e['an']=max(m['an'],o['an'])*1.45; e['l']=max(m['l'],o['l']); e['a']=(m['a']+o['a'])/2
            Z.append(e)
        Y=Z
    for m in Y:
        t=int(np.argmin([abs(np.log((m['l']/m['an'])/a))+r.random()*.35 for a in asp])); x0,y0=(t%4)/4.,(t//4)/2.; s=-1 if r.random()<.5 else 1; l,an=m['l']*1.03,m['an']*1.05; tono=1+r.normal(0,.06); cal=r.normal(0,.04)
        def pto(f,g,h=0.): # a lo largo f, a lo ancho g: la rama cae hacia la punta y hacia las orillas
            return m['a']+m['u']*l*f+m['w']*an*g+m['n']*(m['al']*(.55-1.1*abs(g)**1.5*.8)*min(1,f*3)*.7+h-l*.06*f*f)
        def pon(f,g,ff,gg,n0):
            p=pto(f,g); q=np.array([p[0],0,p[2]]); rr=np.linalg.norm(q); out=q/max(rr,1e-6); n=m['n']*.75+out*.55+m['w']*g*.35+[0,.15,0]; n/=np.linalg.norm(n); borde=np.clip(rr/max(Rm*(1-p[1]/(H+1.2))+.25,.3),0,1); ao=np.clip(.32+.62*borde**1.2+.12*p[1]/H,.25,1); P.append(p);N.append(n);U.append([x0+(.003+.994*ff)/4,y0+(.003+.994*(.5-gg*.5*s))/2]);C.append([tono*(1+cal),tono,tono*(1-cal),ao])
        fs=[0,.5,1] if nivel==0 else [0,1]; gs=[-1,0,1]
        for i in range(len(fs)-1):
            for j in range(2):
                for x,y in ((0,0),(1,0),(1,1),(0,0),(1,1),(0,1)): pon(fs[i+x],gs[j+y],fs[i+x],gs[j+y],0)
        if nivel==0 and m['l']>.55: # una lámina parada para que de lado no se vea plana
            for x,y in ((0,-1),(1,-1),(1,1),(0,-1),(1,1),(0,1)): p=m['a']+m['u']*l*(.04+.92*x)+m['n']*(m['al']*1.5*y-l*.06*x*x+.02)+m['w']*.02; out=np.array([p[0],.25,p[2]]); out/=np.linalg.norm(out); P.append(p);N.append(out*.7+m['n']*.5);U.append([x0+(.003+.994*(.04+.92*x))/4,y0+(.003+.994*(.5-y*.28))/2]);C.append([tono,tono,tono,np.clip(.35+.5*x,.3,1)])
    # punta del árbol
    for a in (0,np.pi/2):
        u=np.array([np.cos(a),0,np.sin(a)]); h=1.3
        for x,y in ((-1,0),(1,0),(1,1),(-1,0),(1,1),(-1,1)): p=np.array([.1,H-h,0])+u*.42*x*(1-.0*y)+[0,h*1.03*y,0]; P.append(p);N.append((lambda n:n/np.linalg.norm(n))(u*x+[0,.9,0]));U.append([(.003+.994*(.5-.0+.5*y-.0))/4 if False else (.01+.98*y)/4,(.5-.45*x)*.5]);C.append([1,1,1,.95])
    return P,N,U,C
def lejos(e=1.,cr=2):
    P=[];N=[];U=[];C=[]
    for a in (0,np.pi/2):
        u=np.array([np.cos(a),0,np.sin(a)])
        for x,y in ((-1,-1),(1,-1),(1,1),(-1,-1),(1,1),(-1,1)): p=u*an*x*e+[0,alto*e*.5*(1+1.01*y),0]; n=u*x*.8+[0,.5,0]+np.cross(u,[0,1,0])*.4; P.append(p);N.append(n/np.linalg.norm(n));U.append([.75+.25*(.004+.992*(x*.5+.5)),.5+.5*(.004+.992*(.5-y*.5))]);C.append([1,1,1,.85])
    return P,N,U,C
_a=At[512:1024,1536:2048,3]>100; EJE=[(np.nonzero(_a[int(511*(1-q))-6 if q>.02 else 500:][:12])[1].mean()/512-.5) if q<.97 else (np.nonzero(_a[:22])[1].mean()/512-.5) for q in (0.,.5,1.)]; EJE[1]=EJE[1]*.3+(EJE[0]+EJE[2])*.35; print('eje',EJE)
def medio(X,e,sem): # de media distancia: el árbol entero en cinco planos cruzados y pisos de ramas inclinadas que los rellenan
    r=np.random.default_rng(sem); P=[];N=[];U=[];C=[]; H=alto*e; A=an*e
    for k in range(4):
        a=k*np.pi/4+.2; u=np.array([np.cos(a),0,np.sin(a)]); s=-1 if k%2 else 1; f=np.cross(u,[0,1,0]); z=.9+.13*r.random()
        for j in range(2):
            for x,y in ((-1,j),(1,j),(1,j+1),(-1,j),(1,j+1),(-1,j+1)): q=y/2; p=u*A*x*z+[0,H*q,0]; n=u*x*.85+[0,.45,0]+f*.1; P.append(p);N.append(n/np.linalg.norm(n));U.append([.75+.25*np.clip(x*s*.5*.96+.5+EJE[y],.004,.996),.5+.5*(.004+.992*(1-q))]);C.append([1,1,1,.42+.42*q])
    for i,(y,l) in enumerate(((.19,.98),(.33,.86),(.47,.70),(.61,.52),(.75,.36))):
        for k in range(5):
            a=k*2*np.pi/5+i*.7+r.normal(0,.12); o=np.array([np.cos(a),0,np.sin(a)]); w=np.array([-o[2],0,o[0]]); L=A*l*(1+r.normal(0,.08)); W=L*.62; t=int(r.integers(0,6)); x0,y0=(t%4)/4.,(t//4)/2.; to=1+r.normal(0,.06)
            for f,g in ((0,0),(1,0),(1,1),(0,0),(1,1),(0,1)): p=np.array([0,H*y,0])+o*L*f+w*W*(g*2-1)*(.35+.65*f)+[0,(-.30 if i<3 else .1)*L*f-.18*L*abs(g*2-1)*f,0]; n=o*.6+[0,.8,0]+w*(g*2-1)*.3; P.append(p);N.append(n/np.linalg.norm(n));U.append([x0+(.003+.994*f)/4,y0+(.003+.994*g)/2]);C.append([to,to,to,.38+.5*f])
    return P,N,U,C
fi={}; B=b''; un=lambda *L:[np.concatenate([np.array(q[i],float) for q in L]).astype('<f4') for i in range(4)]
e1=V[1]['Th'][...,1].max()/alto
D={'pin0_0a':un(tronco(V[0],7,7),copa(M[0],V[0],0,1)),'pin0_0b':un(tronco(V[0],4,2),medio(V[0],1.,2)),'pin0_0c':un(lejos()),'pin1_0a':un(tronco(V[1],7,7),copa(M[1],V[1],0,3)),'pin1_0b':un(tronco(V[1],4,2),medio(V[1],e1,4)),'pin1_0c':un(lejos(e1))}
for k,v in D.items(): fi[k]=[[len(B)+sum(x.nbytes for x in v[:i]),x.shape[0]] for i,x in enumerate(v)]; B+=b''.join(x.tobytes() for x in v); print(k,len(v[0])//3)
open(SAL+'pinos.bin','wb').write(B); json.dump(fi,open(SAL+'pinos.json','w')); print('%.1f s'%(time.time()-t0))
