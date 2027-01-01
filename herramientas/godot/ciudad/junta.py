# ciudad original -> triángulos en el mundo con capa de textura, color, coordenadas y zona (sin luz todavía)
import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
from carga import *; from PIL import Image; import collections,time
PRE=sys.argv[1] if len(sys.argv)>1 else 'c_'; K=PRE=='k0_' # k0_ = el campo
t0=time.time(); S=Saco(PRE); d=S.d; cap={k:v['i'] for k,v in json.load(open('/ruta/al/taller/mapa/capas.json'))['capas'].items()}
MEDO=dict(asfalto=[.112,.11,.098],tierra=[.286,.234,.138],hojas=[.139,.101,.037],yeso=[.407,.366,.351],yeso2=[.273,.248,.2],concreto=[.093,.095,.089],teja=[.11,.107,.098],tabla=[.082,.058,.044],fa1=[.12,.136,.131],fa2=[.451,.325,.222],fa3=[.428,.267,.152],fa4=[.214,.118,.078],fa5=[.226,.206,.163])
# material original -> (capa, metros por repetición, qué hacer)
MAT={3:('fa2',0),6:('fa3',0),7:('fa1',0),8:('fa5',0),9:('fa4',0),4:('concreto',2.6),5:('metal',2.),10:('torre',0),27:('pintura',3.),28:('tabla',1.2),29:('concreto',2.),30:('tablones',2.2),31:('yeso',2.8),32:('pintura',2.),33:'vidrio',34:('pintura',1.6),35:('duela',2.4),36:('loseta',2.),37:('yeso',3.2),38:('techo',2.4),39:('concreto',2.),40:('mueble',1.4),41:('tapiz',2.),
 20:('mueble',1.3),42:('mueble',1.2),43:('pintura',1.5),44:'cuadro',45:('cosas',(512,0,512,128)),46:('pintura',1.5),47:('pintura',1.2),48:('piel',.7),49:'luz',50:('pintura',1.),51:'producto',52:'producto',53:('yeso2',2.4),54:('yeso',2.8),55:('metal',1.6),56:('metal',1.6),57:('loseta',2.4),58:('yeso',2.8),59:('concreto',2.6),60:('letreros',(0,768,512,85)),66:'letrero1',67:'letrero2',68:'letrero3',69:'letrero4',61:'luz',62:('metal',1.6),63:('metal',1.8),64:'refri',65:('mueble',1.6),
 70:('yeso2',2.4),71:('metal',1.5),72:('metal',1.5),73:('loseta',2.4),74:('mueble',1.4),75:('pintura',.8),76:('concreto',1.),77:'planta',78:('metal',1.5),79:('pintura',1.),80:('metal',1.2),81:('pintura',1.),82:'luz',83:('concreto',2.2),84:('metal',1.6),85:('yeso2',2.4),86:('yeso',2.8),87:('loseta',2.6),88:('metal',1.4),89:('cosas',(256,448,256,256)),90:('metal',1.),91:('tabla',1.1),92:('metal',1.),93:('pintura',1.),94:('pintura',1.),95:('piel',.9),96:None,97:('metal',1.),98:None,99:('pintura',1.),100:('pintura',1.),101:('cosas',(256,384,256,64)),
 102:('piel',.8),103:None,104:None,105:('metal',1.2),106:('cosas',(0,384,256,256)),107:('metal',1.2),108:('lamina',1.2),109:('pintura',1.4),110:('oxido',1.3),111:('letreros',(0,0,1024,768)),116:('metal',1.4),117:'calca',118:('concreto',2.),119:('metal',1.4),120:('duela',2.4),121:None,122:('concreto',2.2),123:('piel',.9),124:('piel',.9),125:('mueble',1.2),126:('piel',.9),127:('cosas',(256,448,256,256)),0:None,1:None,2:None,11:None,25:None,26:None}
