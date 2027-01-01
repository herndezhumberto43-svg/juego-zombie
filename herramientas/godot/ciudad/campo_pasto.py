# hierba y sembradíos del campo: qué crece en cada cuadrito de 5 m, dónde no crece nada (caminos, casas, losas) y la hoja de dibujos
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import numpy as np, json, time; from PIL import Image, ImageDraw; from scipy.ndimage import binary_dilation, gaussian_filter as gf
D='/ruta/al/taller/mapa/datos/'; T='/ruta/al/taller/app48/tex/'; t0=time.time(); N=2561
H=np.fromfile(D+'k_alto0.bin',np.float32).reshape(N,N); F=np.fromfile(D+'k_piso0.bin',np.float32).reshape(1281,1281,12); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); r=np.random.default_rng(8)
def tipos():
    c=lambda a:(a[:-1,:-1]+a[1:,:-1]+a[:-1,1:]+a[1:,1:])/4; h=c(H[::2,::2]); gx=np.gradient(h,5,axis=1); gz=np.gradient(h,5,axis=0); pe=np.hypot(gx,gz); fd,des,lx,dr,cl,pad,costa=[c(F[...,i]) for i in (3,4,7,8,9,10,11)]; campo=np.round(F[...,6]).astype(int)[:-1,:-1]; X,Z=np.meshgrid(np.arange(1280)*5.-3197.5,np.arange(1280)*5.-3197.5)
    n=gf(r.standard_normal((1280,1280)),3); n/=n.std(); n2=gf(r.standard_normal((1280,1280)),12); n2/=n2.std(); roca=np.maximum(ss(.62,.95,pe)*ss(8,40,h),ss(85,190,h)*ss(.22,.5,pe))
    g=np.clip(.62+.26*n+.16*n2,0,1)*(1-roca)*(1-ss(70,110,h))*(1-.6*ss(.45,.9,fd))*(pad<.4)*ss(-.2,.15,h)*ss(20,60,costa); de=des>.45; g=np.where(de,np.clip(.12+.16*n,0,1)*(pad<.4)*ss(.1,.6,h)*ss(20,60,costa),g); g[np.maximum(np.abs(X),np.abs(Z))<384]=0
    t=np.where(de,4,np.where(fd>.55,3,0)); b=(t<<5)|np.round(g*31).astype(int); k=campo==1; b[k]=(1<<5)|(1+(lx[k]>.5)); k=campo==2; b[k]=(2<<5)|(1+(lx[k]>.5)); b[campo==3]=0; print('pasto %.2f maíz %d trigo %d'%(g.mean(),(campo==1).sum(),(campo==2).sum())); return b.astype(np.uint8)
