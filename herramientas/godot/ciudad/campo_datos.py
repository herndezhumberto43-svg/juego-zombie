# lo que hay en cada lugar del campo: modelos, piedras y matas, obstáculos, cuartos y lugares para revisar
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
from campo_zonas import *; S=Saco('k0_')
TI=['n04_0','n05_0']+[f'n06_{i}' for i in range(2)]+['n07_0']+[f'n08_{i}' for i in range(4)]+[f'n09_{i}' for i in range(6)]+['n10_0']+[f'n11_{i}' for i in range(3)]+['nopal_0','nopal_1','sagu_0','magu_0']; ix={k:i for i,k in enumerate(TI)}
F=[]; MO=[]; r=np.random.default_rng(4)
for q in d['cuadros']:
    for m in q['md']:
        M=np.array(m[2]).reshape(4,4).T
        if m[0][0]=='n': F.append((M[:3].reshape(-1),ix[f'{m[0]}_{int(m[1])}'],m[5]))
        elif m[7]!=0: MO.append(m)
I=S.I
for mt,gs in ((87,None),(88,None)):
    for k in np.nonzero(I[:,1]==mt)[0]:
        M=S.M[k,:3].copy(); t='magu_0' if mt==88 else ('sagu_0' if S.geo(int(I[k,0]))['p'][:,1].max()>3 else f'nopal_{k%2}'); e={'m':1.05,'s':1.,'n':1.4}[t[0]]; M[:,:3]*=e*r.uniform(.85,1.12); F.append((M.reshape(-1),ix[t],{'m':75,'s':240,'n':110}[t[0]]))
W=np.array([f[0] for f in F],np.float32); T_=np.array([f[1] for f in F],np.uint8); DM=np.array([f[2] for f in F]); c=(np.floor((W[:,11]+3200)/80)*80+np.floor((W[:,3]+3200)/80)).astype(int); o=np.lexsort((T_,c)); W,T_,c,DM=W[o],T_[o],c[o],DM[o]; ini=np.searchsorted(c,np.arange(6401)).astype(np.uint32)
open(D+'k_matas.bin','wb').write(ini.tobytes()+T_.tobytes()+W.astype('<f4').tobytes()); print('matas',len(W),{t:int((T_==i).sum()) for i,t in enumerate(TI)})
json.dump(TI,open(D+'k_matas.json','w'))
P=np.array([[m[2][12],m[2][13]+.3,m[2][14]] for m in MO]); ca=casa(P,-.1)
B={}
for n,q in enumerate(d['cuadros']):
    for b in q['cajas']: k=int((b[2]+b[3])/2+3200)//160*40+int((b[0]+b[1])/2+3200)//160; B.setdefault(k,[]).append([round(float(x),3) for x in b])
json.dump(dict(modelos=[[m[0],int(m[1]),m[2],m[3],m[4],m[5],int(c)] for m,c in zip(MO,ca)],cajas={str(k):v for k,v in B.items()},cuartos=[{s:v for s,v in c.items() if s!='casa'} for c in Cu],revisa=[x for q in d['cuadros'] for x in q['revisa']],cosas=[x for q in d['cuadros'] for x in q['cosas']],pozos=[x for q in d['cuadros'] for x in q['pozos']]),open(D+'k_sitios.json','w'))
print('modelos',len(MO),'en cuartos',(ca>=0).sum(),'cajas',sum(map(len,B.values())),'cuadros',len(B),'max',max(map(len,B.values())))
