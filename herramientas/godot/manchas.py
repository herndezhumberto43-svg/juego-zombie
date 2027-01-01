# texturas propias de sangre, balazos, humo y fogonazo (hechas con ruido, sin fotos de nadie)
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
T='/ruta/al/taller/app48/tex/'; r=np.random.default_rng(11); N=256
def ruido(n,esc,oct=4):
    o=np.zeros((n,n)); a=1
    for k in range(oct): o+=a*gf(r.standard_normal((n,n)),esc/2**k,mode='wrap')*(esc/2**k); a*=.55
    return (o-o.min())/(o.max()-o.min())
Y,X=np.mgrid[0:N,0:N]; cx=(X-N/2)/(N/2); cy=(Y-N/2)/(N/2)
def gota(a,x,y,rx,ry,g,f=1):
    c,s=np.cos(g),np.sin(g); u=((cx-x)*c+(cy-y)*s)/rx; v=(-(cx-x)*s+(cy-y)*c)/ry; np.maximum(a,f*np.clip(1.6-1.6*np.sqrt(u*u+v*v)+.35,0,1),out=a)
def sangre(h): # h = grosor 0-1 -> color y alfa
    w=ruido(N,26); w2=ruido(N,7); q=mc(h,[Y+(w-.5)*26+(w2-.5)*7,X+(ruido(N,26)-.5)*26],order=1); a=np.clip((q-.30)/.16,0,1); g=np.clip((q-.3)/.7,0,1)
    borde=np.exp(-((q-.36)/.05)**2); c=np.stack([.30-.13*g-.05*borde,.018-.008*g,.014-.006*g],-1)*(.8+.4*w2[...,None]); b=np.clip((1.02-np.maximum(abs(cx),abs(cy)))/.08,0,1); return np.dstack([c,a*(.72+.26*g)*b])
def salpica(n=26,nuc=.34,lejos=.9):
    h=np.zeros((N,N)); 
    for _ in range(6): t=r.uniform(0,6.28); d=r.uniform(0,nuc*.6); gota(h,np.cos(t)*d,np.sin(t)*d,r.uniform(.1,nuc),r.uniform(.1,nuc*.8),t)
    for _ in range(n): t=r.uniform(0,6.28); d=nuc+(lejos-nuc)*r.random()**1.3; s=r.uniform(.012,.05)*(1.25-d); gota(h,np.cos(t)*d,np.sin(t)*d,s*r.uniform(1,3.4),s,t)
    return sangre(h)
def charco():
    h=np.zeros((N,N))
    for _ in range(9): t=r.uniform(0,6.28); d=r.uniform(0,.36); gota(h,np.cos(t)*d,np.sin(t)*d*.85,r.uniform(.26,.5),r.uniform(.24,.42),t)
    for _ in range(5): t=r.uniform(0,6.28); d=r.uniform(.68,.85); gota(h,np.cos(t)*d,np.sin(t)*d,.05,.035,t)
    return sangre(h)
def chorrea():
    h=np.zeros((N,N)); gota(h,0,-.72,.42,.17,0)
    for x in r.uniform(-.34,.34,7):
        l=r.uniform(.3,1.5); y=-.7
        for k in np.linspace(0,1,60): gota(h,x+.02*np.sin(k*9+x*20),y+l*k,.022+.008*(1-k),.03,0)
        gota(h,x+.02*np.sin(9+x*20),y+l,.035,.05,0)
    return sangre(h)