def tapado(): # 1 m por punto
    M=np.zeros((6400,6400),bool); O=np.load(D+'k_tri_op.npz'); p=O['p']; n=O['n']; k=(n[:,0,1]>.6); p=p[k]; e1=p[:,1]-p[:,0]; e2=p[:,2]-p[:,0]; ar=np.linalg.norm(np.cross(e1,e2),axis=1)/2; c=p.mean(1); i=((c[:,[0,2]]+3200)/2.5).round().astype(int).clip(0,N-1); y=c[:,1]-H[i[:,1],i[:,0]]; k=(y>-.6)&(ar>.02); p,e1,e2,ar=p[k],e1[k],e2[k],ar[k]
    m=np.minimum((ar*5+4).astype(int),60000); q=np.repeat(np.arange(len(p)),m); u=r.random((len(q),2)); f=u.sum(1)>1; u[f]=1-u[f]; w=p[q,0]+e1[q]*u[:,:1]+e2[q]*u[:,1:]; M[(w[:,2]+3200).astype(int).clip(0,6399),(w[:,0]+3200).astype(int).clip(0,6399)]=1; a=M.mean()
    J=json.load(open(D+'k_caminos.json'))['partes']; B=open(D+'k_caminos.bin','rb').read(); S=np.frombuffer(B,np.float32,J['sub'][1]//4,J['sub'][0]).reshape(-1,7)
    for x0,z0,x1,z1,_,_,h in S:
        h=h+.1; i0,i1=int(max(0,min(x0,x1)-h+3200)),int(min(6399,max(x0,x1)+h+3200)); k0,k1=int(max(0,min(z0,z1)-h+3200)),int(min(6399,max(z0,z1)+h+3200)); zz,xx=np.mgrid[k0:k1+1,i0:i1+1]; X=xx-3199.5; Z=zz-3199.5; d=np.array([x1-x0,z1-z0]); t=np.clip(((X-x0)*d[0]+(Z-z0)*d[1])/max(d@d,1e-6),0,1); M[k0:k1+1,i0:i1+1]|=np.hypot(X-x0-d[0]*t,Z-z0-d[1]*t)<h
    M=binary_dilation(M); print('tapado %.3f%% casas, %.3f%% con caminos'%(a*100,M.mean()*100)); return np.packbits(M,axis=1,bitorder='little')
def hoja(): # 1024: dos franjas de pasto, maíz y trigo
    o=Image.new('RGBA',(1024,1024)); p=Image.open(T+'pasto.webp').convert('RGBA'); 
    for i in range(2): # el pasto en gris: el color lo pone el suelo
        a=np.asarray(p.crop((0,i*320,1024,i*320+320)).resize((1024,256),Image.LANCZOS)).astype(float)/255; l=(a[...,:3]**2.2)@[.3,.55,.15]; m=l[a[...,3]>.5].mean(); g=np.clip(.42*(.45+.55*np.minimum(l/m,2.2)),0,1); cc=np.clip(g[...,None]*[1.03,1.,.9],0,1)**(1/2.2); o.paste(Image.fromarray((np.dstack([cc,a[...,3]])*255).astype(np.uint8)),(0,i*256))
    def planta(dib): # se dibuja al triple y se reduce
        im=Image.new('RGBA',(1536,1536),(0,0,0,0)); dib(im,ImageDraw.Draw(im)); return im.resize((512,512),Image.LANCZOS)
    def hojita(d,x,y,dx,al,an,c,s,l_=1.): # una hoja larga que se dobla
        P=[]; 
        for t in np.linspace(0,1,14): P.append((x+dx*t,y-al*(t*1.6-t*t*1.45*s),an*np.sin(np.pi*min(1,t*.9+.1))**.8*(1-t*.55)))
        for a,b in zip(P,P[1:]):
            for u0,u1,f in ((-1,-.35,.72),(-.35,.0,.95),(.0,.35,1.12),(.35,1,.84)): k=f*(.9+.2*r.random())*l_; d.polygon([(a[0],a[1]+a[2]*u0),(b[0],b[1]+b[2]*u0),(b[0],b[1]+b[2]*u1),(a[0],a[1]+a[2]*u1)],fill=tuple(int(min(255,v*k)) for v in c)+(255,))
    def maiz(im,d):
        for capa,xs in ((.55,(90,330,560,800,1050,1290,1460)),(1.,(200,440,690,930,1170,1390))):
            for x in xs:
                x+=r.integers(-50,50); h=int(r.uniform(1000,1360)); v=r.random(); ta=(104,108,54) if v<.5 else (134,114,66); ta=tuple(int(z*capa) for z in ta); inc=r.uniform(-60,60); d.polygon([(x-14,1536),(x+14,1536),(x+inc+6,1536-h),(x+inc-6,1536-h)],fill=ta+(255,))
                for j in range(10): q_=.10+.082*j; y=1536-h*q_; s=1 if (j+capa>.9)%2 else -1; s=1 if j%2 else -1; q=r.random(); seca=q_<.38 or q>.72; c=(150,122,70) if seca and r.random()<.7 else ((84,102,44) if q<.45 else (112,116,54)); hojita(d,x+inc*q_,y,s*r.uniform(170,330),r.uniform(110,260),r.uniform(20,34)*(1-.35*q_),c,r.uniform(1.,1.9),capa*r.uniform(.8,1.1))
                if r.random()<.8: y=1536-h*r.uniform(.42,.55); s=r.choice([-1,1]); d.polygon([(x,y),(x+s*36,y-40),(x+s*52,y-170),(x+s*30,y-200),(x+s*4,y-80)],fill=tuple(int(z*capa) for z in (134,128,70))+(255,)); d.line([(x+s*40,y-185),(x+s*56,y-235)],fill=(84,54,30,255),width=14)
                for j in range(9): a=r.uniform(-.6,.6); d.line([(x+inc,1536-h+40),(x+inc+np.sin(a)*120,1536-h-np.cos(a)*120)],fill=tuple(int(z*capa) for z in (160,134,80))+(255,),width=9)
    def trigo(im,d):
        for k in range(210):
            x=r.uniform(40,1496); h=r.uniform(700,1180); b=r.uniform(-150,150); c=[(186,152,82),(204,170,98),(164,132,70),(146,126,70)][r.integers(0,4)]; k_=r.uniform(.72,1.08); c=tuple(int(v*k_) for v in c); P=[(x+b*t**2,1536-h*t) for t in np.linspace(0,1,8)]; d.line(P,fill=c+(255,),width=6); (ex,ey),(ax,ay)=P[-1],P[-2]; u=np.array([ex-ax,ey-ay]); u=u/np.linalg.norm(u); L=r.uniform(90,140); v=np.array([-u[1],u[0]]); d.polygon([tuple(np.array([ex,ey])+q) for q in (v*4,u*L*.3+v*13,u*L*.8+v*10,u*L,u*L*.8-v*10,u*L*.3-v*13,-v*4)],fill=tuple(min(255,int(z*1.12)) for z in c)+(255,))
            for j in range(4): d.line([(ex,ey),tuple(np.array([ex,ey])+u*(L+60)+v*(j-1.5)*22)],fill=c+(255,),width=3)
    for im,x in ((planta(maiz),0),(planta(trigo),512)): o.paste(im,(x,512))
    a=np.asarray(o).copy(); m=a[...,3:]/255.; c=a[...,:3].astype(float); q=c*m; w=m.copy() # color parejo fuera de las hojas, para que la orilla no salga negra
    for s in (2,6,20): q=q+np.dstack([gf(c[...,i]*m[...,0],s) for i in range(3)])*(1-np.clip(w*4,0,1)); w=w+gf(m[...,0],s)[...,None]*(1-np.clip(w*4,0,1))
    a[...,:3]=np.where(m>.95,c,q/np.maximum(w,1e-3)).clip(0,255); Image.fromarray(a).save(T+'hierba_campo.webp',quality=90,exact=True); b=Image.new('RGBA',(1024,1024),(90,110,140,255)); b.alpha_composite(Image.fromarray(a)); b.convert('RGB').save('/ruta/al/taller/nuevo/hierba.jpg')
def aurora(t,m): # Nueva Aurora: sobre calles, banquetas y pisos no crece nada; en el parque y los patios sí
    import campo_mapas as cm; g=cm.prados(); e=g[:-1,:-1]&g[1:,:-1]&g[:-1,1:]&g[1:,1:]; yy,xx=np.mgrid[0:6400,0:6400]; e1=e[(yy+.5).astype(float).__floordiv__(2.5).astype(int),(xx+.5).astype(float).__floordiv__(2.5).astype(int)]
    Q=np.load(D+'n_suelo.npz'); pr=json.load(open('/ruta/al/taller/mapa/capas.json'))['capas']['prado']['i']; h=Q['h']; du=(h>0)&(Q['c']!=pr); pa=(h>0)&(Q['c']==pr); f=lambda a:a.reshape(a.shape[0]//4,4,a.shape[1]//4,4).any((1,3)); du,pa=f(du),f(pa); M=np.unpackbits(m,axis=1,bitorder='little').astype(bool); s=(slice(620+3200,620+3200+du.shape[0]),slice(3200-2860,3200-2860+du.shape[1])); M[s]|=binary_dilation(du)|(pa&~e1[s]); M[s]&=~(pa&e1[s]&~binary_dilation(du))
    n=gf(np.random.default_rng(3).standard_normal((1280,1280)),2); n/=n.std(); c=(e[::2,::2]|e[1::2,::2]|e[::2,1::2]|e[1::2,1::2]); t=t.copy(); t[c]=np.round(np.clip(.55+.2*n[c],0,1)*31).astype(np.uint8); print('pasto de Nueva Aurora',c.sum(),'cuadros'); return t,np.packbits(M,axis=1,bitorder='little')
if __name__=='__main__':
    if 'hoja' in sys.argv: hoja()
    t=tipos(); m=tapado(); t,m=aurora(t,m); open(D+'k_pasto.bin','wb').write(t.tobytes()+m.tobytes()); print(t.shape,m.shape,'%.1f s'%(time.time()-t0))
