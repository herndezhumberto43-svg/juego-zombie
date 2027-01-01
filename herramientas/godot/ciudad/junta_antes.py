# ciudad original -> triángulos en el mundo con capa de textura, color, coordenadas y zona (sin luz todavía)
import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
from carga import *; from PIL import Image; import collections,time
t0=time.time(); S=Saco('c_'); d=S.d; cap={k:v['i'] for k,v in json.load(open('/ruta/al/taller/mapa/capas.json'))['capas'].items()}
MEDO=dict(asfalto=[.112,.11,.098],tierra=[.286,.234,.138],hojas=[.139,.101,.037],yeso=[.407,.366,.351],yeso2=[.273,.248,.2],concreto=[.093,.095,.089],teja=[.11,.107,.098],tabla=[.082,.058,.044],fa1=[.12,.136,.131],fa2=[.451,.325,.222],fa3=[.428,.267,.152],fa4=[.214,.118,.078],fa5=[.226,.206,.163])
# material original -> (capa, metros por repetición, qué hacer)
MAT={3:('fa2',0),6:('fa3',0),7:('fa1',0),8:('fa5',0),9:('fa4',0),4:('concreto',2.6),5:('metal',2.),10:('torre',0),27:('pintura',3.),28:('tabla',1.2),29:('concreto',2.),30:('tablones',2.2),31:('yeso',2.8),32:('pintura',2.),33:'vidrio',34:('pintura',1.6),35:('duela',2.4),36:('loseta',2.),37:('yeso',3.2),38:('techo',2.4),39:('concreto',2.),40:('mueble',1.4),41:('tapiz',2.),
 20:('mueble',1.3),42:('mueble',1.2),43:('pintura',1.5),44:'cuadro',45:('cosas',(512,0,512,128)),46:('pintura',1.5),47:('pintura',1.2),48:('piel',.7),49:'luz',50:('pintura',1.),51:'producto',52:'producto',53:('yeso2',2.4),54:('yeso',2.8),55:('metal',1.6),56:('metal',1.6),57:('loseta',2.4),58:('yeso',2.8),59:('concreto',2.6),60:('letreros',(0,768,512,85)),66:'letrero1',67:'letrero2',68:'letrero3',69:'letrero4',61:'luz',62:('metal',1.6),63:('metal',1.8),64:'refri',65:('mueble',1.6),
 70:('yeso2',2.4),71:('metal',1.5),72:('metal',1.5),73:('loseta',2.4),74:('mueble',1.4),75:('pintura',.8),76:('concreto',1.),77:'planta',78:('metal',1.5),79:('pintura',1.),80:('metal',1.2),81:('pintura',1.),82:'luz',83:('concreto',2.2),84:('metal',1.6),85:('yeso2',2.4),86:('yeso',2.8),87:('loseta',2.6),88:('metal',1.4),89:('cosas',(256,448,256,256)),90:('metal',1.),91:('tabla',1.1),92:('metal',1.),93:('pintura',1.),94:('pintura',1.),95:('piel',.9),96:None,97:('metal',1.),98:None,99:('pintura',1.),100:('pintura',1.),101:('cosas',(256,384,256,64)),
 102:('piel',.8),103:None,104:None,105:('metal',1.2),106:('cosas',(0,384,256,256)),107:('metal',1.2),108:('lamina',1.2),109:('pintura',1.4),110:('oxido',1.3),111:('letreros',(0,0,1024,768)),116:('metal',1.4),117:'calca',118:('concreto',2.),119:('metal',1.4),120:('duela',2.4),121:None,122:('concreto',2.2),123:('piel',.9),124:('piel',.9),125:('mueble',1.2),126:('piel',.9),127:('cosas',(256,448,256,256)),0:None,1:None,2:None,11:None,25:None,26:None}
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); prom={}
def tmed(i):
    if i not in prom: a=np.asarray(Image.open(f'{D}c_t{i}.png').convert('RGBA')).astype(float)/255; w=a[...,3:]; prom[i]=(lin(a[...,:3])*w).reshape(-1,3).sum(0)/max(w.sum(),1e-6)
    return prom[i]
