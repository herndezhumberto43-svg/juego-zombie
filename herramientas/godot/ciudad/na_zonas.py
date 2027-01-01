# reparte Nueva Aurora en los mismos cuadros de 160 m del campo: g cerca, h y l de lejos, m muy lejos, d detalle, i interiores, v vidrio, c calcas
import sys,shutil; sys.path[:0]=['/ruta/al/taller/mapa']
import zonas as zo; from zonas import *; import cuenta_na as cn
SC='/ruta/al/taller/mapa/zonas_campo/'; K0='/ruta/al/taller/mapa/zonas_k0/'; MI=3200.; t0=time.time()
I0=json.load(open(K0+'indice.json')); NC0=len(json.load(open(D+'k_sitios0.json'))['cuartos']) if os.path.exists(D+'k_sitios0.json') else len(json.load(open(D+'k_sitios.json'))['cuartos'])
U={(q['c'][0]+20,q['c'][1]+20) for a in (0,1) for q in json.load(open(D+f'n{a}_datos.json'))['cuadros']}
_esc=zo.escribe
def escribe(nom,R,k,ao=None): # triángulos vecinos juntos y esquinas numeradas en el orden en que se usan: pesa menos y se dibuja más rápido
    n=R['n'][k].mean(1); p=R['p'][k]; c=p.mean(1); e=np.abs(n).argmax(1); s=np.take_along_axis(n,e[:,None],1)[:,0]>0; u=np.where(e==0,c[:,2],c[:,0]); v=np.where(e==1,c[:,2],c[:,1]); o=np.lexsort((u,np.round(v/2.5),s,e,R['pz'][k])); k=k[o]; _esc(nom,R,k,ao)
    if nom not in zo.IND: return
    f=SC+nom+'.bin'; b=open(f,'rb').read(); d=zo.IND[nom]['d']; g=lambda q,t,w:np.frombuffer(b,t,d[q][1]//np.dtype(t).itemsize,d[q][0]).reshape(-1,w); i=g('i','<i4',3); w=i.reshape(-1); _,pr=np.unique(w,return_index=True); vo=w[np.sort(pr)]; m=np.empty(zo.IND[nom]['v'],np.int32); m[vo]=np.arange(len(vo)); o=b''; L={}
    for q,t,x in (('p','<f4',3),('n','<f4',3),('t','<f4',4),('uv','<f4',2),('c','<f4',4),('e','u1',4)): y=g(q,t,x)[vo].tobytes(); L[q]=[len(o),len(y)]; o+=y
    y=m[i].astype('<i4').tobytes(); L['i']=[len(o),len(y)]; o+=y; open(f,'wb').write(o); zo.IND[nom]['d']=L; zo.IND[nom]['orden']=1; zo.IND[nom]['v']=len(vo)
def reparte(pre,R,k,cen,Z,ao=None,caras=None):
    i=np.floor((cen[k][:,0]+MI)/Z).astype(int); j=np.floor((cen[k][:,2]+MI)/Z).astype(int); ll=i*1000+j; o=np.argsort(ll,kind='stable'); k=k[o]; ll=ll[o]
    if len(k):
        for q in np.split(np.arange(len(k)),np.nonzero(np.diff(ll))[0]+1): w=ll[q[0]]; n=f'{pre}_{w//1000}_{w%1000}'; escribe(n,R,k[q],ao); dura(n,caras.get(w) if caras else None)
def dura(n,p): # la superficie contra la que pegan las balas, sin partir
    if p is None: return
    b=(np.round(p.reshape(-1,3)*50)/50).astype('<f4').tobytes() if len(p) else b''; f=SC+n+'.bin'; o=os.path.getsize(f); open(f,'ab').write(b); zo.IND[n]['d']['f']=[o,len(b)]
def seg(X): # segunda medida más grande de cada pieza
    u,i=np.unique(X['pz'],return_inverse=True); lo=np.full((len(u),3),1e9); hi=-lo; q=X['p'].reshape(-1,3); j=np.repeat(i,3); np.minimum.at(lo,j,q); np.maximum.at(hi,j,q); return np.sort(hi-lo,axis=1)[i,1]
def casillas(p,k,Z): c=p[k].mean(1); w=np.floor((c[:,0]+MI)/Z).astype(int)*1000+np.floor((c[:,2]+MI)/Z).astype(int); o=np.argsort(w,kind='stable'); k=k[o]; w=w[o]; return {int(w[q[0]]):p[k[q]] for q in np.split(np.arange(len(k)),np.nonzero(np.diff(w))[0]+1)} if len(k) else {}
if __name__=='__main__':
    zo.SAL=SC; zo.IND.clear(); [os.remove('/ruta/al/taller/mapa/zonas_campo/'+f) for f in os.listdir(SC)]
    for k,v in I0.items(): # lo que ya había, menos lo que caía en esos cuadros
        w=k.split('_')
        if w[0]!='i' and tuple(int(x)*(80 if w[0] in 'dc' else 160)//160 for x in w[1:]) in U: continue
        os.link(K0+k+'.bin',SC+k+'.bin'); zo.IND[k]=v
    n0=len(zo.IND); R=dict(np.load(D+'n_luz_op.npz')); O=dict(np.load(D+'n_tri_op.npz')); VI=dict(np.load(D+'n_tri_vi.npz')); CA=dict(np.load(D+'n_tri_ca.npz')); R.pop('den',None); nt=len(O['p'])
    for X in (R,O): w=(X['capa']==capas['pintura']['i'])&(X['p'][...,1].max(1)<3.07)&(X['n'][...,1].min(1)>.9); X['p'][w,:,1]+=.02 # rayas de la calle un poco más arriba
    for X in (R,O,VI):
        m=X['doble'].copy(); E={s:v[m].copy() for s,v in X.items()}; E['n']=-E['n']
        for s in ('p','n','uv','c','ao'):
            if s in E: E[s]=E[s][:,[0,2,1]]
        for s in X: X[s]=np.concatenate([X[s],E[s]])
    mc=lambda X:cn.casa(X['p'].mean(1).astype(np.float64)+X['n'].mean(1)*.1,-.06)
    tam,cp=medida(R['p'],R['pz']); cen=R['p'].mean(1); de=mc(R); F=de<0; gr=(tam>3.)|(R['mat']==999); print('adentro',(~F).sum(),'de',len(F),'%.1f'%(time.time()-t0))
    to,_=medida(O['p'],O['pz']); dO=mc(O); co=O['p'].mean(1); ord_=np.sort(O['p'].max(1)-O['p'].min(1),axis=1)
    f=np.nonzero((dO<0)&(to>3.)&(O['mat']!=999)&(np.arange(len(to))<nt)&~((O['capa']==capas['pintura']['i'])&(O['p'][...,1].max(1)<3.1)))[0]; cg=casillas(O['p'],f,160.)
    reparte('g',R,np.nonzero(F&gr)[0],cen,160.,caras=cg); _,cpO=medida(O['p'],O['pz']); ord2=seg(O); fd=np.nonzero((dO<0)&(to<=3.)&(to>1.)&(ord2>.2)&~np.isin(O['capa'],[capas['productos']['i'],capas['piel']['i']])&(np.arange(len(to))<nt)&(O['mat']!=999)&~((O['capa']==capas['pintura']['i'])&(O['p'][...,1].max(1)<3.1)))[0]; qq=np.floor((cpO[fd][:,0]+MI)/80).astype(int)*1000+np.floor((cpO[fd][:,2]+MI)/80).astype(int); cd=collections.defaultdict(lambda:np.zeros((0,3,3)),{int(v):O['p'][fd[qq==v]] for v in np.unique(qq)}); reparte('d',R,np.nonzero(F&~gr)[0],cp,80.,caras=cd); print('cerca %.1f'%(time.time()-t0))
    seR=seg(R)
    k=np.nonzero(de>=0)[0]; k=k[np.argsort(de[k],kind='stable')]
    for q in np.split(k,np.nonzero(np.diff(de[k]))[0]+1): nq=f'i_{NC0+de[q[0]]}'; escribe(nq,R,q); dura(nq,R['p'][q[(tam[q]>.6)&(seR[q]>.12)&~R['doble'][q]&~np.isin(R['capa'][q],[capas['productos']['i']])]])
    print('interiores %.1f'%(time.time()-t0))
    # de lejos: cada cara lleva la luz como una rampa de abajo hacia arriba, igual en todos sus triángulos
    gk=lambda X:np.c_[X['pz'],np.round(X['n'].mean(1)*3)].astype(np.int64); _,inv=np.unique(np.r_[gk(R),gk(O)],axis=0,return_inverse=True); inv=inv.reshape(-1); iR,iO=inv[:len(cen)],inv[len(cen):]; N=inv.max()+1
    ar=np.linalg.norm(np.cross(R['p'][:,1]-R['p'][:,0],R['p'][:,2]-R['p'][:,0]),axis=1)+1e-6; y=R['p'][...,1].mean(1).astype(np.float64); a=R['ao'].mean(1).astype(np.float64); S=lambda v:np.bincount(iR,ar*v,N); w=S(1.); my=S(y)/np.maximum(w,1e-9); ma=S(a)/np.maximum(w,1e-9); vy=S(y*y)/np.maximum(w,1e-9)-my**2; cy=S(y*a)/np.maximum(w,1e-9)-my*ma; be=np.where(vy>.3,cy/np.maximum(vy,.3),0)
    ao=np.clip(ma[iO][:,None]+be[iO][:,None]*(O['p'][...,1]-my[iO][:,None]),.12,1).astype(np.float32); ao[w[iO]==0]=.6
    fu=(dO<0)&(O['mat']!=999)&~((O['capa']==capas['pintura']['i'])&(co[:,1]<3.1)); u,ii=np.unique(O['pz'],return_inverse=True); lo=np.full((len(u),3),1e9); hi=-lo; q=O['p'].reshape(-1,3); j=np.repeat(ii,3); np.minimum.at(lo,j,q); np.maximum.at(hi,j,q); dd=np.sort(hi-lo,axis=1)[ii]
    arO=np.linalg.norm(np.cross(O['p'][:,1]-O['p'][:,0],O['p'][:,2]-O['p'][:,0]),axis=1)/2; abajo=O['n'][...,1].mean(1)<-.8
    L=fu&(dd[:,2]>7)&(dd[:,1]>1.1)&(arO>2.)&~abajo; H=fu&~L&(dd[:,2]>2.6)&(dd[:,1]>.5)&(arO>.5)&~abajo; reparte('l',O,np.nonzero(L)[0],co,160.,ao); reparte('h',O,np.nonzero(H)[0],co,160.,ao)
    M=fu&(dd[:,2]>14)&(arO>55)&(dd[:,1]>6); reparte('m',O,np.nonzero(M)[0],co,320.,ao); print('lejos %.1f'%(time.time()-t0))
    for X in (VI,CA): X['ao']=np.ones((len(X['p']),3),np.float32)
    reparte('v',VI,np.arange(len(VI['p'])),VI['p'].mean(1),160.); reparte('c',CA,np.arange(len(CA['p'])),CA['p'].mean(1),80.)
    json.dump(zo.IND,open(SC+'indice.json','w')); json.dump(list(zo.IND)[n0:],open(SC+'nuevas.json','w')); tot=collections.defaultdict(lambda:[0,0,0,0,0])
    for a,b in list(zo.IND.items())[n0:]: t=tot[a[0]]; t[0]+=1; t[1]+=b['v']; t[2]+=b['t']; t[3]=max(t[3],b['t']); t[4]+=b['d'].get('f',[0,0])[1]//36
    print({a:b for a,b in tot.items()},'%.1f s'%(time.time()-t0))