def balazo(metal):
    d=np.sqrt(cx**2+cy**2); th=np.arctan2(cy,cx); k=ruido(N,18)-.5; k2=ruido(N,6)-.5; rr=.17+.05*np.interp(th,np.linspace(-np.pi,np.pi,25),np.r_[v:=r.uniform(-1,1,24),v[0]]); hoyo=np.clip((rr*.8-d)/.04+.5,0,1); aro=np.clip((rr*(1.5 if metal else 2.9)+k*.34-d)/.06,0,1)*(1-hoyo)
    luz=np.clip(.5+(-cx*.5-cy*.8)/np.maximum(d,.05)*.5,0,1); c=np.zeros((N,N,3)); base=(.30 if metal else .36)*(.6+.9*luz)+k2*.16; c+=base[...,None]*(np.array([1,1,1.03]) if metal else np.array([1,.97,.92])); a=aro*(.85 if metal else .7)
    if not metal:
        for t in r.uniform(0,6.28,6): u=np.abs(np.angle(np.exp(1j*(th-t)))); g=np.clip(1-u*d/.02,0,1)*np.clip((.8-d)/.4,0,1)*(d>.1); c=c*(1-g[...,None]*.9); a=np.maximum(a,g*.75)
    c=c*(1-hoyo[...,None]); a=np.maximum(a,hoyo*.97); sombra=np.clip(1-d/.6,0,1)**2*.35; c=np.where((a>.02)[...,None],c,0); return np.dstack([c,np.maximum(a,sombra)])
C=[salpica(),salpica(34,.26),salpica(20,.4),salpica(44,.2,.97),charco(),charco(),salpica(30,.3),salpica(24,.36),chorrea(),chorrea(),balazo(0),balazo(0),balazo(0),balazo(1),balazo(1),balazo(1)]
A=np.zeros((N*4,N*4,4))
for i,c in enumerate(C): A[i//4*N:i//4*N+N,i%4*N:i%4*N+N]=c
def srgb(c): c=np.clip(c,0,1); return np.where(c<.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def guarda(a,n): # el color se extiende fuera del alfa para que al achicarse no salgan orillas
    al=a[...,3]; p=a[...,:3]*al[...,None]; s=6; col=np.stack([gf(p[...,k],s) for k in range(3)],-1)/np.maximum(gf(al,s),1e-4)[...,None]; w=np.clip(al*8,0,1)[...,None]; c=a[...,:3]*w+col*(1-w); Image.fromarray((np.dstack([srgb(c),np.clip(al,0,1)])*255+.5).astype(np.uint8)).save(T+n)
guarda(A,'manchas.png')
# humo (2), rocío de sangre (2): blanco con alfa, el color lo pone cada uso
H=np.zeros((N*2,N*2,4)); H[...,:3]=1; d=np.sqrt(cx**2+cy**2)
for i in range(2): k=ruido(N,40,5); H[0:N,i*N:i*N+N,3]=np.clip((1-d-.1)*1.5*(.35+1.3*k)-.1,0,1)**1.3
for i in range(2):
    h=np.zeros((N,N)); m=ruido(N,20,5)
    for _ in range(90): t=r.uniform(0,6.28); q=r.random()**.7*.85; s=r.uniform(.008,.045)*(1.1-q); gota(h,np.cos(t)*q,np.sin(t)*q,s*r.uniform(1,3),s,t,r.uniform(.5,1))
    H[N:,i*N:i*N+N,3]=np.clip(np.clip((1-d*1.35),0,1)*(m*1.3)+gf(h,.8),0,1)
guarda(H,'humo.png')
# fogonazo: núcleo y picos
F=np.zeros((N,N)); th=np.arctan2(cy,cx)
for t,l,w in [(0,1,.10),(np.pi,.7,.09),(1.5,.72,.08),(-1.6,.76,.08),(.8,.55,.06),(-2.4,.5,.06),(2.3,.5,.06),(-.7,.6,.06)]: u=np.angle(np.exp(1j*(th-t))); F+=np.clip(1-abs(u)*d/w,0,1)**1.5*np.clip(1-d/l,0,1)**1.2
F=np.clip(F*.8+np.exp(-(d/.2)**2)*1.5,0,1.6)*np.clip((1-d)/.15,0,1); f=np.dstack([np.clip(F*1.5,0,1),np.clip(F**1.35*1.1,0,1),np.clip(F**2.4*.8,0,1)]); Image.fromarray((f*255).astype(np.uint8)).save(T+'fogonazo.png')
v=Image.open(T+'manchas.png'); g=Image.new('RGB',v.size,(118,112,104)); g.paste(v,(0,0),v); g.save('/ruta/al/taller/nuevo/manchas_ver.png')
