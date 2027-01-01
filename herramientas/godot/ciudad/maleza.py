# mapa de qué hay en el piso (calle, banqueta, tierra, explanada) y qué tan lejos queda la pared más cercana; y el dibujo de hojas secas, papeles y pasto
import sys; sys.path[:0]=['/ruta/al/taller/mapa']
import json,numpy as np; from scipy.ndimage import distance_transform_edt as edt; from PIL import Image,ImageDraw,ImageFilter
D='/ruta/al/taller/mapa/datos/'; d=json.load(open(D+'c_datos.json')); N=1536; E=384.; px=2.
g=(np.arange(N)+.5)/px-E; X,Z=np.meshgrid(g,g); m=lambda v:np.abs((v+360+60)%120-60); dx,dz=m(X),m(Z); R=np.maximum(np.abs(X),np.abs(Z))
T=np.full((N,N),3,np.uint8); T[((dx<13)|(dz<13))&(R<373)]=2; T[((dx<9)|(dz<9))&(R<369)]=1
T[(np.abs(X+60)<47)&(np.abs(Z-60)<47)&(T==3)]=4; par=(np.abs(X-60)<47)&(np.abs(Z+60)<47); T[par&(np.minimum(np.abs(X-60),np.abs(Z+60))<2.4)&(T==3)]=4; T[np.hypot(X-60,Z+60)<9]=4
sub=[b for b in d['manzanas'] if b['t']=='h']; cub={(round((b['x']-60)/120),round((b['z']-60)/120)) for b in sub}
ci,cj=np.round((X-60)/120).astype(int),np.round((Z-60)/120).astype(int); urb=np.ones((N,N),bool)
for a,b in cub: urb&=~((ci==a)&(cj==b))
urb&=~((ci==0)&(cj==-1)); T[urb&(T==3)&(R<373)]=5 # patios de la ciudad: piso duro, con pasto solo en las orillas
B=np.zeros((N,N),bool); caj=list(d['cajas'])
for e in d['edificios']: caj+=e['cajas']
def llena(x0,x1,z0,z1): i0,i1=int(np.floor((x0+E)*px)),int(np.ceil((x1+E)*px)); j0,j1=int(np.floor((z0+E)*px)),int(np.ceil((z1+E)*px)); B[max(0,j0):j1,max(0,i0):i1]=True
for c in caj:
    if c[5]<.5 and c[4]>.1: llena(*c[:4])
