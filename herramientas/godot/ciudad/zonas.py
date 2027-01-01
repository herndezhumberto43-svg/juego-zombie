# reparte la ciudad en zonas y las deja listas para Godot: cerca (con rincones), lejos (sencilla), detalle, interiores, vidrio y calcas
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
from carga import *; import time,os,collections; from PIL import Image
t0=time.time(); SAL='/ruta/al/taller/mapa/zonas/'; os.makedirs(SAL,exist_ok=True); g=json.load(open(D+'grupos.json')); capas=json.load(open('/ruta/al/taller/mapa/capas.json'))['capas']; ATL={v['i'] for k,v in capas.items() if k in('letreros','cosas','productos','letreros_en','letras_c')}
Z=60.; DZ=30.; IND={}
idd=np.array([int(x.split(':')[1]) if x.startswith('dentro') else -1 for x in g])
def medida(p,pz):
    u,i=np.unique(pz,return_inverse=True); lo=np.full((len(u),3),1e9); hi=-lo; q=p.reshape(-1,3); j=np.repeat(i,3); np.minimum.at(lo,j,q); np.maximum.at(hi,j,q); return np.linalg.norm(hi-lo,axis=1)[i],((lo+hi)/2)[i]
def escribe(nom,R,k,ao=None):
    n=len(k); 
    if not n: return
    p=R['p'][k].reshape(-1,3); nn=R['n'][k].reshape(-1,3); uv=R['uv'][k].copy(); cp=R['capa'][k].astype(int); a=(R['ao'][k] if ao is None else ao[k]).reshape(-1) if ('ao' in R or ao is not None) else np.ones(n*3)
    for c in np.unique(cp): # las repeticiones enteras sobran: números chicos, más precisión
        m=cp==c
        if c not in ATL: f=np.floor(uv[m].min((1))); uv[m]-=np.floor(uv[m].reshape(-1,2).min(0)) if n<4 or True else 0
    uv=uv.reshape(-1,2); c=np.sqrt(np.clip(R['c'][k].reshape(-1,3),0,1)); e=np.stack([cp,np.round(R['rug'][k]*255),np.round(R['met'][k]*255),np.where(R['luz'][k]>.5,255,0)],1).astype(np.uint8).repeat(3,0)
    q=np.c_[np.round(p*1000),np.round(nn*60),np.round(uv*2048),np.round(c*255),np.round(a*255),e].astype(np.int32); q=np.ascontiguousarray(q); _,pr,inv=np.unique(q.view(np.dtype((np.void,q.dtype.itemsize*q.shape[1]))).reshape(-1),return_index=True,return_inverse=True)
    P=p[pr]; NN=nn[pr]; NN/=np.maximum(np.linalg.norm(NN,axis=1),1e-9)[:,None]; t=np.stack([NN[:,2],0*NN[:,0],-NN[:,0]],1); pl=np.abs(NN[:,1])>.6; t[pl]=[1,0,0]; t-=NN*(t*NN).sum(1)[:,None]; t/=np.maximum(np.linalg.norm(t,axis=1),1e-9)[:,None]
    I=inv.reshape(-1,3); fn=np.cross(p.reshape(-1,3,3)[:,1]-p.reshape(-1,3,3)[:,0],p.reshape(-1,3,3)[:,2]-p.reshape(-1,3,3)[:,0]); mal=(fn*nn.reshape(-1,3,3).mean(1)).sum(1)>0; I=I.copy(); I[mal]=I[mal][:,[0,2,1]] # Godot: el frente gira al revés que en el juego original
    if R['doble'][k].any(): d=R['doble'][k]; 
    b=b''; L={}
    for nm,x in (('p',P.astype('<f4')),('n',NN.astype('<f4')),('t',np.c_[t,np.ones(len(t))].astype('<f4')),('uv',uv[pr].astype('<f4')),('c',np.c_[c,np.clip(a,0,1)][pr].astype('<f4')),('e',e[pr]),('i',I.astype('<i4'))): L[nm]=[len(b),x.nbytes]; b+=x.tobytes()
    open(SAL+nom+'.bin','wb').write(b); IND[nom]={'d':L,'v':len(P),'t':n}
def reparte(pre,R,k,cen,Z,ao=None):
    i=np.floor((cen[k][:,0]+420)/Z).astype(int); j=np.floor((cen[k][:,2]+420)/Z).astype(int); ll=i*1000+j; o=np.argsort(ll,kind='stable'); k=k[o]; ll=ll[o]
    for q in np.split(np.arange(len(k)),np.nonzero(np.diff(ll))[0]+1): w=ll[q[0]]; escribe(f'{pre}_{w//1000}_{w%1000}',R,k[q],ao)
