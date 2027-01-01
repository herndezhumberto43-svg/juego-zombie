import sys; sys.path.insert(0,'.')
from carga import *; import collections
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); sr=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,None)**(1/2.4)-.055)
T=collections.defaultdict(lambda:[0,0,np.zeros(3),collections.Counter()]); CE=collections.Counter(); AR=collections.Counter(); HM=collections.defaultdict(list)
for a in (0,1):
    S=Saco(f'n{a}_'); d=S.d; vc={0:(31,45),1:(27,40)}[a]; f=(42,43)[a]
    for k in range(len(S.I)):
        g,m=S.I[k,0],S.I[k,1]
        if m not in vc and m!=f: continue
        e=d['geos'][g]; G=S.geo(int(g)); z=np.frombuffer(S.b,np.uint32,e['z'][1],e['z'][0]).astype(int); nt=len(G['i']); z=np.unique(z[z<nt]); q=np.r_[z,nt]
        if m==f:
            ce=np.frombuffer(S.b,np.float32,e['ce'][1],e['ce'][0]).reshape(-1,4); c=ce[G['i'][z,0]]; kk=(np.round(c[:,0]*4)+4*(3-np.round(c[:,1]*4))).astype(int); p=G['p'][G['i'][z]]; 
            x=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); ar=np.linalg.norm(x,axis=1)
            for a1,b1 in zip(kk,ar): CE[a1]+=1; AR[a1]+=b1
            continue
        P=G['p'][G['i']].reshape(-1,9).reshape(-1,3,3); lo=np.minimum.reduceat(P.min(1),z,axis=0); hi=np.maximum.reduceat(P.max(1),z,axis=0); C=np.round(sr(G['c'][G['i'][z,0]])*255).astype(int); n=np.diff(q)
        for i in range(len(z)): t=T[('%02x%02x%02x'%tuple(C[i].clip(0,255)),int(m==vc[1]))]; t[0]+=1; t[1]+=n[i]; t[2]+=hi[i]-lo[i]; t[3][int(n[i])]+=1
print('celdas',{k:(CE[k],int(AR[k])) for k in sorted(CE)})
for k,t in sorted(T.items(),key=lambda x:-x[1][1])[:75]: print(k,t[0],t[1],np.round(t[2]/t[0],2),dict(t[3].most_common(4)))
print(len(T))