if K: # materiales del campo
    Q=json.load(open('/ruta/al/taller/mapa/letras_campo.json')); MAT={int(k):('letras_c',tuple(v)) for k,v in Q.items()}
    MAT.update({0:'sangre',1:('pintura',1.5),2:('concreto',2.),3:('metal',1.6),4:('oxido',1.6),10:('tablones',2.2),11:('loseta',2.4),12:('yeso',2.8),13:'luz',14:('techo',2.4),15:('mueble',1.2),16:'vidrio',17:('tablones',1.6),18:('tabla',1.2),19:('roca',2.),20:('metal',1.),21:('metal',1.4),22:('piel',1.),24:('tabla',1.2),25:('hojas',.9),26:('lamina',1.4),27:('metal',1.4),30:('piel',.8),31:('piel',.9),32:('pintura',1.),33:('piel',.9),34:('piel',.9),36:('concreto',2.6),37:('pintura',2.),38:'mancha',39:('yeso2',2.),40:'vidrio',41:('concreto',2.6),43:('cosas',(512,0,512,128)),44:'refri',45:('metal',1.),46:('yeso2',3.),48:('piel',.8),49:('pintura',1.),51:('pintura',.8),54:('tablones',2.4),55:('concreto',2.),56:('metal',1.),57:('pintura',1.),58:('loseta',2.4),60:('pintura',3.),62:('piel',.8),64:('yeso',2.8),69:('piel',.8),70:('mueble',1.),71:('asfalto',3.2),74:('asfalto',4.),75:('concreto',2.),76:('piel',1.),78:('lamina',2.),79:('pintura',2.),80:('metal',2.),82:('yeso',3.),83:('concreto',2.6),84:('pintura',2.),86:('metal',2.),87:None,88:None,101:('lamina',1.),102:('yeso',2.8),103:('fa1',16.),105:('pintura',1.),107:('piel',.9),108:('pintura',1.),109:'malla',110:('metal',2.),117:('pintura',1.),122:('adoquin',3.),127:('grava',2.),130:('pintura',2.),131:('pintura',2.),132:('oxido',2.),133:('concreto',2.),138:('roca',2.),139:('tabla',1.4),140:('tabla',1.4),141:('tabla',1.4)})
    MAT.update({m:('yeso',2.8) for m in (111,112,113,115,116,120,121,123,124,135)}); falta=[m for m in range(len(d['mats'])) if m not in MAT]; assert not falta,falta
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); prom={}
def tmed(i):
    if i not in prom: a=np.asarray(Image.open(f'{D}{PRE}t{i}.png').convert('RGBA')).astype(float)/255; w=a[...,3:]; prom[i]=(lin(a[...,:3])*w).reshape(-1,3).sum(0)/max(w.sum(),1e-6)
    return prom[i]
def color(m):
    M=d['mats'][m]; c=np.array(M['col'] or [1,1,1]); o=M['piel']
    if o and o.get('modo')=='foto': return np.array(MEDO[o['t']])*np.array(o.get('color',[1,1,1]))
    if M['map'] and M['map']['i']!=3: c=c*tmed(M['map']['i'])
    return c*np.array(o['osc']) if o and 'osc' in o else c