if __name__=='__main__':
    R=dict(np.load(D+'luz_op.npz')); O=dict(np.load(D+'tri_op.npz')); VI=dict(np.load(D+'tri_vi.npz')); CA=dict(np.load(D+'tri_ca.npz'))
    for f in os.listdir(SAL): os.remove('/ruta/al/taller/mapa/zonas/'+f)
    cen=R['p'].mean(1); tam,cp=medida(R['p'],R['pz']); de=idd[R['gr']]; F=de<0; gr=tam>2.6
    # una cara doble se dibuja por los dos lados
    for X in (R,O,VI):
        m=X['doble']&(np.ones(len(X['p']),bool)); E={s:v[m].copy() for s,v in X.items()}; E['n']=-E['n']; E['p']=E['p'][:,[0,2,1]]; E['n']=E['n'][:,[0,2,1]]; E['uv']=E['uv'][:,[0,2,1]]; E['c']=E['c'][:,[0,2,1]]
        if 'ao' in E: E['ao']=E['ao'][:,[0,2,1]]
        for s in X: X[s]=np.concatenate([X[s],E[s]])
        print('dobles',m.sum())
    cen=R['p'].mean(1); tam,cp=medida(R['p'],R['pz']); de=idd[R['gr']]; F=de<0; gr=tam>2.6
    reparte('g',R,np.nonzero(F&gr)[0],cen,Z); ch=(np.isin(R['mat'],[51,52])|(tam<.55)); reparte('d',R,np.nonzero(F&~gr&~ch)[0],cp,DZ); reparte('p',R,np.nonzero(F&~gr&ch)[0],cp,DZ); print('cerca y detalle %.1f'%(time.time()-t0))
    for b in np.unique(de[de>=0]): escribe(f'i_{b}',R,np.nonzero(de==b)[0])
    # lejos: triángulos originales con la luz media de cada cara
    ar=np.linalg.norm(np.cross(R['p'][:,1]-R['p'][:,0],R['p'][:,2]-R['p'][:,0]),axis=1); N0=int(R['pa'].max())+1; s=np.bincount(R['pa'],ar*R['ao'].mean(1),N0); w=np.bincount(R['pa'],ar,N0); med=s/np.maximum(w,1e-9); no=len(np.load(D+'tri_op.npz')['pz']); ext=np.nonzero(np.load(D+'tri_op.npz')['doble'])[0]; med=np.r_[med[:no],med[ext]]
    to,co=medida(O['p'],O['pz']); dO=idd[O['gr']]; co=O['p'].mean(1); k=np.nonzero((dO<0)&(to>1.9)&~((co[:,1]<5)&np.isin(O['mat'],[29,31,20,42,45,35,36,57,73])))[0]
    kk=np.round(np.c_[O['p'][k].reshape(-1,3)*50,O['n'][k].reshape(-1,3)*4]).astype(np.int64); _,inv=np.unique(kk,axis=0,return_inverse=True); inv=inv.reshape(-1); mm=np.repeat(med[k],3); v=(np.bincount(inv,mm)/np.bincount(inv))[inv]; ao=np.ones((len(O['p']),3),np.float32); ao[k]=v.reshape(-1,3); reparte('l',O,k,co,Z,ao)
    VI['ao']=np.ones((len(VI['p']),3),np.float32); CA['ao']=np.ones((len(CA['p']),3),np.float32); q=idd[VI['gr']]<0; reparte('v',VI,np.nonzero(q)[0],VI['p'].mean(1),Z); q=(idd[CA['gr']]<0)&~((np.abs(CA['p'].mean(1)[:,0]+60)<48)&(np.abs(CA['p'].mean(1)[:,2]-60)<48)); reparte('c',CA,np.nonzero(q)[0],CA['p'].mean(1),Z); print('calcas dentro',(~q).sum())
    json.dump(IND,open(SAL+'indice.json','w')); tot=collections.defaultdict(lambda:[0,0,0,0])
    for a,b in IND.items(): t=tot[a[0]]; t[0]+=1; t[1]+=b['v']; t[2]+=b['t']; t[3]=max(t[3],b['t'])
    print({a:b for a,b in tot.items()},'%.1f s'%(time.time()-t0))
