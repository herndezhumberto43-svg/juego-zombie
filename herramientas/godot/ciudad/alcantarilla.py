# Datos y sonidos de la alcantarilla: dónde están las coladeras (del mapa original) y dos sonidos hechos aquí: gotas y agua que corre.
import json, struct, os, numpy as np, wave
S='/ruta/al/taller'; A=S+'/godot/'+os.environ.get('APP','app09')
L=json.load(open(S+'/mapa/datos/misiones.json'))['lad']
# var_to_bytes de un arreglo de arreglos de 4 decimales (formato de Godot), con su largo delante como lo guarda store_var
def v(x):
    if isinstance(x,list): return struct.pack('<II',28,len(x))+b''.join(v(q) for q in x)
    return struct.pack('<Id',3|(1<<16),float(x))
b=v([[l['mx'],l['mz'],l['x'],l['z']] for l in L]); open(A+'/campo/alcantarilla.dat','wb').write(struct.pack('<I',len(b))+b)
r=np.random.default_rng(5); R=22050
def guarda(n,x):
    w=wave.open(f'{A}/sonido/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(x,-1,1)*32000).astype('<i2').tobytes()); w.close()
def banda(x,a,b): f=np.fft.rfft(x); k=np.fft.rfftfreq(len(x),1/R); g=1/(1+(a/np.maximum(k,1e-3))**4)/(1+(k/b)**4); return np.fft.irfft(f*g,len(x))
for i,(f0,f1,d,t) in enumerate([(820,1350,38,.05),(1050,1800,46,.04),(640,980,30,.07),(1300,2300,55,.03)]): # la gota: una burbuja que sube de tono, y su chasquido
    n=int(R*.42); s=np.arange(n)/R; f=f0+(f1-f0)*(1-np.exp(-s/t)); x=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-s*d)*.55; c=banda(r.normal(size=n),1800,6500)*np.exp(-s*190)*.5; e=int(R*(.06+.02*i)); y=x+c; y[e:]+=.22*x[:-e]
    guarda(f'gota{i}',y*np.minimum(1,np.arange(n)/12)*np.minimum(1,(n-np.arange(n))/400)*.85)
n=R*9; s=np.arange(n)/R; x=banda(r.normal(size=n),35,150)*2.2+banda(r.normal(size=n),260,1400)*(.34+.10*np.sin(2*np.pi*s/3)+.06*np.sin(2*np.pi*s/1.5+1)) # un rumor grave y el hilo de agua
for _ in range(150): # burbujas sueltas
    k=int(r.integers(0,n)); m=int(R*.09); q=np.arange(m)/R; f=r.uniform(300,900); g=np.sin(2*np.pi*(f*q+f*3*q*q))*np.exp(-q*r.uniform(40,80))*r.uniform(.02,.10)*np.minimum(1,np.arange(m)/30); x[(k+np.arange(m))%n]+=g
guarda('tunel0',x/np.abs(x).max()*.8)
print(len(L),'coladeras', len(b))
