from cuenta_na import *; import collections
R=dict(np.load(D+'n_tri_op.npz')); p=R['p'].astype(np.float64); n=R['n'].mean(1); c=p.mean(1); de=casa(c+n*.1,-.06); dd=de>=0; print('dentro con tolerancia',dd.sum(),'fuera',(~dd).sum())
w=np.nonzero(~dd)[0]; u,i,ct=np.unique(R['pz'][w],return_inverse=True,return_counts=True); lo=np.full((len(u),3),1e9); hi=-lo; j=np.repeat(i,3); q=p[w].reshape(-1,3); np.minimum.at(lo,j,q); np.maximum.at(hi,j,q); t=np.round(np.sort(hi-lo,axis=1),1); f=np.zeros(len(u),int); f[i]=w
C=collections.defaultdict(lambda:[0,0,0.]); 
for k in range(len(u)): a=R['mat'][f[k]]%100 if False else (nc[int(R['capa'][f[k]])],int(ct[k])); C[a][0]+=1; C[a][1]+=ct[k]; C[a][2]+=hi[k][1]-3
for a,b in sorted(C.items(),key=lambda x:-x[1][1])[:45]: m=[k for k in range(0)]; print(a,b[0],b[1],'y %.0f'%(b[2]/b[0]))
# ejemplos de medidas de los grupos grandes
key=np.array([R['capa'][f[k]]*1000+min(ct[k],999) for k in range(len(u))]); rg=np.random.default_rng(1)
for a,b in sorted(C.items(),key=lambda x:-x[1][1])[:16]:
    z=np.nonzero(key==capas[a[0]]['i']*1000+min(a[1],999))[0]; s=rg.choice(z,6); print(a,[(t[k].tolist(),np.round(lo[k]).astype(int).tolist()) for k in s])
