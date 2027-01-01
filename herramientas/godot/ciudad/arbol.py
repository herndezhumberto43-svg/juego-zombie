# de una jacaranda real (Poly Haven, CC0; 3.8 millones de triángulos) saca árboles ligeros: tronco simplificado + racimos de hojas fotografiados en láminas
import sys,json,time; sys.path.append('/ruta/al/taller/arbol/lib')
import numpy as np, numba as nb, fast_simplification as fs; from PIL import Image
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; from scipy.ndimage import gaussian_filter as gf
from scipy.cluster.vq import kmeans2
A='/ruta/al/taller/arbol/jac/'; SAL='/ruta/al/taller/arbol/'; E=.45; rng=np.random.default_rng(7); t0=time.time()
def lee():
    g=json.load(open(A+'j.gltf')); b=np.memmap(A+'jacaranda_tree.bin',np.uint8); R=[]
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; n=a['count']*w; return np.frombuffer(b[o:o+n*np.dtype(t).itemsize].tobytes(),t).reshape(-1,w)
    for p in g['meshes'][0]['primitives']: R.append((acc(p['attributes']['POSITION'])*E,acc(p['indices']).reshape(-1,3).astype(np.int64),acc(p['attributes']['TEXCOORD_0']),acc(p['attributes']['NORMAL'])))
    return R # ramas, tronco, hojas
def partes(P,I):
    q=np.round(P*4000).astype(np.int64); _,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.reshape(-1); J=inv[I]; n=inv.max()+1; k,l=cc(coo_matrix((np.ones(len(J)*2),(np.r_[J[:,0],J[:,1]],np.r_[J[:,1],J[:,2]])),shape=(n,n)),directed=False); return k,l[J[:,0]]
@nb.njit(cache=True)
def pinta(S,UV,sh,tex,alf,img,z,N):
    H,W=tex.shape[0],tex.shape[1]
    for t in range(len(S)):
        x0,y0,d0=S[t,0]; x1,y1,d1=S[t,1]; x2,y2,d2=S[t,2]; ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(ar)<1e-9: continue
        a=max(0,int(np.floor(min(x0,x1,x2)))); b=min(N-1,int(np.ceil(max(x0,x1,x2)))); c=max(0,int(np.floor(min(y0,y1,y2)))); d=min(N-1,int(np.ceil(max(y0,y1,y2))))
        for y in range(c,d+1):
            for x in range(a,b+1):
                px=x+.5; py=y+.5; w1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/ar; w2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/ar; w0=1-w1-w2
                if w0<-.001 or w1<-.001 or w2<-.001: continue
                dd=w0*d0+w1*d1+w2*d2
                if dd<=z[y,x]: continue
                u=w0*UV[t,0,0]+w1*UV[t,1,0]+w2*UV[t,2,0]; v=w0*UV[t,0,1]+w1*UV[t,1,1]+w2*UV[t,2,1]; u-=np.floor(u); v-=np.floor(v); i=min(W-1,int(u*W)); j=min(H-1,int(v*H))
                if alf[j,i]<110: continue
                z[y,x]=dd; s=sh[t]
                for k in range(3): img[y,x,k]=tex[j,i,k]*s
def base(n): n=n/np.linalg.norm(n); u=np.cross([0,1,0],n) if abs(n[1])<.95 else np.cross([0,0,1],n); u/=np.linalg.norm(u); return u,np.cross(n,u),n
def foto(L,c,n,r,N=1024,rr=None): # L: [(tri p, uv, nor, tex, alfa)]; mira desde n hacia c, cuadro de medio lado r
    u,v,w=base(np.asarray(n,float)); z=np.full((N,N),-1e9); img=np.zeros((N,N,3)); rx,ry=(r,r) if rr is None else rr
    for P,U,Nn,tex,alf in L:
        q=P-c; S=np.stack([(q@u/rx*.5+.5)*N,(.5-q@v/ry*.5)*N,q@w],-1); nm=Nn.mean(1); nm/=np.maximum(np.linalg.norm(nm,axis=1),1e-9)[:,None]; l=np.abs(nm@((w*.6+v*.8)/1.0)); dep=np.clip(.5+S[:,:,2].mean(1)/(2*max(rx,ry)),0,1); pinta(S,U,(.55+.45*l)*(.42+.7*dep),tex,alf,img,z,N)
    m=z>-1e8; return img,m
