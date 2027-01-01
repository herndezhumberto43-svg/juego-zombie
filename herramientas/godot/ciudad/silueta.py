# versión muy ligera de la ciudad para verla desde el campo o de una punta a otra: de la versión lejana, solo las caras grandes
import json,numpy as np,os; S='/ruta/al/taller/mapa/zonas/'; I=json.load(open(S+'indice.json')); AR=2.2
for k in [k for k in I if k[0]=='m']: I.pop(k); os.remove('/ruta/al/taller/mapa/zonas/'+k+'.bin')
T=(('p','<f4',3),('n','<f4',3),('t','<f4',4),('uv','<f4',2),('c','<f4',4),('e','u1',4)); G={}
for k,v in list(I.items()):
    if k[0]!='l': continue
    _,i,j=k.split('_'); b=open(S+k+'.bin','rb').read(); d=v['d']; V={n:np.frombuffer(b[d[n][0]:d[n][0]+d[n][1]],t).reshape(-1,w) for n,t,w in T}; t=np.frombuffer(b[d['i'][0]:d['i'][0]+d['i'][1]],'<i4').reshape(-1,3); p=V['p'][t]; a=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)/2; t=t[a>AR]
    if not len(t): continue
    u,q=np.unique(t,return_inverse=True); g=G.setdefault((int(i)//4,int(j)//4),[]); g.append(({n:x[u] for n,x in V.items()},q.reshape(-1,3)))
tt=0
for (i,j),g in G.items():
    b=b''; L={}; o=0; ix=[]
    for V,t in g: ix.append(t+o); o+=len(V['p'])
    for n,t,w in T: x=np.concatenate([V[n] for V,_ in g]); L[n]=[len(b),x.nbytes]; b+=x.tobytes()
    t=np.concatenate(ix).astype('<i4'); L['i']=[len(b),t.nbytes]; b+=t.tobytes(); tt+=len(t); open(S+f'm_{i}_{j}.bin','wb').write(b); I[f'm_{i}_{j}']={'d':L,'v':o,'t':len(t)}
json.dump(I,open(S+'indice.json','w')); print('siluetas',len(G),'triángulos',tt)
