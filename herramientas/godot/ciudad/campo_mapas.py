# mapas del campo: alturas, mezcla de suelos, color, relieve y luz (sol tapado por cerros, ciudad y árboles; cielo que se ve)
import sys; sys.path[:0]=['/ruta/al/taller/mapa','/ruta/al/taller/mapa/libs']
import numpy as np,json,time,io,os; from PIL import Image; from scipy.ndimage import gaussian_filter as gf, zoom, map_coordinates as mc
D='/ruta/al/taller/mapa/datos/'; A='/ruta/al/taller/app48/'; C=A+'campo/'; os.makedirs(C,exist_ok=True); t0=time.time(); N=2561; AZ,EL=np.radians(-65),np.radians(28); DI=np.array([np.cos(AZ),np.sin(AZ)]); TG=np.tan(EL)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); guarda=lambda a,f,**k:Image.fromarray(a).save(A+'tex/'+f,**k)
H=np.fromfile(D+'k_alto0.bin',np.float32).reshape(N,N); F=np.fromfile(D+'k_piso0.bin',np.float32).reshape(1281,1281,12); W=json.load(open(D+'k_mundo.json'))
def talla(): # el terreno nunca asoma por encima de un camino
    import json; J=json.load(open(D+'k_caminos.json'))['partes']; B=open(D+'k_caminos.bin','rb').read(); S=np.frombuffer(B,np.float32,J['sub'][1]//4,J['sub'][0]).reshape(-1,7); n=0
    for x0,z0,x1,z1,y0,y1,h in S:
        r=h+2.6; i0,i1=int(np.ceil((min(x0,x1)-r+3200)/2.5)),int((max(x0,x1)+r+3200)/2.5); k0,k1=int(np.ceil((min(z0,z1)-r+3200)/2.5)),int((max(z0,z1)+r+3200)/2.5); i0,k0=max(0,i0),max(0,k0); i1,k1=min(N-1,i1),min(N-1,k1)
        zz,xx=np.mgrid[k0:k1+1,i0:i1+1]; X=xx*2.5-3200; Z=zz*2.5-3200; d=np.array([x1-x0,z1-z0]); t=np.clip(((X-x0)*d[0]+(Z-z0)*d[1])/max(d@d,1e-6),0,1); q=np.hypot(X-x0-d[0]*t,Z-z0-d[1]*t); y=y0+(y1-y0)*t-np.where(q<h+.4,.13,.05); m=(q<r)&(H[k0:k1+1,i0:i1+1]>y); n+=m.sum(); H[k0:k1+1,i0:i1+1][m]=y[m]
    print('tallado',n)
def ruido(m,sem,paso): # ruido suave de tamaño m metros, de -1 a 1
    r=np.random.default_rng(sem); o=0; a=1
    for k in range(3): n=int(6400/(m/2**k))+4; q=zoom(r.normal(size=(n,n)),1281/(n-3)*1.0,order=3)[:1281,:1281]; o=o+a*q; a*=.5
    return o/np.abs(o).max()*1.6
def prados(): # en los pastos de Nueva Aurora (parque y patios) el terreno sube hasta la hierba que se ve; devuelve qué esquinas subieron
    from scipy.ndimage import uniform_filter as uf; Q=np.load(D+'n_suelo.npz'); pr=json.load(open('/ruta/al/taller/mapa/capas.json'))['capas']['prado']['i']; g=uf(((Q['c']==pr)&(Q['h']>3.19)&(Q['h']<3.25)).astype(np.float32),21); m=np.zeros(H.shape,bool); k,i=np.mgrid[0:N,0:N]; z=((k*2.5-3200-620)/.25).astype(int); x=((i*2.5-3200+2860)/.25).astype(int); w=(z>=0)&(x>=0)&(z<g.shape[0])&(x<g.shape[1]); m[w]=g[z[w],x[w]]>.97; return m
def alturas():
    m=prados(); H[m]=3.2; print('esquinas con pasto de la ciudad nueva',m.sum())
    q=np.round((H+8)*100).clip(0,65535).astype(np.uint16); o=np.concatenate([(q>>8).astype(np.uint8),(q&255).astype(np.uint8)],1); b=io.BytesIO(); Image.fromarray(o).save(b,'PNG',optimize=True); open(C+'alturas.dat','wb').write(b.getvalue()); H[::2,::2].astype(np.float16).tofile(C+'alturas5.dat'); print('alturas',len(b.getvalue())/1e6,'%.1f'%(time.time()-t0))
def suelos():
    h5=H[::2,::2]; gx=np.gradient(gf(h5,.7),5,axis=1); gz=np.gradient(gf(h5,.7),5,axis=0); pend=np.hypot(gx,gz); fd=F[...,3]; des=F[...,4]; far=F[...,5]; campo=np.round(F[...,6]).astype(int); lx=F[...,7]; dr=F[...,8]; cl=F[...,9]; pad=F[...,10]; costa=F[...,11]; g=np.arange(1281)*5.-3200; X,Z=np.meshgrid(g,g)
    n1,n2,n3,n4=ruido(150,1,5),ruido(60,2,5),ruido(26,3,5),ruido(320,4,5)
    roca=np.maximum(ss(.62,.95,pend+n3*.08)*ss(8,40,h5),ss(85,190,h5+n2*26)*ss(.22,.5,pend+n3*.1)*.95); nieve=ss(188,222,h5+n2*9)*(1-ss(.75,1.15,pend)); roca=roca*(1-nieve)
    playa=1-ss(34,82,costa+n3*7); cauce=1-ss(-1.6,.35,h5+n3*.25); cauce=np.where(costa<150,0,cauce); arena=np.maximum(np.maximum(des*.97,playa),nieve); 
    hoj=ss(.42,.85,fd+n3*.12)*(1-arena)*(1-roca); tie=np.maximum.reduce([ss(.52,.95,n3*.7+n1*.45)*.85,(campo==3)*1.,cauce,ss(.33,.55,pend+n3*.07)*.55,(1-ss(1.,4.5,dr+n3*1.2))*.75*(cl>0)*(dr>-9),(pad>0)*.55*(1-des)]); tie=tie*(1-arena)*(1-hoj*.75)*(1-roca)
    surco=(campo>0)*np.where(lx>.5,1.,-1.); pr=np.clip(1-hoj-tie-arena-roca,0,1)
    L=lambda *c:np.array(c)
    seco=ss(-.1,.75,n1+n4*.5+.25*n2); pasto=L(.096,.098,.040)*(1-seco[...,None])+L(.19,.155,.076)*seco[...,None]; pasto*=(1+.22*n2+.12*n3)[...,None]; pasto=pasto*(1-.3*far[...,None])+L(.19,.17,.075)*.3*far[...,None]
    monte=ss(40,150,h5)[...,None]; pasto=pasto*(1-monte*.7)+L(.13,.13,.07)*monte*.7
    for k,c in ((1,L(.10,.115,.038)),(2,L(.34,.26,.105)),(3,L(.13,.088,.056))): m=(campo==k); pasto[m]=c
    hc=L(.098,.072,.043)*(1+.2*n2)[...,None]*(1-.25*monte)+L(.03,.045,.012)*ss(-.2,.6,n3)[...,None]; tc=np.where((campo==3)[...,None],L(.13,.088,.056),L(.165,.126,.08)*(1+.18*n2)[...,None]); tc=tc*(1-cauce[...,None]*.5)
    ac=np.where((nieve>.02)[...,None],L(.74,.77,.82),np.where((playa>des)[...,None],L(.36,.30,.215),L(.31,.235,.15))*(1+.12*n2+.06*n3)[...,None]); moj=(1-ss(-.35,.55,h5))[...,None]*(costa<200)[...,None]; ac=ac*(1-.5*moj); rc=L(.185,.175,.16)*(1+.22*n3+.15*n1)[...,None]
    q=np.stack([pr,hoj,tie,arena,roca],-1); q/=np.maximum(q.sum(-1,keepdims=True),1e-6); t=q[...,0:1]*pasto+q[...,1:2]*hc+q[...,2:3]*tc+q[...,3:4]*ac+q[...,4:5]*rc
    cd=(np.maximum(np.abs(X),np.abs(Z))<395)[...,None]; w=ss(376,440,np.maximum(np.abs(X),np.abs(Z)))[...,None]; t=t*w+L(.118,.108,.056)*(1-w); q=np.where(w<1,q*w+np.stack([1-hoj*0,hoj*0,hoj*0,hoj*0,hoj*0],-1)*(1-w),q)
    S=surco*(w[...,0]>.99); sr=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,None)**(1/2.4)-.055); med=lambda a:zoom(a,(1280/1281,1280/1281)+(1,)*(a.ndim-2),order=1)
    # de esquinas (1281) a centros (1280)
    cen=lambda a:(a[:-1,:-1]+a[1:,:-1]+a[:-1,1:]+a[1:,1:])/4; k=cen(q); guarda(np.dstack([np.round(k[...,i]*255) for i in (1,2,3)]+[np.round((cen(S)*.5+.5)*255)]).astype(np.uint8),'campo_mezcla.png',optimize=True); tt=cen(t); guarda(np.round(np.clip(sr(tt),0,1)*255).astype(np.uint8),'campo_color.png',optimize=True); np.savez(D+'k_suelos.npz',q=q.astype(np.float32),t=t.astype(np.float32)); print('suelos',q.reshape(-1,5).mean(0).round(3),'%.1f'%(time.time()-t0)); return q,t
