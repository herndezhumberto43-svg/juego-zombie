import numpy as np, subprocess, wave
from scipy.signal import butter, sosfilt
SR=48000; rng=np.random.default_rng(7)
D=[5,4.25,4,4,4,5,5,3,5,3,3,6,3.5,4,3.75]; S=np.concatenate([[0],np.cumsum(D)]); N=int((S[-1]+.05)*SR); M=np.zeros((N,2))
bp=lambda x,lo,hi: sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
lp=lambda x,f: sosfilt(butter(2,f,'low',fs=SR,output='sos'),x)
def put(x,t,g=1,pan=0):
    i=int(t*SR); n=min(len(x),N-i)
    if n<=0: return
    M[i:i+n,0]+=x[:n]*g*np.sqrt((1-pan)/2)*1.41; M[i:i+n,1]+=x[:n]*g*np.sqrt((1+pan)/2)*1.41
T=lambda d: np.arange(int(d*SR))/SR
nz=lambda d: rng.standard_normal(int(d*SR))
def shot(kind):
    f,dec,low,L,tail={'ak':(5200,34,120,.5,.35),'pist':(6500,46,170,.4,.25),'rif':(4800,24,95,.9,.5),'esc':(3600,17,70,1.0,.6)}[kind]
    t=T(L+.5); x=lp(rng.standard_normal(len(t)),f)*np.exp(-t*dec)*1.5; x[:60]*=np.linspace(0,1,60)
    x+=np.sin(2*np.pi*(low*t+40*(1-np.exp(-t*30))/30*3))*np.exp(-t*18)*1.1
    e=lp(rng.standard_normal(len(t)),900)*np.exp(-t*5.5)*tail*.9*(1-np.exp(-t*30)); y=x+e
    for d,g in((.09,.22),(.17,.14),(.28,.09)): k=int(d*SR); y[k:]+=lp(x,1500)[:-k]*g
    return np.tanh(y*1.3)*.8
def click(f=2200,g=1,d=.06): t=T(d); return (bp(nz(d),f*.6,f*1.6)*np.exp(-t*90)*1.6+np.sin(2*np.pi*f*t)*np.exp(-t*120)*.35)*g
def slide(d=.13,f=2600): t=T(d); return bp(nz(d),f*.5,f*1.5)*np.sin(np.pi*t/d)**.7*.5
def step(g=1): t=T(.16); return (lp(nz(.16),700)*np.exp(-t*38)*2.2+bp(nz(.16),1500,4500)*np.exp(-((t-.03)/.022)**2)*.22)*g
def thud(g=1,f=70): t=T(.4); return (np.sin(2*np.pi*f*t)*np.exp(-t*13)*.9+lp(nz(.4),500)*np.exp(-t*16)*2.2)*g
def scuff(d=.4): t=T(d); return bp(nz(d),700,3800)*np.sin(np.pi*t/d)**2*.35
def cloth(d=.3): t=T(d); return bp(nz(d),400,2500)*np.sin(np.pi*t/d)**2*.22
def brass(): 
    x=np.zeros(int(.4*SR)); 
    for d,g in((0,1),(.11,.55),(.17,.3)): t=T(.1); i=int(d*SR); x[i:i+len(t)]+=np.sin(2*np.pi*4700*t)*np.exp(-t*60)*g*.5+np.sin(2*np.pi*7300*t)*np.exp(-t*80)*g*.3
    return x
