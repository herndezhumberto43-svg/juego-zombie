# Nueva Aurora: quita lo que nadie ve (muros pegados, cosas dentro de cosas), calcula el cielo de cada esquina y los mapas de sombra. Uso: na_luz.py junta|luz|mapas
import sys; sys.path[:0]=['/ruta/al/taller/mapa','/ruta/al/taller/mapa/libs']
import campo_sitios as cs; from campo_sitios import *
M_='/ruta/al/taller/mapa/'; U=sorted({(q['c'][1]+20)*40+q['c'][0]+20 for a in (0,1) for q in json.load(open(D+f'n{a}_datos.json'))['cuadros']})
def escena_na():
    R=dict(np.load(D+'n_tri_op.npz')); g=~np.isin(R['mat'],[1999]); L=[R['p'][g].astype(np.float32)]
    for a in (0,1):
        for c in json.load(open(D+f'n{a}_datos.json'))['cuadros']:
            for m in c['md']:
                if m[0][0] in 'evco' or m[0] in('n09','n10'): t=puesto((m[0],m[1],m[2])).astype(np.float32); L.append(t)
    q=np.arange(0,161,5.); x,z=np.meshgrid(q,q); i=np.arange(32*33).reshape(32,33)[:,:-1].ravel(); I=np.concatenate([np.stack([i,i+33,i+34],1),np.stack([i,i+34,i+1],1)])
    for c in U: X=x+c%40*CU-MI; Z=z+c//40*CU-MI; L.append(np.stack([X,alto(X,Z),Z],-1).reshape(-1,3)[I].astype(np.float32))
    return np.concatenate(L)
def monta(O): s=rs.EmbreeScene(); cs._=(s,TriangleMesh(s,O),O)
H16=HEM[::3]
def tapado(a): # parte de los rayos que salen de un punto y pegan por detrás: el punto está encerrado en algo macizo
    P,N=a; s=cs.escena(); o=np.zeros(len(P),np.float32); B=60000; n_=len(H16)
    for i in range(0,len(P),B):
        q,n=P[i:i+B],N[i:i+B]; k=len(q); t=np.where(np.abs(n[:,1:2])<.9,np.cross(n,[0,1,0]),np.cross(n,[1,0,0])); t/=np.linalg.norm(t,axis=1)[:,None]; b=np.cross(n,t); W=(H16[:,0][None,:,None]*t[:,None]+H16[:,1][None,:,None]*b[:,None]+H16[:,2][None,:,None]*n[:,None]).reshape(-1,3).astype(np.float32)
        r=s.run(np.repeat(q,n_,0).astype(np.float32),W,output=1); o[i:i+B]=(((r['Ng']*W).sum(1)>0)&(r['primID']>=0)).reshape(k,n_).mean(1)
    return o
