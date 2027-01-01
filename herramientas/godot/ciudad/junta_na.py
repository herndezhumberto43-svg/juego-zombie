# Nueva Aurora -> triángulos con superficie, color y coordenadas, en el mismo formato que la ciudad y el campo. Uso: junta_na.py 0|1
import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
A=int(sys.argv[1]); M_='/ruta/al/taller/mapa/'; sys.argv=['junta.py',f'n{A}_']
src=open(M_+'junta.py').read().split("gn=np.array(d['grupos'])")[0]; assert src.count('m not in(23,61)')==2; exec(src.replace('m not in(23,61)','m not in SINC'))
from na_mats import sig; QC=json.load(open(M_+'letras_campo.json')); n0=json.load(open(D+'n0_datos.json')); LN=json.load(open(M_+'letras_na.json'))
T0={0:('oxido',1.6),2:('pintura',1.5),3:('metal',1.6),4:('concreto',2.),5:('yeso',2.8),6:('loseta',2.4),7:('yeso',2.8),8:'luz',9:('techo',2.4),10:('mueble',1.2),11:'vidrio',12:('tablones',1.6),13:('tablones',2.2),15:('tabla',1.2),14:('metal',1.4),16:('metal',1.4),17:('letras_c',tuple(QC['23'])),20:('piel',1.),23:('roca',2.),24:('metal',1.),32:('adoquin',3.),33:('asfalto',4.),34:'copa',38:'sangre',42:'fach',43:'azotea',44:'anun',46:'verde',47:'luz',48:'mercancia',31:'color',45:'raya',50:'vidrio',52:('piel',.8)}
T0.update({k:('yeso',2.8) for k in (18,21,25,27,28,30,35,36,37)}); T0.update({k:('techo',2.4) for k in (19,22,26,29)}); T0.update({k:('yeso2',2.4) for k in (40,41,49,51)})
porsig={}
for k,v in T0.items(): porsig.setdefault(sig(n0,n0['mats'][k]),{})[n0['mats'][k]['po']]=v
MAT={}; SINC=set(); FON={}
_h=lin(np.asarray(Image.open(M_+'pinta_letras_c.png').convert('RGB')).astype(float)/255); fon=lambda v:np.median(_h[v[1]:v[1]+v[3],v[0]:v[0]+v[2]].reshape(-1,3),0)
LET={(0,1):'5',(0,39):'8',(1,33):'6',(1,37):'7',(1,38):'9',(1,52):'28',(1,53):'29'}; ORD={0:{13:('tablones',2.2),15:('tabla',1.2)},1:{11:('tablones',2.2),13:('tabla',1.2)}}[A]
for i,Mt in enumerate(d['mats']):
    if (A,i) in LET: v=tuple(QC[LET[A,i]]); MAT[i]=('letras_c',v); FON[i]=fon(v); continue
    if i in ORD: MAT[i]=ORD[i]; continue
    s=porsig.get(sig(d,Mt)); assert s,(i,Mt); MAT[i]=s.get(Mt['po'],next(iter(s.values())))
    if MAT[i]==T0[17]: SINC.add(i)
print({i:MAT[i] for i in MAT if isinstance(MAT[i],str)})
ESP={'copa','fach','azotea','anun','verde','mercancia','color','raya'}; NP=[10_000_000*(A+1)]; ARB=[]; BOL=[]
def sale(clase,p,n,uv,c,capa,rug,met,pz,m,doble=False,luz=0.):
    q=len(p); SAL[clase].append(dict(p=p,n=n,uv=uv,c=np.clip(c,.012,1),capa=np.broadcast_to(np.asarray(capa,np.int16),q).copy(),rug=np.broadcast_to(np.float64(rug),q).copy(),met=np.broadcast_to(np.float64(met),q).copy(),luz=np.full(q,luz),pz=pz,gr=np.zeros(q,int),mat=np.full(q,m),doble=np.full(q,doble)))