for c in d['cuartos']: llena(c['x0'],c['x1'],c['z0'],c['z1'])
for b in d['manzanas']: llena(b['x']-b['w']/2,b['x']+b['w']/2,b['z']-b['d']/2,b['z']+b['d']/2)
L=edt(~B)/px; V=(T.astype(int)*32+np.clip(np.round(L*8),0,31)).astype(np.uint8); V.tofile(D+'maleza.raw'); print({i:round(float((T==i).mean()),3) for i in range(1,6)},'libre %.2f'%(~B).mean())
# dibujo: 3 hojas, papel, 2 hojas más, colilla de periódico, y pasto seco
r=np.random.default_rng(5); K=4; S=128; A=Image.new('RGBA',(S*4*K,S*2*K),(120,90,50,0))
def hoja(i,j,lob,an,col):
    im=Image.new('RGBA',(S*K,S*K),(0,0,0,0)); q=ImageDraw.Draw(im); c=S*K/2; P=[]
    for a in np.linspace(0,2*np.pi,160): rr=S*K*.43*(.6+.4*abs(np.cos(a*lob/2))**.7)*(1-.22*np.sin(a))*(1+r.normal(0,.012)); P.append((c+np.cos(a)*rr*an,c-np.sin(a)*rr))
    q.polygon(P,fill=col+(255,)); ar=np.asarray(im).astype(float); n=np.asarray(Image.fromarray((r.random((24,24))*255).astype(np.uint8)).resize((S*K,S*K),Image.BICUBIC)).astype(float)/255; n2=np.asarray(Image.fromarray((r.random((90,90))*255).astype(np.uint8)).resize((S*K,S*K),Image.BICUBIC)).astype(float)/255; ar[...,:3]*=(.62+.5*n+.25*n2)[...,None]; im=Image.fromarray(np.clip(ar,0,255).astype(np.uint8),'RGBA'); q=ImageDraw.Draw(im)
    ve=tuple(int(x*.55) for x in col)+(255,); q.line([(c,c+S*K*.47),(c,c-S*K*.36)],fill=ve,width=5*K//2)
    for t in np.linspace(.28,-.22,6):
        for s in (-1,1): q.line([(c,c+t*S*K),(c+s*S*K*.28*an*1.1,c+(t-.15)*S*K)],fill=ve,width=K)
    m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(P,fill=255); ImageDraw.Draw(m).line([(c,c+S*K*.49),(c,c)],fill=255,width=5*K//2); im.putalpha(m); A.paste(im,(i*S*K,j*S*K))
hoja(0,0,5,.95,(196,128,62)); hoja(1,0,7,.8,(170,104,52)); hoja(2,0,3,.5,(206,160,84)); hoja(0,1,5,.9,(150,96,54)); hoja(1,1,2,.42,(186,142,76))
def papel(i,j,per):
    im=Image.new('RGBA',(S*K,S*K),(0,0,0,0)); q=ImageDraw.Draw(im); f=S*K; P=[(.1*f,.08*f),(.9*f,.12*f),(.94*f,.9*f),(.08*f,.93*f)]; q.polygon(P,fill=(226,218,198,255))
    for y in np.arange(.2,.86,.045):
        if per: q.line([(.16*f,y*f),(.46*f,y*f)],fill=(96,92,86,255),width=K); q.line([(.54*f,y*f),(.86*f,y*f)],fill=(96,92,86,255),width=K)
        else: q.line([(.18*f,y*f),((.5+.34*r.random())*f,y*f)],fill=(110,110,124,255),width=K)
    if per: q.rectangle([.15*f,.14*f,.86*f,.24*f],fill=(60,56,52,255)); q.rectangle([.55*f,.4*f,.86*f,.62*f],fill=(130,124,114,255))
    ar=np.asarray(im).astype(float); n=np.asarray(Image.fromarray((r.random((9,9))*255).astype(np.uint8)).resize((S*K,S*K),Image.BICUBIC)).astype(float)/255; ar[...,:3]*=(.6+.5*n)[...,None]; A.paste(Image.fromarray(np.clip(ar,0,255).astype(np.uint8),'RGBA'),(i*S*K,j*S*K))
papel(3,0,False); papel(2,1,True)
A=A.resize((S*4,S*2),Image.LANCZOS); A.save('/ruta/al/taller/app48/tex/hojas.webp',quality=90,exact=True); b=Image.new('RGBA',A.size,(90,90,90,255)); b.alpha_composite(A); b.convert('RGB').save('/ruta/al/taller/arbol/hojas.jpg')
p=Image.open('/home/user/juego-zombie/juego/fotos/pasto.webp'); print('pasto',p.size,p.mode); b=Image.new('RGBA',p.size,(90,110,140,255)); b.alpha_composite(p.convert('RGBA')); b.convert('RGB').resize((512,int(512*p.size[1]/p.size[0]))).save('/ruta/al/taller/arbol/pasto.jpg'); p.save('/ruta/al/taller/app48/tex/pasto.webp',quality=90,exact=True)
# la fuente del parque, menos blanca
Zs='/ruta/al/taller/mapa/zonas/'; I=json.load(open(Zs+'indice.json'))
for n in ('g_7_5','g_7_6','g_8_5','g_8_6','l_7_5','l_7_6','l_8_5','l_8_6'):
    q=I[n]['d']; b=bytearray(open(Zs+n+'.bin','rb').read()); P=np.frombuffer(bytes(b),'<f4',q['p'][1]//4,q['p'][0]).reshape(-1,3); c=np.frombuffer(bytes(b),'<f4',q['c'][1]//4,q['c'][0]).reshape(-1,4).copy(); m=(np.hypot(P[:,0]-60,P[:,2]+60)<9)&(P[:,1]>.02)&(P[:,1]<1.3)&(np.abs(c[:,0]-.69**.5)<.02); c[m,:3]=np.sqrt([.36,.34,.3]); b[q['c'][0]:q['c'][0]+q['c'][1]]=c.tobytes(); open(Zs+n+'.bin','wb').write(bytes(b)); print(n,m.sum(),end=' ')