def reparto(pool,f,P,N,cada=60000): c=np.array_split(np.arange(len(P)),max(4,len(P)//cada)); return np.concatenate(pool.map(f,[(P[i],N[i]) for i in c],chunksize=1))
def escondidos(pool,p,n,k): # de los triángulos k, cuáles no asoman por ningún lado: se prueban muchos puntos repartidos por toda la cara, no solo las esquinas
    e=np.linalg.norm(p[k]-np.roll(p[k],1,axis=1),axis=2).max(1); ar=np.linalg.norm(np.cross(p[k][:,1]-p[k][:,0],p[k][:,2]-p[k][:,0]),axis=1)/2; nec=np.clip(np.maximum(ar/.4,e/.35),4,1200).astype(int); i=0
    while True:
        q=np.nonzero(nec>i)[0]
        if not len(q): return k
        u=(.5+.7548776662*(i+np.arange(8)))%1; v=(.5+.5698402910*(i+np.arange(8)))%1; f=u+v>1; u[f]=1-u[f]; v[f]=1-v[f]; w=np.stack([1-u-v,u,v],1)*.97+.01; P=np.einsum('sj,tjc->tsc',w,p[k[q]])+n[k[q]][:,None]*.03; x=reparto(pool,tapado,P.reshape(-1,3),np.repeat(n[k[q]],8,0)).reshape(-1,8).min(1); m=np.ones(len(k),bool); m[q[x<=.7]]=False; k=k[m]; nec=nec[m]; i+=8
def largo(p,pista): # qué tan chico se parte cada triángulo: fino abajo, grande arriba
    y=p[...,1].min(1)-3.; L=np.where(y<9,5.,np.where(y<26,10.,26.)); return np.where(pista,20.,L)
def parte2(R,pista):
    R=dict(R,_q=pista)
    for _ in range(12):
        p=R['p']; e=np.stack([np.linalg.norm(p[:,(i+1)%3]-p[:,i],axis=1) for i in range(3)],1); q=(e>largo(p,R['_q'])[:,None]*1.001).any(1)
        if not q.any(): break
        k=np.nonzero(q)[0]; i=e[k].argmax(1); j=(i+1)%3; h=(i+2)%3; a=np.arange(len(k)); N={}
        for s in KS: v=R[s][k]; X,Y,C=v[a,i],v[a,j],v[a,h]; Mi=(X+Y)/2; N[s]=np.concatenate([np.stack([X,Mi,C],1),np.stack([Mi,Y,C],1)])
        R={s:np.concatenate([R[s][~q],N[s] if s in KS else np.concatenate([R[s][k]]*2)]) for s in R}
    R.pop('_q'); return R
if __name__=='__main__':
    f=sys.argv[1]
    if f=='junta':
        for c in ('op','vi','ca'):
            X=[dict(np.load(D+f'n{a}_tri_{c}.npz')) for a in (0,1)]; np.savez(D+f'n_tri_{c}0.npz',**{s:np.concatenate([x[s] for x in X]) for s in X[0]})
        import shutil; shutil.copy(D+'n_tri_op0.npz',D+'n_tri_op.npz'); O=escena_na(); np.save(D+'n_tapa.npy',O); print('tapan',len(O),'%.1f'%(time.time()-t0)); monta(O); pool=mp.Pool(4)
        R=dict(np.load(D+'n_tri_op0.npz')); p=R['p'].astype(np.float64); n=R['n'].mean(1).astype(np.float64); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]; ce=p.mean(1); ok=~R['doble']
        h=np.ones(len(p),np.float32); i=np.nonzero(ok)[0]; h[i]=reparto(pool,tapado,ce[i]+n[i]*.03,n[i]); cand=np.nonzero(ok&(h>.7))[0]; print('candidatos',len(cand),'%.1f'%(time.time()-t0))
        for j in range(3): q=p[cand,j]*.86+ce[cand]*.14+n[cand]*.03; x=reparto(pool,tapado,q,n[cand]); cand=cand[x>.7]
        n1=len(cand); cand=escondidos(pool,p,n,cand); print('asoman por otro lado',n1-len(cand),'%.1f'%(time.time()-t0))
        q=np.ones(len(p),bool); q[cand]=False; print('se quitan',len(cand),'de',len(p),{int(a):int(b) for a,b in zip(*np.unique(R['capa'][cand],return_counts=True))}); R={s:v[q] for s,v in R.items()}; np.savez(D+'n_tri_op.npz',**R); 
        for c in ('vi','ca'): shutil.copy(D+f'n_tri_{c}0.npz',D+f'n_tri_{c}.npz')
        print('%.1f s'%(time.time()-t0))
    elif f=='luz':
        monta(np.load(D+'n_tapa.npy')); pool=mp.Pool(4); print('escena %.1f'%(time.time()-t0))
        import cuenta_na as cn
        R=dict(np.load(D+'n_tri_op.npz')); R['pa']=np.arange(len(R['p'])); p=R['p'].astype(np.float64); R['den']=cn.casa(p.mean(1)+R['n'].mean(1)*.1,-.06)>=0
        tam=np.linalg.norm(p.max(1)-p.min(1),axis=1); ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1); la=np.linalg.norm(p-np.roll(p,1,axis=1),axis=2).max(1); G=(tam>1.8)&(ar/np.maximum(la,1e-6)>.3)&~R['doble']; A={s:v[G] for s,v in R.items()}; B={s:v[~G] for s,v in R.items()}
        def aoP(P,N,ce): # el cielo que ve cada punto, medido un poco hacia adentro de su cara; los repetidos se calculan una vez
            kk=np.round(np.c_[P*50,N*4,(ce-P)/np.maximum(np.linalg.norm(ce-P,axis=1),1e-6)[:,None]*1.2]).astype(np.int64); _u,ix,inv=np.unique(kk,axis=0,return_index=True,return_inverse=True); v=ce[ix]-P[ix]; l=np.linalg.norm(v,axis=1)[:,None]; Q=P[ix]+v*np.minimum(.12,.12/np.maximum(l,1e-6))*(l>.01)+N[ix]*.03; return reparto(pool,ao,Q,N[ix])[inv.reshape(-1)]
        KA=KS+['ao']
        def corta(R,q,am=None): # parte por la arista más larga
            k=np.nonzero(q)[0]; p=R['p'][k]; e=np.stack([np.linalg.norm(p[:,(i+1)%3]-p[:,i],axis=1) for i in range(3)],1); i=e.argmax(1); j=(i+1)%3; h=(i+2)%3; a=np.arange(len(k)); N={}; kk=[s for s in KA if s in R]
            for s in kk:
                v=R[s][k]; X,Y,C=v[a,i],v[a,j],v[a,h]; Mi=(X+Y)/2 if s!='ao' or am is None else am
                N[s]=np.concatenate([np.stack([X,Mi,C],1),np.stack([Mi,Y,C],1)])
            return {s:np.concatenate([R[s][~q],N[s] if s in N else np.concatenate([R[s][k]]*2)]) for s in R}
        for _ in range(10):
            p=A['p']; y=p[...,1].min(1)-3; L=np.where(y<8,22.,np.where(y<30,44.,80.)); e=np.linalg.norm(p-np.roll(p,1,axis=1),axis=2).max(1); q=e>L
            if not q.any(): break
            A=corta(A,q)
        n3=lambda A:np.repeat(A['n'].mean(1).astype(np.float64)/np.maximum(np.linalg.norm(A['n'].mean(1),axis=1),1e-9)[:,None],3,0)
        A['ao']=aoP(A['p'].reshape(-1,3).astype(np.float64),n3(A),np.repeat(A['p'].astype(np.float64).mean(1),3,0)).reshape(-1,3).astype(np.float32); print('grandes',len(A['p']),'%.1f'%(time.time()-t0)); A['ya']=np.zeros(len(A['p']),bool)
        for v in range(7): # se parte solo donde la luz de en medio no es la que saldría de las esquinas
            k=np.nonzero(~A['ya'])[0]; p=A['p'][k].astype(np.float64); e=np.stack([np.linalg.norm(p[:,(i+1)%3]-p[:,i],axis=1) for i in range(3)],1); i=e.argmax(1); a=np.arange(len(k)); y=p[...,1].min(1)-3; Lm=np.where(A['den'][k],3.2,np.where(y<8,4.5,16.)); ok=e.max(1)>Lm; A['ya'][k[~ok]]=True; k=k[ok]; p=p[ok]; i=i[ok]; a=np.arange(len(k)); ce=p.mean(1); n=A['n'][k].mean(1).astype(np.float64); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
            mi=(p[a,i]+p[a,(i+1)%3])/2; am=aoP(mi,n,ce); ac=reparto(pool,ao,ce+n*.03,n); t=A['ao'][k]; e1=np.abs(am-(t[a,i]+t[a,(i+1)%3])/2); e2=np.abs(ac-t.mean(1)); um=np.where(A['den'][k],.2,np.where(y[ok]<8,.14,.2)); q=np.maximum(e1,e2)>um; A['ya'][k[~q]]=True; z=np.zeros(len(A['ya']),bool); z[k[q]]=True; A=corta(A,z,am[q].astype(np.float32)); print('vuelta',v,len(k),q.sum(),len(A['p']),'%.1f'%(time.time()-t0))
        A.pop('ya'); n=A['n'].mean(1).astype(np.float64); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]; h=reparto(pool,tapado,A['p'].mean(1).astype(np.float64)+n*.03,n); k=escondidos(pool,A['p'].astype(np.float64),n,np.nonzero(h>=.8)[0]); q=np.ones(len(h),bool); q[k]=False; print('pedazos tapados',(h>=.8).sum(),'se quitan',len(k)); A={s:v[q] for s,v in A.items()}; print('quedan',len(A['p']),'chicas',len(B['p']))
        up,ui=np.unique(B['pz'],return_inverse=True); lo=np.full((len(up),3),1e9); hi=-lo; q=B['p'].reshape(-1,3); i3=np.repeat(ui,3); np.minimum.at(lo,i3,q); np.maximum.at(hi,i3,q); top=(lo+hi)/2; top[:,1]=hi[:,1]+.04; a=reparto(pool,ao,top,np.tile([0.,1,0],(len(up),1))); me=(lo+hi)/2; lat=np.zeros(len(up))
        for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)): n2=np.tile([dx,.25,dz],(len(up),1)).astype(float); n2/=np.linalg.norm(n2[0]); lat=np.maximum(lat,reparto(pool,ao,me+np.array([dx,0,dz])*((hi-lo)/2+.03),n2))
        ny=B['n'][...,1]; h=np.clip((B['p'][...,1]-lo[ui,1][:,None])/np.maximum(hi-lo,.05)[ui,1][:,None],0,1); B['ao']=np.where(ny>.5,np.maximum(a,.6*lat)[ui][:,None],lat[ui][:,None]*(.55+.45*h)).astype(np.float32); B['ao'][ny<-.5]*=.5
        R={s:np.concatenate([A[s],B[s]]) for s in A}; np.savez(D+'n_luz_op.npz',**R); print(len(R['p']),'cielo medio',R['ao'].mean(),'%.1f s'%(time.time()-t0))
    elif f=='mapas':
        monta(np.load(D+'n_tapa.npy')); g=2.; X0,Z0,X1,Z1=-2960,500,-1280,3180; X,Z=np.meshgrid(np.arange(X0,X1,g)+g/2,np.arange(Z0,Z1,g)+g/2); h=alto(X,Z); P=np.stack([X.ravel(),np.full(X.size,400.),Z.ravel()],1); H=400-rayos(P,(0,-1,0)).reshape(X.shape); H=np.where((H<h-5)|(H>395),h,np.maximum(H,h)); S=np.full_like(H,-99.)
        for t in np.arange(58,560,2.): # torres: su sombra llega a medio kilómetro
            i,j=DI[1]*t/g,DI[0]*t/g; i,j=int(round(i)),int(round(j)); q=np.full_like(H,-99.); a0,a1=max(0,-i),min(len(H),len(H)-i); b0,b1=max(0,-j),min(H.shape[1],H.shape[1]-j); q[a0:a1,b0:b1]=H[a0+i:a1+i,b0+j:b1+j]-t*TG; S=np.maximum(S,q)
        print('alto máximo',H.max(),'sombra lejana',(S-h>1).mean(),'%.1f'%(time.time()-t0)); LEJ=(S,X0,Z0,g); cs.LEJ=LEJ; pool=mp.Pool(4)
        M={c:o for c,o in pool.imap_unordered(cs.mapa,[int(c) for c in U],chunksize=2) if o is not None}; np.savez_compressed(D+'n_mapas.npz',**{str(c):o for c,o in M.items()}); print('mapas',len(M),'%.1f s'%(time.time()-t0))