def relieve():
    h=H; e=lambda a:np.pad(a,1,'edge'); p=e(h); gx=(p[1:-1,2:]-p[1:-1,:-2])/5; gz=(p[2:,1:-1]-p[:-2,1:-1])/5; c=lambda a:(a[:-1,:-1]+a[1:,:-1]+a[:-1,1:]+a[1:,1:])/4; gx,gz=c(gx),c(gz); n=np.stack([-gx,np.ones_like(gx),-gz],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    o=np.dstack([np.round((n[...,0]*.5+.5)*255),np.round((n[...,2]*.5+.5)*255),np.full(gx.shape,255)]).astype(np.uint8); guarda(o,'campo_n.png',optimize=True); print('relieve','%.1f'%(time.time()-t0))
def luz(extra=None):
    if extra is None and os.path.exists(D+'k_extra.npz'): q=np.load(D+'k_extra.npz'); extra=(q['s'],q['g'])
    Hc=H.copy(); Q=np.load(D+'arriba.npz')['H']; # edificios de la ciudad sobre el terreno
    g=np.arange(N)*2.5-3200; k=np.nonzero(np.abs(g)<384)[0]; u=((g[k]+384)/768*2048).astype(int).clip(0,2047); Hc[np.ix_(k,k)]=np.maximum(Hc[np.ix_(k,k)],Q[np.ix_(u,u)])
    S=np.full_like(H,-99.); p=5.
    while p<1400: 
        ix,iz=int(round(DI[0]*p/2.5)),int(round(DI[1]*p/2.5)); q=np.full_like(H,-99.); a0,a1=max(0,-iz),min(N,N-iz); b0,b1=max(0,-ix),min(N,N-ix); q[a0:a1,b0:b1]=Hc[a0+iz:a1+iz,b0+ix:b1+ix]-p*TG; S=np.maximum(S,q); p*=1.045 if p>60 else 1.12
    d=gf(S-H,.8); R=1-ss(-.6,1.6,d); print('cerros tapan',1-R.mean(),'%.1f'%(time.time()-t0))
    d=json.load(open(D+'k0_datos.json')); T=np.array([t for c in d['cuadros'] for t in c['ar']]+json.load(open(D+'n_arboles.json'))); som=np.zeros((N,N),np.float32); den=np.zeros((N,N),np.float32); r=np.random.default_rng(2)
    def pon(M,x,z,v): i=((z+3200)/2.5); j=((x+3200)/2.5); i0=np.floor(i).astype(int); j0=np.floor(j).astype(int); fi=i-i0; fj=j-j0; \
        [np.add.at(M,((i0+a).clip(0,N-1),(j0+b).clip(0,N-1)),v*(fi if a else 1-fi)*(fj if b else 1-fj)) for a in (0,1) for b in (0,1)]
    pi=T[:,6]>0; s=T[:,3]*.5+T[:,4]*.5
    for k in range(14):
        y=np.where(pi,(.8+7.6*(k+.5)/14),3.+4.6*(k+.5)/14)*s; rad=np.where(pi,2.3*(1-k/15.),3.1*np.sin(np.pi*(k+1.5)/17))*s; a=r.random(len(T))*6.28; q=np.sqrt(r.random(len(T)))*rad; ar=np.pi*rad**2/6.25; op=np.where(pi,.20,.26)*ar; pon(som,T[:,0]-DI[0]*y/TG+np.cos(a)*q,T[:,2]-DI[1]*y/TG+np.sin(a)*q,op); pon(den,T[:,0]+np.cos(a)*q,T[:,2]+np.sin(a)*q,op)
    G=np.exp(-1.15*gf(som,.45)); B=np.exp(-.42*gf(den,1.1)); 
    if extra is not None: G=np.minimum(G,extra[0]); B=np.minimum(B,extra[1])
    c=lambda a:(a[:-1,:-1]+a[1:,:-1]+a[:-1,1:]+a[1:,1:])/4; o=np.dstack([np.round(c(x)*255) for x in (R,G,B)]).astype(np.uint8); guarda(o,'campo_luz.png',optimize=True); print('luz',R.mean(),G.mean(),B.mean(),'%.1f'%(time.time()-t0))
if __name__=='__main__':
    talla()
    for p in sys.argv[1:]: globals()[p]()