def color(m):
    M=d['mats'][m]; c=np.array(M['col'] or [1,1,1]); o=M['piel']
    if o and o.get('modo')=='foto': return np.array(MEDO[o['t']])*np.array(o.get('color',[1,1,1]))
    if M['map'] and M['map']['i']!=3: c=c*tmed(M['map']['i'])
    return c*np.array(o['osc']) if o and 'osc' in o else c
rng=np.random.default_rng(3); SAL=collections.defaultdict(list) # clase -> listas
def caja(uv,r,l=1024): x,y,w,h=r; u=np.clip(uv,0,1); return np.stack([(x+2+(w-4)*u[...,0])/l,(y+2+(h-4)*(1-u[...,1]))/l],-1) # en three v=0 es abajo
def proc(g,m,ks):
    q=MAT.get(int(m),('pintura',1.5))
    if q is None: return
    G=S.geo(g); I=G['i']; P=G['p'][I].astype(np.float64); a,b,c=P[:,0],P[:,1],P[:,2]; fn=np.cross(b-a,c-a); ar=np.linalg.norm(fn,axis=1); ok=ar>1e-9
    if not ok.all(): I=I[ok]; P=P[ok]
    N=G['n'][I].astype(np.float64); U=G['u'][I].astype(np.float64) if G['u'] is not None else np.zeros(P.shape[:2]+(2,)); VC=G['c'][I].astype(np.float64) if G['c'] is not None and d['mats'][m]['vc'] else None
    lado=d['mats'][m]['lado']; M=S.M[ks]; n=len(ks); L=M[:,:3,:3]; W=np.einsum('kij,tcj->ktci',L,P)+M[:,None,None,:3,3]; NI=np.linalg.inv(L).transpose(0,2,1); WN=np.einsum('kij,tcj->ktci',NI,N); WN/=np.maximum(np.linalg.norm(WN,axis=-1,keepdims=True),1e-9)
    esc=np.linalg.norm(L,axis=1) # largo de cada eje local
    base=color(m); C=np.broadcast_to(base,(n,len(P),3,3)).copy()*S.C[ks][:,None,None,:]
    if VC is not None: C*=VC[None]
    Mt=d['mats'][m]; rug=Mt.get('r') or .8; met=Mt.get('me') or 0.; fl=1.; clase='op'; capa=None; suelto=n>1 or len(P)<60
    if isinstance(q,tuple) and not isinstance(q[1],tuple):
        capa,mt=q
        if mt==0: uv=np.broadcast_to(U[None],(n,)+U.shape).copy(); uv[...,1]=1-uv[...,1]
        else:
            if suelto: X=P[None]*esc[:,None,None,:]; Q=np.broadcast_to(N.mean(1)[None],(n,len(P),3))
            else: X=W; Q=WN.mean(2)
            k=np.abs(Q); eje=np.where(k[...,1]>.6,1,np.where(k[...,0]>k[...,2],0,2)); s=np.sign(np.take_along_axis(Q,eje[...,None],-1))[...,0]; e=eje[...,None]; sg=s[...,None]
            u=np.where(e==1,X[...,0],np.where(e==0,-X[...,2]*sg,X[...,0]*sg)); v=np.where(e==1,X[...,2],-X[...,1])
            if capa=='techo': v=np.where(e==1,v,v/np.maximum(.3,np.sqrt(1-Q[...,1:2]**2)))
            uv=np.stack([u,v],-1)/mt
            if capa in('mueble','tabla') and suelto: # la veta corre a lo largo de la pieza
                ext=uv.max((1,2))-uv.min((1,2)); gi=ext[:,0]>ext[:,1]*1.3; uv[gi]=uv[gi][...,::-1]
            if suelto: uv+=rng.random((n,1,1,2))*(1 if capa not in('loseta','azulejo') else 0)
    elif isinstance(q,tuple):
        capa,r=q; uv=np.broadcast_to(caja(U,r)[None],(n,)+U.shape).copy(); C[:]=1; rug=.75; met=0
        if int(m)==111: pass
        if int(m)==89 or int(m)==127: C[:]=.95
    elif q=='vidrio': clase='vi'; capa='pintura'; uv=np.zeros((n,)+U.shape)
    elif q=='luz': capa='pintura'; uv=np.zeros((n,)+U.shape); C[:]=[.75,.74,.68]; fl=.0; rug=.4
    elif q=='planta': capa='hojas'; uv=np.broadcast_to(U[None]*1.5,(n,)+U.shape)+rng.random((n,1,1,2)); C[:]=[.10,.13,.045]; rug=.9
    elif q=='cuadro': # solo la cara de enfrente lleva pintura
        capa='cosas'; v=rng.integers(0,4,n); uv=np.stack([caja(U,((j%2)*256,(j//2)*192,256,192)) for j in v]); C[:]=1; rug=.55
    elif q=='refri': capa='cosas'; v=rng.integers(0,2,n); uv=np.stack([caja(U,(512+j*256,128,256,512)) for j in v]); C[:]=.9; rug=.12; fl=1.
    elif q[:7]=='letrero': j=int(q[7:]); capa='letreros'; uv=np.broadcast_to(caja(U,((j%2)*512,768+(j//2)*85,512,85))[None],(n,)+U.shape).copy(); C[:]=1; rug=.7
    elif q=='producto':
        capa='productos'; v=rng.integers(0,64,n); uv=np.stack([(v%8)[:,None,None]*128.+4+120*np.clip(U[None,...,0],0,1),(v//8)[:,None,None]*128.+4+120*(1-np.clip(U[None,...,1],0,1))],-1)/1024; C[:]=1; rug=.55; met=0
        if int(m)==52: tapa=np.abs(N.mean(1)[:,1])>.7; quita=N.mean(1)[:,1]<-.7; capa2=np.where(tapa,cap['metal'],cap['productos']); C[:,tapa]=[.42,.42,.41]; rug=.4; met=.25
    elif q=='calca': clase='ca'; capa='pintura'; uv=np.broadcast_to(U[None],(n,)+U.shape).copy(); uv[...,1]=1-uv[...,1]; C[:]=1; rug=.6
    if suelto and clase=='op': C*=rng.uniform(.9,1.08,(n,1,1,1))
    nt=n*len(P); K=np.full((n,len(P)),cap[capa],np.int16)
    if q=='producto' and int(m)==52: K[:]=capa2; W,WN,uv,C,K=[z[:,~quita] for z in (W,WN,uv,C,K)]; nt=n*K.shape[1]
    ids=np.repeat(ks,K.shape[1]); nT=K.shape[1]; gr=S.I[ids,2]
    R=dict(p=W.reshape(-1,3,3),n=WN.reshape(-1,3,3),uv=uv.reshape(-1,3,2),c=np.clip(C.reshape(-1,3,3),.012,1 if fl==1. and capa in('cosas','letreros','productos','torre') else .78),capa=K.reshape(-1),rug=np.full(nt,rug),met=np.full(nt,min(met,1)),luz=np.full(nt,1-fl),pz=ids,gr=gr,mat=np.full(nt,int(m)),doble=np.full(nt,lado==2))
    SAL[clase].append(R)
gn=np.array(d['grupos']); usa=np.array([x.startswith(('world','mundo','dentro')) for x in gn])[S.I[:,2]]&(S.I[:,3]==1)
# los invisibles de los interiores no se exportan; lo demás se junta por pareja forma-material
k=np.nonzero(usa)[0]; llave=S.I[k,0]*1000+S.I[k,1]; o=np.argsort(llave,kind='stable'); k=k[o]; llave=llave[o]; cor=np.nonzero(np.diff(llave))[0]+1
for ks in np.split(k,cor): proc(int(S.I[ks[0],0]),int(S.I[ks[0],1]),ks)
for c,L in SAL.items():
    R={q:np.concatenate([x[q] for x in L]) for q in L[0]}; R={q:(v.astype(np.float32) if v.dtype==np.float64 else v) for q,v in R.items()}; np.savez(D+f'tri_{c}.npz',**R); print(c,len(R['p']),{int(a):int(b) for a,b in zip(*np.unique(R['capa'],return_counts=True))})
json.dump(d['grupos'],open(D+'grupos.json','w')); print('%.1f s'%(time.time()-t0))
