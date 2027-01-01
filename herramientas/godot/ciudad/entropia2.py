from entropia import *
def reord(a,modo):
    i=a['i']
    if modo=='asis': return a
    if modo=='tri': o=np.lexsort((i.max(1),i.min(1))); i=i[o]
    f=i.reshape(-1); _,pr=np.unique(f,return_index=True); v=f[np.sort(pr)]; m=np.empty(len(a['p']),int); m[v]=np.arange(len(v)); b={k:x[v] for k,x in a.items() if k!='i'}; b['i']=m[i]
    # gira cada triángulo para empezar por su número más chico
    j=b['i'].argmin(1); b['i']=np.stack([b['i'][np.arange(len(j)),(j+q)%3] for q in range(3)],1); return b
def mide(a,junto=True,tri=False):
    P=a['p']; lo,hi=P.min(0),P.max(0); u=a['uv']; s=np.abs(u).max(0); o=lambda v:(v*.5+.5)
    pos=np.c_[np.round((P-lo)/(hi-lo)*65535).astype('<u2'),np.zeros(len(P),'<u2')]; nt=np.round(o(np.c_[a['n'][:,:2],a['t'][:,:2]])*255).astype('u1'); uv=np.round((u/s*.5+.5)*65535).astype('<u2'); c=np.round(a['c']*255).astype('u1')
    vb=pos.tobytes()+nt.tobytes(); ab=np.concatenate([c,uv.view('u1').reshape(-1,4),a['e']],1).tobytes(); ix=a['i'].astype('<u2').tobytes(); return z(vb),z(ab),z(ix)
for pre in 'gdi':
    L=[k for k in ks if k[0]==pre][5::40]; A=[arr(k) for k in L]; nt=sum(len(a['i']) for a in A)
    for m in ('asis','uso','tri'): r=np.sum([mide(reord(a,m)) for a in A],0)/nt; print(pre,m,np.round(r,2),round(r.sum(),2))
