# sonidos que se oyen a lo lejos y la fogata, con las recetas del juego original (audio.js). Perros, cuervos y gritos: los mismos del juego, apagados por la distancia.
import numpy as np, sys, subprocess
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
S=22050; D=sys.argv[1]; r=np.random.default_rng(23)
def guarda(n,a,pico=.5): a=a/np.abs(a).max()*pico; q=int(.01*S); a[:q]*=np.linspace(0,1,q); a[-q:]*=np.linspace(1,0,q); wavfile.write(f'{D}/{n}.wav',S,(a*32767).astype('<i2')); print(n,round(len(a)/S,2),'s')
def f(a,t,fc,o=2): return sosfilt(butter(o,fc,t,fs=S,output='sos'),a)
def eco(a,s=1.6,m=.35): n=int(S*s); h=f(r.normal(0,1,n)*np.exp(-np.linspace(0,7,n)),'low',2600); h/=np.sqrt((h**2).sum()); w=fftconvolve(a,h); return np.concatenate([a,np.zeros(len(w)-len(a))])+w*m
def lee(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{D}/{n}','-ac','1','-ar',str(S),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def en(a,t,x): i=int(t*S); n=min(len(x),len(a)-i); a[i:i+n]+=x[:n]
for k in range(2): # ladridos a lo lejos
    a=np.zeros(int(S*3)); t=.02
    for i in range(3+k): x=lee(f'an-bark{(i+k)%4}.wav'); en(a,t,f(x/np.abs(x).max(),'low',1700+300*k)*r.uniform(.7,1)); t+=r.uniform(.4,.62)
    guarda(f'perro-lejos{k}',eco(a[:int((t+.4)*S)],1.5,.4),.5)
for k in range(2): x=lee(f'an-caw{k}.wav'); guarda(f'cuervo-lejos{k}',eco(f(x,'low',2600),1.4,.35),.5)
for k in range(2): x=lee(f'z-shriek{k+1}.mp3'); i=np.arange(0,len(x)-1,.88+.06*k); guarda(f'grito-lejos{k}',eco(f(np.interp(i,np.arange(len(x)),x),'low',2100),2.0,1.0),.6)
t=np.arange(S*6)/S; u=t%1; fr=np.where(u<.5,620+520*u,880-520*(u-.5)); ph=np.cumsum(fr)/S; a=f(2/np.pi*np.arcsin(np.sin(2*np.pi*ph)),'low',1200)*np.interp(t,[0,1.5,6],[0,1,0])**2; guarda('sirena0',eco(a,1.8,.5),.35)
for k in range(2): # metal que cruje
    n=int(S*1.6); q=np.arange(n)/S; fr=np.interp(q,[0,1.4],[r.uniform(90,140),r.uniform(60,90)]); w=2*((np.cumsum(fr)/S)%1)-1; guarda(f'metal{k}',eco(f(w,'band',[540,660],1)*np.interp(q,[0,.3,1.5,1.6],[0,1,.05,0]),1.8,.8),.35)
a=np.zeros(int(S*4.2)) # alarma de carro lejana
for i in range(8):
    for dt,h in ((0,1100),(.25,800)): q=np.arange(int(S*.22))/S; en(a,i*.5+dt,np.sign(np.sin(2*np.pi*h*q))*np.exp(-q*5))
guarda('alarma0',eco(f(a,'low',1500),1.6,.6),.25)
n=int(S*.45); guarda('vidrio-lejos0',eco(f(r.normal(0,1,n),'high',3000)*np.exp(-np.linspace(0,7,n)),1.5,.5),.3)
for k in range(2): # ranas
    a=np.zeros(S*3); t=.02
    for i in range(6+3*k): q=np.arange(int(S*.12)); x=q/len(q); fr=r.uniform(500,700)*(r.uniform(.55,.65))**x; en(a,t,np.sign(np.sin(2*np.pi*np.cumsum(fr)/S))*np.exp(-4*x)*np.minimum(1,x*12)); t+=r.uniform(.2,.34)
    guarda(f'rana{k}',eco(f(a[:int((t+.1)*S)],'low',1900),1.0,.3),.35)
# fogata: soplo parejo y chasquidos; el final se junta con el principio
n=int(S*5.5); a=f(r.normal(0,1,n),'band',[1500,3600],1); a/=a.std(); a*=.16*(1+.35*np.interp(np.arange(n),np.linspace(0,n,24),r.uniform(-1,1,24)))
a+=f(r.normal(0,1,n),'low',240)*.9
for _ in range(95): i=r.integers(0,n-900); d=int(S*r.uniform(.006,.022)); c=r.uniform(1500,4000); a[i:i+d]+=f(r.normal(0,1,d),'band',[c*.7,min(c*1.4,10400)])*np.exp(-np.linspace(0,6,d))*r.uniform(1,5)**1.3
q=S//2; k=np.linspace(0,1,q); b=a[:-q].copy(); b[:q]=b[:q]*np.sqrt(k)+a[-q:]*np.sqrt(1-k); b=b/np.abs(b).max()*.7; wavfile.write(f'{D}/fuego0.wav',S,(b*32767).astype('<i2')); print('fuego0',len(b)/S)