def tri3(P,N,mt): # repetición por metros según hacia dónde mira cada cara
    k=np.abs(N.mean(1)); e=np.where(k[:,1]>.6,1,np.where(k[:,0]>k[:,2],0,2)); s=np.sign(np.take_along_axis(N.mean(1),e[:,None],1))[:,0]; e=e[:,None]; s=s[:,None]
    u=np.where(e==1,P[...,0],np.where(e==0,-P[...,2]*s,P[...,0]*s)); v=np.where(e==1,P[...,2],-P[...,1]); mt=np.asarray(mt,float).reshape(-1,1) if np.ndim(mt) else mt; return np.stack([u/mt,v/mt],-1)
# fachadas: celda de antes -> superficie, metros por repetición y color medio; tienda = franja de la hoja
CELL=[[12,21.6],[12,21.6],[12,21.6],[14,18],[14,18],[12,20],[13,15],[13,15],[8,14.4],[13,15],[14,18],[12,16],[9,4.6],[9,4.6],[9,4.6],[16,16]]
au=lin(np.asarray(Image.open('/home/user/juego-zombie/juego/fotos/aurora.jpg').convert('RGB')).astype(float)/255); md=[au[(k//4)*512:(k//4)*512+512,(k%4)*512:(k%4)*512+512].reshape(-1,3).mean(0) for k in range(12)]; print('color de fachadas',np.round(md,3).tolist())
W_=json.load(open(M_+'capas.json'))['W']; hoja=Image.open('/ruta/al/taller/app48/tex/ciudad_c.webp').convert('RGB'); it=cap['torre']; mto=lin(np.asarray(hoja.crop((it%W_*1024,it//W_*1024,it%W_*1024+1024,it//W_*1024+1024))).astype(float)/255).reshape(-1,3).mean(0)
FA={0:('torre',16,36),1:('torre',16,36),2:('torre',16,36),3:('fa1',14,20),4:('fa5',14,18),5:('fa3',16,32),6:('fa4',13,7.5),7:('fa4',13,7.5),8:('fa2',13,28),9:('fa3',16,32),10:('fa1',14,20),11:('fa2',13,28),12:('tienda',0),13:('tienda',1),14:('tienda',2),15:('yeso2',2.4,2.4)}
CF=[(md[k] if k<12 else np.ones(3))*(1/mto if k<3 else 1) for k in range(16)]; CF[15]=np.array([.20,.085,.055]); CF=[c*(1.25 if k<3 else 1.1 if k<12 else 1) for k,c in enumerate(CF)]
CAPAF=np.array([cap[FA[k][0]] for k in range(16)])
# piezas de color liso -> de qué están hechas
H=lambda s:'%02x%02x%02x'%tuple(s); HC={'5a5e62':('metal',1.6,.5,.5),'2a2c2e':('metal',1.4,.6,.4),'4a3a2a':('tabla',1.2,.85,0),'7a3e2c':('yeso2',2.4,.9,0),'b8b0a0':('concreto',2.6,.9,0),'c8bca4':('concreto',2.6,.85,0),'b8a070':('concreto',2.6,.9,0),'4a5058':('concreto',2.6,.8,0),'3a4046':('metal',3.,.45,.3),'6a4e36':('tablones',1.6,.9,0),'7a5a3a':('tablones',1.6,.9,0),'5a4430':('tabla',1.4,.9,0),'5a3a2a':('yeso2',2.4,.9,0),'9a968c':('concreto',2.,.9,0),'3a2418':('tabla',1.2,.7,0),'22303a':('metal',2.,.25,.5),'2a4a32':('pintura',1.,.6,.1),'a82018':('pintura',1.,.55,.1)}
LONA={'2a5a32','5a2a4a','1e3a5a','b8862a','2a2a2a','8a1a14'}; CONT={'8a7a2a','6a6a6a','4a6a3a','8a3a24','2a5a7a'}; BRON={'5a6e5a','4e5e4a','56705a','6f8a74'}
def esfera(c,r): # cuerpo redondo de 24 caras
    a=np.arange(6)*np.pi/3; an=lambda f:np.stack([np.cos(a)*np.cos(f),np.full(6,np.sin(f)),np.sin(a)*np.cos(f)],1); R=[an(-.5),an(.55)]; up=np.array([0,1.,0]); T=[]
    for i in range(6): j=(i+1)%6; T+=[(R[0][i],R[1][i],R[1][j]),(R[0][i],R[1][j],R[0][j]),(R[1][i],up,R[1][j]),(R[0][i],R[0][j],-up)]
    n=np.array(T); return n*r+c,n/np.maximum(np.linalg.norm(n/r*r.min(),axis=-1,keepdims=True),1e-9)
def anillo(c,r,h):
    a=np.arange(11)*np.pi/5; P=np.stack([np.cos(a),0*a,np.sin(a)],1); T=[]; N=[]; y=np.array([0,h,0])
    for i in range(10): p,q=P[i]*r+c,P[i+1]*r+c; T+=[(p-y,p+y,q+y),(p-y,q+y,q-y)]; N+=[(P[i],P[i],P[i+1]),(P[i],P[i+1],P[i+1])]
    return np.array(T),np.array(N)
def especial(k,kd):
    g,m=int(S.I[k,0]),int(S.I[k,1]); G=S.geo(g); M=S.M[k]; assert np.allclose(M,np.eye(4)) or kd=='mercancia',(kd,M); I=G['i']; P=G['p'][I].astype(np.float64); N=G['n'][I].astype(np.float64); U=G['u'][I].astype(np.float64); C=G['c'][I].astype(np.float64) if G['c'] is not None else np.ones(P.shape); nt=len(I)
    if kd=='mercancia':
        P=np.einsum('ij,tcj->tci',M[:3,:3],P)+M[:3,3]; t=0; B=[]; u3=U[:,2,0]; uv=[]; ks=[]
        lleva=[]
        while t<nt: # cajas de 12 caras y latas de 24
            n=12 if abs(u3[t]-1)<.01 else 24; lleva.append((t,n)); t+=n
        for (t,n) in lleva:
            if rng.random()<.55: continue # ya saquearon
            r=np.arange(t,t+n); ab=N[r].mean(1)[:,1]<-.7; r=r[~ab]; v=rng.integers(0,64); tp=N[r].mean(1)[:,1]>.7; q=np.stack([(v%8)*128.+4+120*np.clip(U[r][...,0]*(2 if n==24 else 1)%1.0001,0,1),(v//8)*128.+4+120*(1-np.clip(U[r][...,1],0,1))],-1)/1024; ks.append(r); uv.append(q); B.append(tp&(n==24))
        if not ks: return
        r=np.concatenate(ks); uv=np.concatenate(uv); ta=np.concatenate(B); c=np.ones((len(r),3,3)); c[ta]=.42; NP[0]+=1; sale('op',P[r],N[r],uv,c,np.where(ta,cap['metal'],cap['productos']),np.where(ta,.4,.55),np.where(ta,.25,0.),np.full(len(r),NP[0]),m); return
    e=d['geos'][g]; z=np.frombuffer(S.b,np.uint32,e['z'][1],e['z'][0]).astype(int); z=np.unique(z[z<nt]); n=np.diff(np.r_[z,nt]); ip=np.repeat(np.arange(len(z)),n); lo=np.minimum.reduceat(P.min(1),z,axis=0); hi=np.maximum.reduceat(P.max(1),z,axis=0); pz=ip+NP[0]; NP[0]+=len(z)
    if kd=='copa':
        for i in range(0,len(z)-1,2): h=(hi[i,1]-lo[i,1])/2; s=h/1.7; ce=(lo[i]+hi[i])/2; ARB.append([ce[0],ce[1]-4*s,ce[2],s])
        return
    if kd=='fach':
        ce=np.frombuffer(S.b,np.float32,e['ce'][1],e['ce'][0]).reshape(-1,4)[I[:,0]]; k_=(np.round(ce[:,0]*4)+4*(3-np.round(ce[:,1]*4))).astype(int); uv=np.zeros((nt,3,2)); c=C*np.array(CF)[k_][:,None,:]
        for q in np.unique(k_):
            w=k_==q; f=FA[q]; u=U[w].copy()
            if f[0]=='tienda': uv[w]=np.stack([u[...,0],(f[1]+.995-np.clip(u[...,1],0,1.08)/1.08*.985)/3.0029],-1) # la franja completa
            else: uv[w]=np.stack([u[...,0]*CELL[q][0]/f[1],-u[...,1]*CELL[q][1]/f[2]],-1)
        vi=k_<3; sale('op',P,N,uv,np.clip(c,0,1),CAPAF[k_],np.where(vi,.22,np.where(CAPAF[k_]==cap['tienda'],.5,.85)),np.where(vi,.25,0),pz,m); return
    if kd=='azotea': sale('op',P,N,tri3(P,N,3.),C*np.array([.155,.15,.135]),cap['concreto'],.95,0,pz,m); return
    if kd=='verde': sale('op',P,N,tri3(P,N,3.),C*np.array([.125,.128,.052]),cap['prado'],.95,0,pz,m); return
    if kd=='anun':
        cu=(np.minimum.reduceat(U.min(1),z,axis=0)+np.maximum.reduceat(U.max(1),z,axis=0))/2; px=cu[:,0]*2048; py=(1-cu[:,1])*1024; uv=np.zeros_like(U); c=np.ones(P.shape); cp=np.full(nt,cap['letras_na'],np.int16); rr=[]
        for i in range(len(z)):
            s=py[i]<384; key=str(int(px[i]//256)+8*int(py[i]//64)) if s else 'a%d'%(int(px[i]//512)+4*int((py[i]-384)//256)); R=LN[key]; w=slice(z[i],z[i]+n[i]); bx,by,bw,bh=((px[i]//256)*256,(py[i]//64)*64,256,64) if s else ((px[i]//512)*512,384+((py[i]-384)//256)*256,512,256)
            a=np.clip((U[w][...,0]*2048-bx)/bw,0,1); b=np.clip(((1-U[w][...,1])*1024-by)/bh,0,1); uv[w]=np.stack([(R[0]+1.5+(R[2]-3)*a)/1024,(R[1]+1.5+(R[3]-3)*b)/1024],-1)
        sale('op',P,N,uv,c,cp,.6,0,pz,m); return
    # color liso
    lin255=np.round(np.where(C[:,0]<=.0031308,C[:,0]*12.92,1.055*np.clip(C[:,0],0,None)**(1/2.4)-.055)*255).astype(int).clip(0,255); key=np.array([H(x) for x in lin255[z]]); quita=np.zeros(len(z),bool); capa=np.zeros(len(z),np.int16); mt=np.ones(len(z)); ru=np.zeros(len(z)); me=np.zeros(len(z))
    for i,c in enumerate(key):
        t=hi[i]-lo[i]
        if kd=='raya': q=('pintura',1.5,.8,0) if c not in('31474a','2c4a52') else ('pintura',6.,.06,.2)
        elif c in HC: q=HC[c]
        elif c in LONA: q=('piel',1.2,.9,0) if 6<=n[i]<=12 and t.max()>3 else ('pintura',1.,.6,.1)
        elif c in CONT: q=('lamina',2.,.6,.3)
        elif c in BRON: q=('metal',1.5,.45,.5)
        else: q=('pintura',1.5,.7,0)
        capa[i]=cap[q[0]]; mt[i]=q[1]; ru[i]=q[2]; me[i]=q[3]; ce=(lo[i]+hi[i])/2
        if kd=='color':
            if n[i]==120 and c=='18181a': BOL.append([*ce,*t]); quita[i]=1
            elif n[i]==24 and c=='4a3a2a': quita[i]=1
            elif n[i] in(120,240) and t.max()<(2. if n[i]==120 else 9):
                quita[i]=1; col=C[z[i],0]
                if n[i]==120: p,nn=esfera(ce,t/2)
                else:
                    if t[1]>t.max()*.3: quita[i]=0; continue
                    p,nn=anillo(ce,t[0]/2,t[1]/2)
                sale('op',p,nn,tri3(p,nn,q[1]),np.broadcast_to(col,p.shape),capa[i],q[2],q[3],np.full(len(p),pz[z[i]]),m)
    w=~quita[ip]
    if w.any(): sale('op',P[w],N[w],tri3(P[w],N[w],mt[ip][w]),C[w],capa[ip][w],ru[ip][w],me[ip][w],pz[w],m)
gn=np.array(d['grupos']); I=S.I; usa=np.array([x.startswith('campo:') for x in gn])[I[:,2]]&(I[:,3]==1); k=np.nonzero(usa)[0]; es=np.array([isinstance(MAT[m],str) and MAT[m] in ESP for m in range(len(d['mats']))])[I[k,1]]
for q in k[es]: especial(q,MAT[int(I[q,1])])
k=k[~es]; ll=I[k,0]*1000+I[k,1]; o=np.argsort(ll,kind='stable'); k=k[o]; ll=ll[o]
for ks in np.split(k,np.nonzero(np.diff(ll))[0]+1): proc(int(I[ks[0],0]),int(I[ks[0],1]),ks)
# cables: cintas delgadas; cada tramo de diez puntos queda en cuatro
L=np.concatenate([np.array(q['li'],float).reshape(-1,2,3) for q in d['cuadros'] if q.get('li')]); cor=np.r_[0,np.nonzero(np.linalg.norm(L[1:,0]-L[:-1,1],axis=1)>.03)[0]+1,len(L)]; T=[]; Z=[]; Nn=[]; j=0
for a,b in zip(cor[:-1],cor[1:]):
    pts=np.r_[L[a:b,0],L[b-1:b,1]]; n_=len(pts)-1
    for s in range(0,n_,10): # un cable cada diez tramos
        q=pts[s:min(s+10,n_)+1]; ix=np.unique(np.round(np.linspace(0,len(q)-1,min(5,len(q)))).astype(int)); q=q[ix]; j+=1
        for p0,p1 in zip(q[:-1],q[1:]):
            v=p1-p0; l=np.linalg.norm(v); 
            if l<.05: continue
            h=np.cross(v/l,[0,1,0]); h=h/max(np.linalg.norm(h),1e-6); o=(h+np.array([0,1.,0]))*.7071*.022; nn=(h-np.array([0,1.,0]))*.7071; T+=[(p0-o,p0+o,p1+o),(p0-o,p1+o,p1-o)]; Nn+=[[nn]*3]*2; Z+=[j,j]
T=np.array(T); Nn=np.array(Nn); sale('op',T,Nn,T[...,[0,2]]*.5,np.full(T.shape,.012),cap['pintura'],.9,0,np.array(Z)+NP[0],999,doble=True); print('cables',j,len(T))
for c,L in SAL.items():
    R={q:np.concatenate([np.asarray(x[q]) for x in L]) for q in L[0]}; R={q:(v.astype(np.float32) if v.dtype==np.float64 else v) for q,v in R.items()}; R['pz']=R['pz'].astype(np.int64)+A*1_000_000*(R['pz']<5_000_000); R['mat']=np.where(R['mat']==999,999,R['mat']+1000+A*100)
    fn=np.cross(R['p'][:,1]-R['p'][:,0],R['p'][:,2]-R['p'][:,0]); mal=(fn*R['n'].mean(1)).sum(1)<0
    for s in ('p','n','uv','c'): R[s][mal]=R[s][mal][:,[0,2,1]]
    np.savez(D+f'n{A}_tri_{c}.npz',**R); print(c,len(R['p']),'volteadas',mal.sum(),{int(a):int(b) for a,b in zip(*np.unique(R['capa'],return_counts=True))})
json.dump(dict(arboles=ARB,bolsas=BOL),open(D+f'n{A}_sueltos.json','w')); print('árboles',len(ARB),'bolsas',len(BOL),np.mean(ARB,0) if ARB else '','%.1f s'%(time.time()-t0))
