# el sonido del helicóptero (hecho con código: el golpe de las aspas, el aire y la turbina) y la música del final, que es la misma del juego original
import numpy as np, wave, shutil, sys
A=sys.argv[1]; R=22050; rng=np.random.default_rng(7); G=12.0; N=36; n=int(R/G)*N; t=np.arange(n)/R   # 36 golpes: 3 segundos exactos, para que dé la vuelta sin brinco
F=np.fft.rfftfreq(n,1/R)
def ruido(a,b,s=1.0):   # ruido que da la vuelta: se arma por frecuencias
    X=rng.normal(size=F.size)+1j*rng.normal(size=F.size); X*=np.exp(-((np.log(np.maximum(F,1))-np.log(np.sqrt(a*b)))/(np.log(b/a)*.5))**2)*s; x=np.fft.irfft(X,n); return x/np.abs(x).max()
per=n//N; u=np.arange(n)%per/R; k=np.arange(n)//per
fuerza=1+.10*np.array([0,1,-.4,.6]*9)[k]   # cuatro aspas, ninguna suena igual
env=np.exp(-u*34)*np.minimum(1,u*900); golpe=np.sin(2*np.pi*(74*u-60*u*u))*env+.55*np.sin(2*np.pi*37*u)*np.exp(-u*22)*np.minimum(1,u*500)
aire=ruido(180,1400)*(.22+.78*np.exp(-u*17)*np.minimum(1,u*400)); cola=ruido(700,3600)*(.5+.5*np.sin(2*np.pi*62*t))
f1=round(1180*n/R)*R/n; f2=round(2230*n/R)*R/n; turb=.6*np.sin(2*np.pi*f1*t)+.3*np.sin(2*np.pi*f2*t)
x=.78*golpe*fuerza+.62*aire*fuerza+.10*cola+.03*turb+.20*ruido(60,300); x=np.tanh(x*1.15); x/=np.abs(x).max()*1.06
w=wave.open(A+'/sonido/heli0.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32000).astype('<i2').tobytes()); w.close()
i=open(A+'/sonido/tunel0.wav.import').read().split('[params]')[1]; open(A+'/sonido/heli0.wav.import','w').write('[remap]\n\nimporter="wav"\ntype="AudioStreamWAV"\n\n[deps]\n\nsource_file="res://sonido/heli0.wav"\n\n[params]'+i)
for m in ('horda','final'): shutil.copyfile(f'/home/user/juego-zombie/juego/assets/music/{m}.mp3',f'{A}/sonido/musica-{m}.mp3')
print('helicóptero',round(n/R,2),'s; salto al dar la vuelta',abs(x[0]-x[-1]).round(4))
