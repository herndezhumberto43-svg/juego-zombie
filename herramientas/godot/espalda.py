# arma colgada en la espalda del protagonista, ya en la postura base del cuerpo (misma cuenta que guarda()/cuelga() en gente.js)
import sys,json; sys.path.insert(0,'/ruta/al/taller/taller')
import numpy as np
from mueve import Mod,mat
from preparar import O,Glb,P
j=json.load(open(O+'w_ak.json')); B=bytearray(open(O+'w_ak.bin','rb').read()); ex=Glb(P+'w_ak.glb').j['scenes'][0].get('extras') or {}; off=ex.get('off',[[0,0,0]]*4); print('off',off)
V=lambda s,k,w:np.frombuffer(B,np.float32,s['datos'][k][1]//4,s['datos'][k][0]).reshape(-1,w)
ps=[V(s,'p',3)+np.array(off[int(s['nodo'][3])],float) for s in j['sup']]; al=np.concatenate(ps); mn,mx=al.min(0),al.max(0); cen=(mn+mx)/2; tam=mx-mn; print('tam',tam)
n=lambda v:v/np.linalg.norm(v); z=n(np.array([.42,-.9,.02])); x=np.array([0,0,-1.]); y=n(np.cross(z,x)); x=n(np.cross(y,z)); R=np.stack([x,y,z],1)
m=Mod('p_m'); p=np.array([.03,0,-.118-tam[0]/2]); 
for s,q in zip(j['sup'],ps):
    w=(m.bp[3]+(p+(q-cen)@R.T)/m.s).astype(np.float32); o=s['datos']['p'][0]; B[o:o+w.nbytes]=w.tobytes()
    for k,c in (('n',3),('t',4)): a=V(s,k,c).copy(); a[:,:3]=a[:,:3]@R.T.astype(np.float32); o=s['datos'][k][0]; B[o:o+a.nbytes]=a.tobytes()
    print(w.min(0),w.max(0))
json.dump(j,open(O+'w_ak_e.json','w')); open(O+'w_ak_e.bin','wb').write(B)
j=json.load(open(O+'n11.json')); j['sup']=j['sup'][:1]; json.dump(j,open(O+'n11.json','w'))