def whoosh(d=.26): t=T(d); return bp(nz(d),500,2600)*np.sin(np.pi*t/d)**2.5*1.1
def mp3(f): 
    r=subprocess.run(['ffmpeg','-v','error','-i','/home/user/juego-zombie/juego/assets/sfx/'+f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; x=np.frombuffer(r,np.float32).astype(float); return x/max(1e-6,abs(x).max())
F=24
def sh(k,L,kind,g=.8,pan=0,br=True):
    for i,f in enumerate(L):
        put(shot(kind),S[k]+f/F,g,pan)
        if br: put(brass(),S[k]+f/F+.62,.10+.03*(i%2),.25)
# 0 rifle
put(step(),S[0]+.5,.5); put(step(),S[0]+.72,.5); put(cloth(),S[0]+.45,1); put(click(1700),S[0]+1.2,.25)
sh(0,[44,47,50,66,69,72,88,91,94],'ak',.62)
# 1 camina
for i in range(6): put(step(),S[1]+.3+i*.75,.5)
sh(1,[40,43,46,70,73],'ak',.58)
# 2 pistola
put(cloth(),S[2]+.35,1); put(step(),S[2]+.55,.35); sh(2,[30,40,50,66,74],'pist',.6)
# 3 escopeta
sh(3,[20,62],'esc',.85,br=False)
for f in(20,62): t=S[3]+f/F; put(slide(.16),t+.44,.7); put(click(1300),t+.6,.6); put(slide(.14),t+.7,.7); put(click(1700),t+.86,.7); put(click(1100,d=.09),t+1.25,.16)
# 4 recarga
t=S[4]; put(cloth(),t+.2,1); put(click(1500),t+.93,.6); put(slide(.1),t+.98,.4); put(cloth(.4),t+1.4,1); put(click(900,d=.1),t+1.78,.45); put(click(1300,d=.09),t+1.86,.25); put(cloth(.3),t+1.95,1); put(slide(.12,1800),t+2.55,.4); put(click(1400),t+2.74,.7); put(thud(.2,120),t+2.75,.5); put(click(2100),t+2.79,.5); put(cloth(),t+3.2,.9)
# 5 agachado
t=S[5]; put(cloth(.5),t+.35,1.1); [put(step(),t+1.45+i*.535,.36) for i in range(6)]
# 6 rodilla
t=S[6]; put(cloth(.4),t+.2,1.1); put(thud(.5,90),t+.72,.35); sh(6,[30,84],'rif',.85,br=False)
for f in(30,84): u=t+f/F; put(click(1900),u+.55,.5); put(slide(.15),u+.63,.6); put(brass(),u+1.25,.16); put(slide(.15),u+.85,.6); put(click(1500),u+1.08,.6)
# 7 al suelo
t=S[7]; put(cloth(.5),t+.15,1.2); put(thud(.6,95),t+.62,.4); put(step(),t+.7,.4); put(thud(.9,65),t+1.42,.6); put(scuff(.4),t+1.4,.6); put(click(1200),t+1.5,.25)
# 8 arrastra
for i in range(7): put(scuff(.5),S[8]+.05+i*.775,.75,(-1)**i*.25); put(thud(.4,85),S[8]+.4+i*.775,.16); put(click(1100,d=.08),S[8]+.42+i*.775,.10)
# 9 acostado
sh(9,[22,25,28,46,49,52],'ak',.6)
# 10 golpe
t=S[10]; put(thud(1,85),t+.5,1.0); put(whoosh(.2),t+.36,.6); put(step(),t+.68,.6); put(cloth(.5),t+.75,1.3); put(scuff(.3),t+.7,.4)
# 11 comparación
for i in range(11): put(step(),S[11]+.3+i*.536,.42,-.4)
for i in range(5): put(step(),S[11]+.42+i*1.19,.33,0); put(scuff(.3),S[11]+.9+i*1.19,.28,0)
for i in range(4): put(step(),S[11]+.6+i*1.345,.3,.4); put(scuff(.45),S[11]+1.1+i*1.345,.42,.4)
# 12 herida corriendo
for i in range(8): put(step(),S[12]+.1+i*.4695,.55 if i%2 else .36); 
# 13 machete
t=S[13]; put(mp3('z-growl1.mp3'),t+.05,.38,-.3); [put(scuff(.35),t+.1+i*.55,.4,-.35) for i in range(3)]; put(cloth(),t+1.3,1); put(whoosh(),t+1.72,1.0); put(thud(.9,110),t+1.92,.8); put(bp(nz(.14),900,3500)*np.exp(-T(.14)*28),t+1.92,.5); put(mp3('z-snarl2.mp3')[:int(.8*SR)],t+1.95,.4,-.3); put(thud(1,60),t+2.78,.8,-.4); put(step(),t+1.8,.6)
# 14 cae
t=S[14]; put(cloth(.5),t+.5,1.2); put(thud(.8,80),t+.92,.6); put(cloth(.4),t+1.7,1.2); put(step(),t+1.98,.5); put(thud(1,62),t+2.18,.85); put(scuff(.4),t+2.2,.5)
w=lp(rng.standard_normal(N),420); t=np.arange(N)/SR; w=w*(.6+.4*np.sin(t*.7)*np.sin(t*.23+1)); M+=np.stack([w,np.roll(w,900)],1)*.055
M=np.tanh(M*1.05); M*=.89/abs(M).max(); f=int(.4*SR); M[-f:]*=np.linspace(1,0,f)[:,None]
with wave.open('snd2.wav','wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((M*32767).astype('<i2').tobytes())
print('ok',N/SR, 'rms',round(float(np.sqrt((M**2).mean())),3))
