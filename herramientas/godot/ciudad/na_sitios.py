# lo que hay en Nueva Aurora (coches, postes, cuartos, lugares para revisar, plantas, árboles y bolsas) se suma a lo del campo
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import numpy as np,json,collections,os,shutil; import cuenta_na as cn
D='/ruta/al/taller/mapa/datos/'; r=np.random.default_rng(6)
for a,b in (('k_matas.json','k_matas0.json'),('k_matas.bin','k_matas0.bin')):
    if not os.path.exists(D+b): shutil.copy(D+a,D+b)
S=json.load(open(D+'k_sitios0.json')); N=[json.load(open(D+f'n{a}_datos.json')) for a in (0,1)]; Q=[q for n in N for q in n['cuadros']]; U={(q['c'][0]+20,q['c'][1]+20) for q in Q}; NC0=len(S['cuartos'])
en=lambda x,z:(int((x+3200)//160),int((z+3200)//160)) in U
# plantas: las de esos cuadros se cambian por las nuevas
TI=json.load(open(D+'k_matas0.json')); ix={k:i for i,k in enumerate(TI)}; b=open(D+'k_matas0.bin','rb').read(); n=int(np.frombuffer(b,'<u4',1,6400*4)[0]); T=np.frombuffer(b,np.uint8,n,6401*4); W=np.frombuffer(b,'<f4',n*12,6401*4+n).reshape(-1,12)
MD=[m for q in Q for m in q['md']]; P=np.array([[m[2][12],m[2][13]+.3,m[2][14]] for m in MD]); ca=cn.casa(P,-.1); k=np.array([not en(w[3],w[11]) for w in W]); print('plantas de antes',n,'quedan',k.sum())
F=[(np.array(m[2]).reshape(4,4).T[:3].reshape(-1),ix[f'{m[0]}_{int(m[1])}']) for m,c in zip(MD,ca) if m[0][0]=='n' and c<0]; W=np.concatenate([W[k],np.array([f[0] for f in F],np.float32)]); T=np.concatenate([T[k],np.array([f[1] for f in F],np.uint8)])
c=(np.floor((W[:,11]+3200)/80)*80+np.floor((W[:,3]+3200)/80)).astype(int); o=np.lexsort((T,c)); W,T,c=W[o],T[o],c[o]; ini=np.searchsorted(c,np.arange(6401)).astype(np.uint32); open(D+'k_matas.bin','wb').write(ini.tobytes()+T.tobytes()+W.astype('<f4').tobytes()); json.dump(TI,open(D+'k_matas.json','w')); print('plantas',len(W),'nuevas',len(F))
# modelos
MO=[m for m in S['modelos'] if not en(m[2][12],m[2][14])]; n0=len(MO); nc=collections.Counter()
for m,c in zip(MD,ca):
    if m[0][0]=='n' and c<0: continue
    MO.append([m[0],int(m[1]),m[2],m[3],m[4],m[5],int(c)+NC0 if c>=0 else -1]); nc['dentro' if c>=0 else 'fuera']+=1
# bolsas: de cada montón quedan unas cuantas, un poco más grandes
B=np.array([x for a in (0,1) for x in json.load(open(D+f'n{a}_sueltos.json'))['bolsas']]); G=collections.defaultdict(list); [G[(round(x[0]/3),round(x[2]/3))].append(x) for x in B]; nb=0
for g in G.values():
    for x in g[:max(1,int(round(len(g)*.45)))]:
        e=r.uniform(1.1,1.45); a=r.uniform(0,6.28); s_,c_=np.sin(a)*e,np.cos(a)*e; MO.append(['bolsa',0,[c_,0,-s_,0,0,e,0,0,s_,0,c_,0,x[0],max(3.0,x[1]-x[4]/2)+.06,x[2],1],None,0,45.,-1]); nb+=1
ids={(m[0],m[1]) for m in MO}; print('modelos',n0,'+',dict(nc),'bolsas',nb,'de',len(B),'tipos',len(ids)); assert len(ids)<256
# cajas por cuadro de 160 m
C={k:v for k,v in S['cajas'].items() if (int(k)%40,int(k)//40) not in U}
for q in Q:
    for b in q['cajas']: k=str(int((b[2]+b[3])/2+3200)//160*40+int((b[0]+b[1])/2+3200)//160); C.setdefault(k,[]).append([round(float(x),3) for x in b])
Cu=S['cuartos']+[{**{s:v for s,v in c.items()},'i':NC0+i} for i,c in enumerate(cn.Cu)]
RE=[x for x in S['revisa'] if not en(x[1],x[3])]+[x for q in Q for x in q['revisa']]; PO=S['pozos']+[[t[0],t[1],3.04] for q in Q for t in q['tapas']]
json.dump(dict(modelos=MO,cajas=C,cuartos=Cu,revisa=RE,cosas=S['cosas'],pozos=PO),open(D+'k_sitios.json','w')); print('cajas',sum(map(len,C.values())),'máximo',max(map(len,C.values())),'cuartos',len(Cu),'revisar',len(RE),'pozos',len(PO))
# árboles: los de esos cuadros más los de las banquetas y el parque
AR=[[x[0],x[1],x[2],x[3],x[3]*r.uniform(.94,1.08),r.uniform(-3.1,3.1),0.] for a in (0,1) for x in json.load(open(D+f'n{a}_sueltos.json'))['arboles']]; json.dump(AR,open(D+'n_arboles.json','w')); print('árboles nuevos',len(AR))
