import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
from carga import *; import collections
S=Saco('n0_'); d=S.d; A=collections.defaultdict(lambda:[0,0,np.zeros(3)]); col=collections.defaultdict(collections.Counter)
for mt in range(len(d['mats'])):
    M=d['mats'][mt]
    ks=np.nonzero(S.I[:,1]==mt)[0]
    if not len(ks): continue
    for k in ks[:400]:
        e=d['geos'][S.I[k,0]]; G=S.geo(int(S.I[k,0])); nt=len(G['i'])
        z=np.frombuffer(S.b,np.uint32,e['z'][1],e['z'][0]).astype(int) if e.get('z') else np.array([0]); z=np.unique(z); z=z[z<nt]; f=np.r_[z,nt]
        for a,b in zip(f[:-1],f[1:]):
            p=G['p'][G['i'][a:b]].reshape(-1,3); t=p.max(0)-p.min(0); K=(mt,b-a); q=A[K]; q[0]+=1; q[1]+=b-a; q[2]+=t
            if G['c'] is not None and q[0]<3000: col[K][tuple(np.round(G['c'][G['i'][a,0]],2))]+=1
for K,q in sorted(A.items(),key=lambda x:-x[1][1])[:45]: print(K,'n',q[0],'tri',q[1],'tam',np.round(q[2]/q[0],2),[(tuple(float(x) for x in c),n) for c,n in col[K].most_common(3)])