def baja(img,m,M): # a la mitad, con color extendido fuera de la hoja para que no salgan orillas negras
    k=img.shape[0]//M; a=m.reshape(M,k,M,k).mean((1,3)); c=(img*m[...,None]).reshape(M,k,M,k,3).sum((1,3))/np.maximum(m.reshape(M,k,M,k).sum((1,3)),1)[...,None]; w=(a>0).astype(float); q=c.copy()
    for s in (1,2,4,8,24): g=gf(w,s); f=np.stack([gf(c[...,i]*w,s) for i in range(3)],-1)/np.maximum(g,1e-6)[...,None]; falta=(w==0)&(g>1e-3); q[falta]=f[falta]; c=q.copy(); w=np.maximum(w,falta)
    return np.dstack([np.clip(c,0,255),np.clip(a*1.15,0,1)*255])
def simple(P,I,n): # soldar y simplificar
    q=np.round(P*3000).astype(np.int64); _,pr,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); Q=P[pr]; J=inv.reshape(-1)[I]; J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])]; o,f=fs.simplify(Q.astype(np.float32),J.astype(np.int32),target_count=min(n,len(J)),agg=6); return o,f
def normales(P,I): f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P); [np.add.at(n,I[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
if __name__=='__main__':
    (Pr,Ir,Ur,Nr),(Pt,It,Ut,Nt),(Ph,Ih,Uh,Nh)=lee(); tx=lambda f:np.asarray(Image.open(A+f+'.jpg').convert('RGB'),np.float64); leaf=tx('leaves_diff'); alf=np.asarray(Image.open(A+'leaves_alpha.png').convert('L')).astype(np.uint8); bark=tx('trunk_diff'); ram=tx('branches_diff'); lleno=np.full(bark.shape[:2],255,np.uint8)
    kr,lr=partes(Pr,Ir); kh,lh=partes(Ph,Ih); Tr=Pr[Ir]; Th=Ph[Ih]; ch=Th.mean(1); cen=np.stack([np.bincount(lh,ch[:,i],kh)/np.bincount(lh,minlength=kh) for i in range(3)],1); print('hojas',kh,'ramas',kr,'%.1f s'%(time.time()-t0))
    # ramas gruesas: área / largo
    ar=.5*np.linalg.norm(np.cross(Tr[:,1]-Tr[:,0],Tr[:,2]-Tr[:,0]),axis=1); S=np.bincount(lr,ar,kr); lo=np.full((kr,3),1e9); hi=-lo; np.minimum.at(lo,lr,Tr.min(1)); np.maximum.at(hi,lr,Tr.max(1)); lar=np.linalg.norm(hi-lo,axis=1); rad=S/np.maximum(lar,1e-6)/6.28; o=np.argsort(-S); print('ramas: radio y largo',[(round(rad[i],3),round(lar[i],2)) for i in o[:40]])
    json.dump(dict(t=time.time()-t0),open(SAL+'x.json','w'))
    C0=cen.mean(0); hm=ch.max(0); hn=ch.min(0); print('copa',hn.round(2),hm.round(2),C0.round(2)); rk=.6
    # seis racimos de zonas pobladas, vistos desde afuera
    from scipy.spatial import cKDTree
    T=cKDTree(cen); cnt=np.array([len(x) for x in T.query_ball_point(cen[::60],rk*.8)]); cand=cen[::60][np.argsort(-cnt)[:260]]; sel=[cand[0]]
    while len(sel)<26: d=np.min([np.linalg.norm(cand-s,axis=1) for s in sel],0); sel.append(cand[np.argmax(d)])
    def centra(c): # al centro del macizo de hojas
        for _ in range(12): c=cen[T.query_ball_point(c,rk*.72)].mean(0)
        return c
    sel=[centra(c) for c in sel]; At=np.zeros((1024,2048,4)); cr=np.stack([np.bincount(lr,Tr.mean(1)[:,i],kr)/np.maximum(np.bincount(lr,minlength=kr),1) for i in range(3)],1); rh=rng.random(kh); rr_=rng.random(kr)
    prop=[]
    for c in sel:
        d=np.linalg.norm(cen-c,axis=1); ok=(d<rk*(.72+.34*rh))&(rng.random(kh)<.3); k=ok[lh]; dr=np.linalg.norm(cr-c,axis=1); kk=((dr<rk*(.6+.3*rr_))&(lar<rk*1.5))[lr]; n=(c-C0)*[1,.5,1]; n=n/np.linalg.norm(n)+[0,.35,0]
        im,m=foto([(Th[k],Uh[Ih[k]].astype(float),Nh[Ih[k]].astype(float),leaf,alf),(Tr[kk],Ur[Ir[kk]].astype(float),Nr[Ir[kk]].astype(float),ram,lleno)],c,n,rk); fil=m[250:774].mean(1); prop.append((np.quantile(fil,.12)+.3*m.mean(),im,m,ok.sum())) # sin franjas vacías a media lámina
    prop.sort(key=lambda z:-z[0])
    for i,(pu,im,m,nh) in enumerate(prop[:6]): At[(i//4)*512:(i//4)*512+512,(i%4)*512:(i%4)*512+512]=baja(im,m,512); print('racimo',i,'hojas',nh,'cubre %.2f puntos %.2f'%(m.mean(),pu))
    At[512:1024,1024:1536]=np.dstack([np.asarray(Image.fromarray(bark.astype(np.uint8)).resize((512,512),Image.LANCZOS),float),np.full((512,512),255.)])
    # el árbol entero de lado, para lejos
    alto=max(hm[1],Pt[:,1].max()); an=max(hm[0]-hn[0],hm[2]-hn[2])*.5*1.03; cc_=np.array([(hm[0]+hn[0])/2,alto/2,(hm[2]+hn[2])/2]); im,m=foto([(Th,Uh[Ih].astype(float),Nh[Ih].astype(float),leaf,alf),(Tr,Ur[Ir].astype(float),Nr[Ir].astype(float),ram,lleno),(Pt[It],Ut[It].astype(float),Nt[It].astype(float),bark,lleno)],cc_,[0,0,1],1,rr=(an,alto/2*1.02)); At[512:1024,1536:2048]=baja(im,m,512); print('entero %.2f'%m.mean(),'alto',alto,'ancho',an)
    Image.fromarray(At.round().astype(np.uint8),'RGBA').save(SAL+'atlas.png'); np.savez(SAL+'medio.npz',cen=cen,C0=C0,hm=hm,hn=hn,alto=alto,an=an,cc=cc_,gr=o[:60],rad=rad,lar=lar,rk=rk)
    # madera: el tronco simplificado y las ramas gruesas como tubos que siguen la rama real
    _,cu=np.unique(It.reshape(-1),return_inverse=True); nc,lc=cc(coo_matrix((np.ones(len(It)*2),(np.r_[It[:,0],It[:,1]],np.r_[It[:,1],It[:,2]])),shape=(len(Pt),len(Pt))),directed=False); KT=cKDTree(Pt)
    def tronco(n):
        p,f=simple(Pt,It,n); nn=normales(p,f); c=p[f].mean(1); _,q=KT.query(c); ca=lc[q]; P=p[f].reshape(-1,3); N=nn[f].reshape(-1,3); U=np.zeros((len(P),2)); ca3=np.repeat(ca,3)
        for k in np.unique(ca): m=ca3==k; v=np.nonzero(lc==k)[0]; _,w=cKDTree(Pt[v]).query(P[m]); U[m]=Ut[v[w]]
        return P,N,np.clip(U,.004,.996)
    from scipy.sparse.csgraph import dijkstra
    def esqueleto(paso): # cada ramaje se corta en rebanadas por su distancia al tronco; cada pedazo suelto de rebanada es un nudo
        R=[]; Y=Pt[::3]
        for b in o[:24]:
            if rad[b]<.012: continue
            q=Tr[lr==b]; V=q.reshape(-1,3); _,pr,inv=np.unique(np.round(V*4000).astype(np.int64),axis=0,return_index=True,return_inverse=True); V=V[pr]; J=inv.reshape(-1).reshape(-1,3); ed=np.r_[J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]]; w=np.linalg.norm(V[ed[:,0]]-V[ed[:,1]],axis=1)+1e-6; G=coo_matrix((w,(ed[:,0],ed[:,1])),shape=(len(V),len(V))).tocsr()
            dt,cu_=cKDTree(Y).query(V); sem=np.nonzero(dt<=dt.min()+.02)[0]; D=dijkstra(G,directed=False,indices=sem,min_only=True); B_=np.floor(np.where(np.isfinite(D),D,0)/paso).astype(int); mis=B_[ed[:,0]]==B_[ed[:,1]]; nn,ln=cc(coo_matrix((np.ones(mis.sum()),(ed[mis,0],ed[mis,1])),shape=(len(V),len(V))),directed=False)
            n_=np.bincount(ln); C=np.stack([np.bincount(ln,V[:,i])/n_ for i in range(3)],1); niv=np.zeros(nn,int); niv[ln]=B_; pa=np.full(nn,-1); x=ed[~mis]; a_,b_=ln[x[:,0]],ln[x[:,1]]; f=niv[a_]>niv[b_]; a_,b_=np.where(f,b_,a_),np.where(f,a_,b_); pa[b_]=a_
            if dt.min()>.9: print('  suelta',round(dt.min(),2)); continue
            rz=np.bincount(ln[sem]).argmax(); anc=Y[cu_[np.argmin(dt)]]; fu=C[rz]-anc; C=np.r_[C,[anc-fu/max(np.linalg.norm(fu),1e-6)*.05]]; pa[rz]=nn; pa=np.r_[pa,-1]; niv=np.r_[niv,-1]; n_=np.r_[n_,99]; nn+=1; Y=np.r_[Y,V[::3]]
            ax=C-C[np.maximum(pa,0)]; ax[pa<0]=[0,1,0]; ax/=np.maximum(np.linalg.norm(ax,axis=1),1e-6)[:,None]; d=V-C[ln]; pe=np.linalg.norm(d-(d*ax[ln]).sum(1)[:,None]*ax[ln],axis=1); ra=np.bincount(ln,pe,nn)/n_; ra[-1]=ra[rz]*1.1; R.append((C,ra,pa,niv,n_))
        return R
    def tubos(paso,lados,cupo):
        R=esqueleto(paso); P=[];N=[];U=[]; L=[]
        for r,(C,ra,pa,niv,n_) in enumerate(R):
            for i in np.argsort(niv): # una rama nunca engorda hacia la punta
                if pa[i]>=0: ra[i]=min(ra[i],ra[pa[i]])
            L+=[(ra[i]-1e-4*niv[i],r,i) for i in range(len(C)) if pa[i]>=0 and n_[i]>5]
        L.sort(reverse=True); L=L[:cupo]; hay=set()
        for _,r,i in sorted(L,key=lambda z:R[z[1]][3][z[2]]): # sin pedazos sueltos
            if R[r][3][R[r][2][i]]<0 or (r,R[r][2][i]) in hay: hay.add((r,i))
        L=[z for z in L if (z[1],z[2]) in hay]; con={(r,R[r][2][i]) for _,r,i in L}; print('  ramas',len(L),'radio menor %.3f'%L[-1][0],end=' '); an={}
        def anillo(r,i,dr,u0):
            u=u0-dr*(u0@dr); u/=np.linalg.norm(u); w=np.cross(dr,u); t=np.arange(lados+1)/lados*2*np.pi; return np.cos(t)[:,None]*u+np.sin(t)[:,None]*w
        for _,r,i in sorted(L,key=lambda z:(z[1],R[z[1]][3][z[2]])):
            C,ra,pa,niv,n_=R[r]; j=pa[i]; d=C[i]-C[j]; h=np.linalg.norm(d); d/=max(h,1e-6); u0=an[(r,j)] if (r,j) in an else np.cross(d,[.3,.1,.9]); q0=anillo(r,j,d,u0); an[(r,i)]=q0[0]; fin=(r,i) not in con; r0=min(ra[j],ra[i]*1.35); r1=ra[i]*(.35 if fin else 1); p0=C[j]; p1=C[i]+(d*h*.4 if fin else 0)
            hijos=[c for c in np.nonzero(pa==i)[0] if (r,c) in hay]
            q1=q0
            if hijos: g=max(hijos,key=lambda c:ra[c]); e=C[g]-C[i]; e/=max(np.linalg.norm(e),1e-6); e=e+d; e/=np.linalg.norm(e); q1=anillo(r,i,e,q0[0])
            k0=(r,j,'a'); base_=an.get(k0) if k0 in an and R[r][1][i]>=ra[j]*.6 else None; A0=(p0+q0*r0,q0) if base_ is None else base_; A1=(p1+q1*r1,q1); an[(r,i,'a')]=A1; v0=(niv[i]*.37)%.5
            for a in range(lados):
                for x,c in ((0,0),(1,0),(1,1),(0,0),(1,1),(0,1)): K=(A0,A1)[x]; P.append(K[0][a+c]); N.append(K[1][a+c]); U.append([.03+.9*(v0+x*min(h/3.,.5)),.02+.10*(a+c)/lados])
        print('tri',len(P)//3); return np.array(P),np.array(N),np.array(U)
    # hojas: el árbol real se agrupa en racimos; cada uno son dos láminas cruzadas
    def copa(K,f,semilla,quita=0.,tope=2.4):
        r_=np.random.default_rng(semilla); mu,lb=kmeans2(cen[::4],K,seed=semilla,minit='++'); P=[];N=[];U=[];C=[]; q4=cen[::4]; piso_=C0-[0,2.2,0]
        for i in range(K):
            m=q4[lb==i]
            if len(m)<6 or r_.random()<quita: continue
            c=m.mean(0); r=np.clip(np.quantile(np.linalg.norm(m-c,axis=1),.9)*f,.5,tope); d=(c-C0)*[1,.6,1]; d/=np.linalg.norm(d)+1e-6; n1=d+r_.normal(0,.35,3)+[0,.35,0]; u,v,n1=base(n1); g=r_.normal(0,.35); u,v=u*np.cos(g)+v*np.sin(g),v*np.cos(g)-u*np.sin(g); prof=np.clip(np.linalg.norm((c-C0)/((hm-hn)/2)),0,1); ao=.45+.55*prof**1.3*np.clip(.55+.45*(c[1]-hn[1])/(hm[1]-hn[1])*1.3,0,1.1); tono=1+r_.normal(0,.07); cal=r_.normal(0,.05)
            for a,b in ((u,v),(n1*.9+u*.45,v)):
                a=a/np.linalg.norm(a); t=r_.integers(0,6); x0,y0=(t%4)/4.,(t//4)/2.; s=-1 if r_.random()<.5 else 1
                for x,y in ((-1,-1),(1,-1),(1,1),(-1,-1),(1,1),(-1,1)): p=c+(a*x*s+b*y)*r; n=p-piso_; n/=np.linalg.norm(n); P.append(p); N.append(n); U.append([x0+(.003+.994*(x*.5+.5))/4,y0+(.003+.994*(.5-y*.5))/2]); C.append([tono*(1+cal),tono,tono*(1-cal),np.clip(ao,.3,1)])
        print('  copa',K,'tri',len(P)//3); return np.array(P),np.array(N),np.array(U),np.array(C)
    def junta(mad,cop):
        P=[];N=[];U=[];C=[]
        for p,n,u in mad: P.append(p);N.append(n);U.append(np.c_[.5+.25*u[:,0],.5+.5*u[:,1]]);C.append(np.c_[np.ones((len(p),3)),np.clip(.55+.45*(1-np.clip((p[:,1]-2.5)/3.5,0,1)),.5,1)])
        for p,n,u,c in cop: P.append(p);N.append(n);U.append(u);C.append(c)
        return [np.concatenate(x).astype('<f4') for x in (P,N,U,C)]
    def lejos_(): # dos láminas cruzadas con la foto del árbol entero
        P=[];N=[];U=[];C=[]
        for a in (0,np.pi/2):
            u=np.array([np.cos(a),0,np.sin(a)])
            for x,y in ((-1,-1),(1,-1),(1,1),(-1,-1),(1,1),(-1,1)): p=np.array([cc_[0],0,cc_[2]])*(0 if y<0 else 0)+u*an*x+[0,alto*.5*(1+1.02*y),0]; n=p-[0,2.5,0]; n=n/np.linalg.norm(n); P.append(p+[.1,0,0]);N.append(n);U.append([.75+.25*(.004+.992*(x*.5+.5)),.5+.5*(.004+.992*(.5-y*.5))]);C.append([1,1,1,.85])
        return [np.array(x).astype('<f4') for x in (P,N,U,C)]
    tA,tB=tronco(520),tronco(330); rA,rB=tubos(.42,5,135),tubos(.42,3,95); M={'arb0_0a':junta([tA,rA],[copa(230,1.2,3,0.,1.15)]),'arb0_0b':junta([tB,rB],[copa(70,1.3,4,0.,1.7)]),'arb1_0a':junta([tA,rA],[copa(220,1.15,5,.4,1.1)]),'arb1_0b':junta([tB,rB],[copa(68,1.3,6,.36,1.7)]),'arb0_0c':lejos_()}; M['arb1_0c']=M['arb0_0c']; fi={}; B=b''
    tr=tronco(170)[0].astype('<f4')
    for k,v in M.items(): fi[k]=[[len(B)+sum(x.nbytes for x in v[:i]),x.shape[0]] for i,x in enumerate(v)]; B+=b''.join(x.tobytes() for x in v); print(k,len(v[0])//3)
    fi['choca']=[[len(B),len(tr)]]; B+=tr.tobytes(); open(SAL+'arboles.bin','wb').write(B); json.dump(fi,open(SAL+'arboles.json','w')); print('%.1f s'%(time.time()-t0))