if K: _h=lin(np.asarray(Image.open('/ruta/al/taller/mapa/pinta_letras_c.png').convert('RGB')).astype(float)/255); FON={int(k):np.median(_h[v[1]:v[1]+v[3],v[0]:v[0]+v[2]].reshape(-1,3),0) for k,v in Q.items()}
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
        if not K and int(m) in(89,127): C[:]=.95
        if capa=='letras_c' and m not in(23,61): # el texto va en las caras de enfrente; cantos, tapas y fondo, del color del letrero
            an=np.abs(N.mean(1)[:,1]); aw=.5*ar[ok]; fr=an<.7; fr&=aw>(.3*aw[fr].max() if fr.any() else 0); lisa=~fr; capa3=np.where(lisa,cap['pintura'],cap['letras_c']); C[:,lisa]=FON[int(m)]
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
    elif q=='malla': clase='al'; capa='pintura'; X=W; uv=np.stack([np.where(np.abs(WN.mean(2)[...,0:1])>.6,X[...,2],X[...,0]),-X[...,1]],-1); C[:]=[.30,.31,.30]
    elif q in('sangre','mancha'): clase='ca'; capa='pintura'; v=rng.choice([0,1,14],n) if q=='sangre' else np.full(n,12); uv=np.stack([(v%4)[:,None,None]/4+np.clip(U[None,...,0],0,1)/4,(v//4)[:,None,None]/4+(1-np.clip(U[None,...,1],0,1))/4],-1); C[:]=1; rug=.5
    elif q=='calca': clase='ca'; capa='pintura'; uv=np.broadcast_to(U[None],(n,)+U.shape).copy(); uv[...,1]=1-uv[...,1]; C[:]=1; rug=.6
    if suelto and clase=='op': C*=rng.uniform(.9,1.08,(n,1,1,1))
    nt=n*len(P); KA=np.full((n,len(P)),cap[capa],np.int16)
    if q=='producto' and int(m)==52: KA[:]=capa2; W,WN,uv,C,KA=[z[:,~quita] for z in (W,WN,uv,C,KA)]; nt=n*KA.shape[1]
    if capa=='letras_c' and m not in(23,61): KA[:]=capa3
    ids=np.repeat(ks,KA.shape[1]); nT=KA.shape[1]; gr=S.I[ids,2]
    R=dict(p=W.reshape(-1,3,3),n=WN.reshape(-1,3,3),uv=uv.reshape(-1,3,2),c=np.clip(C.reshape(-1,3,3),.012,1 if fl==1. and capa in('cosas','letreros','productos','torre','letras_c') else .78),capa=KA.reshape(-1),rug=np.full(nt,rug),met=np.full(nt,min(met,1)),luz=np.full(nt,1-fl),pz=ids,gr=gr,mat=np.full(nt,int(m)),doble=np.full(nt,lado==2))
    SAL[clase].append(R)
gn=np.array(d['grupos']); usa=np.array([x.startswith(('world','mundo','dentro','campo')) for x in gn])[S.I[:,2]]&(S.I[:,3]==1)
# los invisibles de los interiores no se exportan; lo demás se junta por pareja forma-material
k=np.nonzero(usa)[0]; llave=S.I[k,0]*1000+S.I[k,1]; o=np.argsort(llave,kind='stable'); k=k[o]; llave=llave[o]; cor=np.nonzero(np.diff(llave))[0]+1
for ks in np.split(k,cor): proc(int(S.I[ks[0],0]),int(S.I[ks[0],1]),ks)
if K: # rayas de la pista del aeropuerto
    F=[(250+i*40,-720.6,270+i*40,-719.4) for i in range(20)]+[(242,-741.4,1058,-740.8),(242,-699.2,1058,-698.6)]+[(a,z,a+22,z+1.8) for a in(246,1032) for z in np.arange(-737,-703,4.2) if abs(z+719.1)>3]; n=len(F); p=np.array([[[a,9.125,b],[a,9.125,e],[c_,9.125,e],[a,9.125,b],[c_,9.125,e],[c_,9.125,b]] for a,b,c_,e in F],np.float64).reshape(-1,3,3); m_=len(p); nn=np.zeros_like(p); nn[...,1]=1
    SAL['op'].append(dict(p=p,n=nn,uv=p[...,[0,2]]/2.,c=np.full((m_,3,3),.5),capa=np.full(m_,cap['pintura'],np.int16),rug=np.full(m_,.8),met=np.zeros(m_),luz=np.zeros(m_),pz=np.repeat(np.arange(n),2)+900000,gr=np.zeros(m_,int),mat=np.full(m_,37),doble=np.zeros(m_,bool)))
for c,L in SAL.items():
    R={q:np.concatenate([x[q] for x in L]) for q in L[0]}; R={q:(v.astype(np.float32) if v.dtype==np.float64 else v) for q,v in R.items()}; np.savez(D+('k_' if K else '')+f'tri_{c}.npz',**R); print(c,len(R['p']),{int(a):int(b) for a,b in zip(*np.unique(R['capa'],return_counts=True))})
K or json.dump(d['grupos'],open(D+'grupos.json','w')); print('%.1f s'%(time.time()-t0))
