# sonidos de ambiente del juego original (lluvia, truenos, grillos, pájaros, búho), hechos aquí con la misma receta
import numpy as np, sys, os
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
S=22050; out=sys.argv[1]; r=np.random.default_rng(11); os.makedirs(out,exist_ok=True)
def guarda(n,a,pico=.8): a=a/np.abs(a).max()*pico; wavfile.write(f'{out}/{n}.wav',S,(a*32767).astype('<i2')); print(n,round(len(a)/S,2),'s')
def f(a,t,fc,o=2): return sosfilt(butter(o,fc,t,fs=S,output='sos'),a)
def vuelta(a,n): # que el final se junte con el principio
    k=np.linspace(0,1,n); b=a[:-n].copy(); b[:n]=b[:n]*np.sqrt(k)+a[-n:]*np.sqrt(1-k); return b
def eco(a,s=1.6,m=.25): n=int(S*s); h=r.normal(0,1,n)*np.exp(-np.linspace(0,7,n)); h=f(h,'low',3000); h/=np.sqrt((h**2).sum()); w=fftconvolve(a,h); b=np.concatenate([a,np.zeros(len(w)-len(a))]); return b+w*m
def canto(a,t,f0,f1,d,v,tipo='sine'):
    n=int(S*d); i=int(S*t); x=np.arange(n)/n; fr=f0*(f1/f0)**x; ph=2*np.pi*np.cumsum(fr)/S; w=np.sin(ph) if tipo=='sine' else 2/np.pi*np.arcsin(np.sin(ph)); at=max(1,int(n*.3) if d*.3<.015 else int(.015*S)); e=np.exp(np.linspace(0,-6,n)); e[:at]*=np.linspace(0,1,at); a[i:i+n]+=w*e*v
# lluvia: ruido parejo con gotas sueltas
n=S*6; a=f(f(r.normal(0,1,n),'high',380),'low',5200); a/=a.std(); g=np.zeros(n)
for _ in range(420):
    i=r.integers(0,n-800); d=int(S*.016); g[i:i+d]+=f(r.normal(0,1,d),'band',[x for x in (lambda c:(c*.85,min(c*1.15,10500)))(r.uniform(2500,7000))])*np.exp(-np.linspace(0,6,d))*r.uniform(1.5,6)
guarda('lluvia0',vuelta(a+g,S//2),.6)
# truenos
for k in range(2):
    for cerca in (1,0):
        d=r.uniform(3.2,4.6); n=int(S*d); w=r.normal(0,1,n); o=np.zeros(n); b=512; z=None
        for i in range(0,n,b): # el filtro se va cerrando
            fc=(900 if cerca else 320)*(80/(900 if cerca else 320))**(i/n); sos=butter(2,fc,'low',fs=S,output='sos'); z=np.zeros((1,2)) if z is None else z; o[i:i+b],z=sosfilt(sos,w[i:i+b],zi=z)
        o/=np.sqrt(np.interp(np.arange(n)/n,[0,1],[1,.25])); t=np.arange(n)/S; e=np.interp(t,[0,.08,.6,d],[0,1,.35,0])*(1+.5*np.interp(t,np.linspace(0,d,14),r.uniform(-1,1,14))); guarda(('tronido' if cerca else 'tronido-lejos')+str(k),eco(o*e,2.2,.5),.9)
# noche: grillos
n=S*7; a=np.zeros(n+S); t=np.arange(len(a))/S
for fc,ps,v in ((4300,17,1),(4750,21,.55),(3900,14,.4)):
    p=np.clip(np.sin(2*np.pi*ps*t),0,1)**2; c=np.zeros(len(a)); x=r.uniform(0,.5)
    while x<len(a)/S: d=r.uniform(.4,.9); c[int(x*S):int((x+d)*S)]=1; x+=d+r.uniform(.3,.8)
    c=f(c,'low',12,1); a+=np.sin(2*np.pi*fc*t)*p*(.15+.85*c)*v
guarda('noche0',vuelta(a,S//2),.5)
# pájaros y búho
for k in range(4):
    a=np.zeros(S*3); b=r.uniform(2400,4200)
    if k==0: [canto(a,i*.11,b,b*1.4,.07,1) for i in range(7)]
    elif k==1: canto(a,0,b*1.2,b*.8,.35,1); canto(a,.45,b*1.1,b*.7,.3,.8)
    elif k==2:
        for i in range(3): canto(a,i*.5,b,b*1.6,.12,.9); canto(a,i*.5+.14,b*1.6,b*.9,.15,.8)
    else: q=r.uniform(1400,1900); canto(a,0,q,q*.9,.5,1,'tri'); canto(a,.6,q*1.1,q,.45,.9,'tri')
    guarda(f'ave{k}',eco(a[:int(S*1.7)],1.2,.3),.5)
for k in range(2): a=np.zeros(S*2); q=r.uniform(330,390); canto(a,0,q,q*.92,.35,1); canto(a,.55,q,q*.9,.22,.85); canto(a,.85,q*1.02,q*.88,.6,1); guarda(f'buho{k}',eco(a[:int(S*1.6)],1.8,.5),.6)
