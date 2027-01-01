# reparte las construcciones del campo en cuadros de 160 m, aparta los interiores y prepara los datos que lee la app
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import zonas as zo; from zonas import *
SALC='/ruta/al/taller/mapa/zonas_campo/'; os.makedirs(SALC,exist_ok=True); zo.SAL=SALC; zo.IND.clear();
d=json.load(open(D+'k0_datos.json')); MI=3200.; t0=time.time()
Cu=[dict(c,i=n,casa=q['c']) for n,(q,c) in enumerate((q,c) for q in d['cuadros'] for c in q['cuartos'])]
def casa(p,m=.05): # en qué cuarto queda cada punto
    o=np.full(len(p),-1); 
    for c in Cu: k=(p[:,0]>c['x0']+m)&(p[:,0]<c['x1']-m)&(p[:,2]>c['z0']+m)&(p[:,2]<c['z1']-m)&(p[:,1]>c['y0']+.03)&(p[:,1]<c['h']-.03); o[k]=c['i']
    return o
def reparte(pre,R,k,cen,Z,ao=None):
    i=np.floor((cen[k][:,0]+MI)/Z).astype(int); j=np.floor((cen[k][:,2]+MI)/Z).astype(int); ll=i*1000+j; o=np.argsort(ll,kind='stable'); k=k[o]; ll=ll[o]
    if len(k):
        for q in np.split(np.arange(len(k)),np.nonzero(np.diff(ll))[0]+1): w=ll[q[0]]; escribe(f'{pre}_{w//1000}_{w%1000}',R,k[q],ao)
if __name__=='__main__':
    [os.remove('/ruta/al/taller/mapa/zonas_campo/'+f) for f in os.listdir(SALC)]
    R=dict(np.load(D+'k_luz_op.npz')); O=dict(np.load(D+'k_tri_op.npz')); VI=dict(np.load(D+'k_tri_vi.npz')); CA=dict(np.load(D+'k_tri_ca.npz')); AL=dict(np.load(D+'k_tri_al.npz'))
    R['o']=R['pa']; n0=len(O['p'])
    for X in (R,O,VI,AL):
        m=X['doble'].copy(); E={s:v[m].copy() for s,v in X.items()}; E['n']=-E['n']
        for s in ('p','n','uv','c','ao'):
            if s in E: E[s]=E[s][:,[0,2,1]]
        for s in X: X[s]=np.concatenate([X[s],E[s]])
    cen=R['p'].mean(1); tam,cp=medida(R['p'],R['pz']); de=casa(cen); F=de<0; gr=tam>3.; print('adentro',(~F).sum(),'de',len(F)); tren=np.isin(R['mat'],[127,3,24,18])&(tam>1.2); gr|=tren
    reparte('g',R,np.nonzero(F&gr)[0],cen,160.); reparte('d',R,np.nonzero(F&~gr)[0],cp,80.)
    for b in np.unique(de[de>=0]): escribe(f'i_{b}',R,np.nonzero(de==b)[0])
    # de lejos: las piezas grandes sin partir, con la luz media de cada cara
    ar=np.linalg.norm(np.cross(R['p'][:,1]-R['p'][:,0],R['p'][:,2]-R['p'][:,0]),axis=1)+1e-9; N0=int(R['pa'].max())+1; md=np.bincount(R['pa'],ar*R['ao'].mean(1),N0)/np.maximum(np.bincount(R['pa'],ar,N0),1e-9); ids=np.r_[np.arange(n0),np.nonzero(O['doble'][:n0])[0]]; md=md[ids]
    to,_=medida(O['p'],O['pz']); co=O['p'].mean(1); dO=casa(co); k=np.nonzero((dO<0)&(to>2.6)&~(np.isin(O['mat'],[61])&(to<3)))[0]; la=np.linalg.norm(O['p']-np.roll(O['p'],1,axis=1),axis=2).max(1); mu=k[la[k]>170]; k=k[la[k]<=170]; print('enormes',len(mu))
    ao=np.repeat(md[:,None],3,1).astype(np.float32); reparte('l',O,k,co,160.,ao)
    for X in (VI,CA,AL): X['ao']=np.ones((len(X['p']),3),np.float32)
    dv=casa(VI['p'].mean(1),-.3); reparte('v',VI,np.arange(len(VI['p'])),VI['p'].mean(1),160.); reparte('c',CA,np.arange(len(CA['p'])),CA['p'].mean(1),80.); reparte('a',AL,np.arange(len(AL['p'])),AL['p'].mean(1),160.)
    json.dump(zo.IND,open(SALC+'indice.json','w')); tot=collections.defaultdict(lambda:[0,0,0,0])
    for a,b in zo.IND.items(): t=tot[a[0]]; t[0]+=1; t[1]+=b['v']; t[2]+=b['t']; t[3]=max(t[3],b['t'])
    print({a:b for a,b in tot.items()},'%.1f s'%(time.time()-t0))
