# sonidos de los vehículos, hechos aquí mismo: motor (se repite sin corte), arranque, choque, atropello, claxon y gasolina
import numpy as np,wave,sys
S=22050; D=sys.argv[1]+'/'; rg=np.random.default_rng(7)
def guarda(n,x,pico=.8): x=x/np.abs(x).max()*pico; w=wave.open(D+n,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(S); w.writeframes((x*32767).astype('<i2').tobytes()); w.close(); print(n,round(len(x)/S,2),'s')
def filtra(x,lo,hi,orden=2,vuelta=False): # con vuelta=True el final empata con el principio
    n=len(x); X=np.fft.rfft(x); f=np.fft.rfftfreq(n,1/S); g=1/np.sqrt(1+(f/hi)**(2*orden))
    if lo>0: g*=1/np.sqrt(1+(lo/np.maximum(f,1e-6))**(2*orden))
    return np.fft.irfft(X*g,n)
def motor(): # 4 cilindros a 1500 vueltas: 50 explosiones por segundo, cada cilindro un poquito distinto
    n=S*2; t=np.arange(n)/S; f=50; x=np.zeros(n); fu=[1.,.86,1.07,.93]; of=[0,.0006,-.0005,.0003]
    for k in range(int(2*f)):
        c=k%4; t0=k/f+of[c]; u=np.mod(t-t0,2.); e=np.exp(-u*95)*(u<.12); x+=fu[c]*e*(np.sin(2*np.pi*88*u)+.55*np.sin(2*np.pi*171*u+.6)+.3*np.sin(2*np.pi*322*u+1.)+.14*np.sin(2*np.pi*640*u))
    r=filtra(rg.normal(size=n),120,900); am=.55+.45*np.cos(2*np.pi*f*t)**2; x=x/np.abs(x).max()+.16*r/np.abs(r).max()*am; y=filtra(x,35,1500,1); return y+.18*np.tanh(3*y/np.abs(y).max())*np.abs(y).max()
def arranca():
    n=int(S*1.55); t=np.arange(n)/S; x=np.zeros(n)
    for k in range(8): # la marcha
        t0=.04+k*.105; u=t-t0; e=(u>0)*np.exp(-np.maximum(u,0)*22); x+=e*(.6*np.sin(2*np.pi*(118+6*k)*u)+.35*np.sin(2*np.pi*236*u)+.28*filtra(rg.normal(size=n),600,2600)*3)
    u=t-.9; f=np.where(u<.18,38+u*360,np.maximum(104-(u-.18)*150,50)); ph=np.cumsum(np.where(u>0,f,0))/S; e=np.clip(u*9,0,1)*np.exp(-np.maximum(u-.25,0)*2.4); p=np.mod(ph,1); x+=1.5*e*np.exp(-p*5)*np.sin(2*np.pi*p*1.8)+.3*e*filtra(rg.normal(size=n),100,700)*2.2
    fin=np.clip((t[-1]-t)/.12,0,1); return filtra(x*fin,40,3800,1)
def choque(k):
    n=int(S*1.15); t=np.arange(n)/S; x=3.2*np.exp(-t*16)*filtra(rg.normal(size=n),30,420); x+=1.3*np.exp(-t*7)*filtra(rg.normal(size=n),500,2600)
    for f in rg.uniform(230,2400,11): x+=.35*np.exp(-t*rg.uniform(7,16))*np.sin(2*np.pi*f*t+rg.uniform(0,6))
    for _ in range(26): # vidrio que cae
        t0=.05+rg.exponential(.2); u=t-t0; x+=(u>0)*.3*np.exp(-np.maximum(u,0)*rg.uniform(50,130))*np.sin(2*np.pi*rg.uniform(3200,7600)*u)
    return x*np.clip((t[-1]-t)/.1,0,1)
def golpe():
    n=int(S*.45); t=np.arange(n)/S; return 2*np.exp(-t*19)*np.sin(2*np.pi*(95-60*t)*t)+1.4*np.exp(-t*26)*filtra(rg.normal(size=n),60,900)*2
def claxon():
    n=int(S*.72); t=np.arange(n)/S; x=sum(np.tanh(2.4*np.sin(2*np.pi*f*t)) for f in (392,494)); return filtra(x,180,2300,1)*np.clip(t/.02,0,1)*np.clip((t[-1]-t)/.07,0,1)
def gas():
    n=int(S*2.3); t=np.arange(n)/S; r=filtra(rg.normal(size=n),300,2200); g=np.zeros(n)
    for k in range(17): t0=.1+k*.125+rg.uniform(-.02,.02); u=t-t0; f=rg.uniform(190,330); g+=(u>0)*np.exp(-np.maximum(u,0)*24)*np.sin(2*np.pi*(f+500*np.maximum(u,0))*u)
    return (r*1.1/np.abs(r).max()*(.6+.4*np.sin(2*np.pi*8*t)**2)+.75*g)*np.clip(t/.1,0,1)*np.clip((t[-1]-t)/.2,0,1)
guarda('motor0.wav',motor(),.7); guarda('arranca0.wav',arranca()); [guarda(f'choque{k}.wav',choque(k),.9) for k in range(3)]; [guarda(f'atropella{k}.wav',golpe(),.9) for k in range(2)]; guarda('claxon0.wav',claxon(),.6); guarda('gas0.wav',gas(),.55)
