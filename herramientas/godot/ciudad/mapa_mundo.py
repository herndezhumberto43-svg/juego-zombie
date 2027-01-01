# mapa del mundo para la pantalla (1 pixel = 2 m): terreno con relieve, agua, bosques, siembras, caminos y casas
import numpy as np,json,struct
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates as mc,gaussian_filter as gf
D='/ruta/al/taller/mapa/datos/'; G='/ruta/al/taller/app48/'; N=3000; W=json.load(open(D+'k_mundo.json')); S=json.load(open(D+'k_sitios.json'))
H=np.fromfile(D+'k_alto0.bin',np.float32).reshape(2561,2561); c=(np.arange(N)+.5)*2-3000; X,Z=np.meshgrid(c,c); q=[(Z+3200)/2.5,(X+3200)/2.5]; h=mc(H,q,order=1)
T=np.array(Image.open(G+'tex/campo_color.png').convert('RGB')).astype(np.float32); n=T.shape[0]; u=[(Z+3200)/6400*n-.5,(X+3200)/6400*n-.5]; t=np.dstack([mc(T[...,i],u,order=1,mode='nearest') for i in range(3)])
g=t.mean(-1,keepdims=True); t=g+(t-g)*.9; t=t/max(1,np.percentile(t,99))*.62*255; t=t*.55+np.array([104,112,80])*.45 # parejo y claro, que se lean los letreros
hh=gf(h,1.2); k=np.clip((h-40)/80,0,1); hh=hh*(1-k)+gf(h,5)*k; gy,gx=np.gradient(hh,2.0); l=(-gx*.62-gy*.62+.5)/np.sqrt(gx*gx+gy*gy+1); f=1+.72*np.tanh((l-.5)*1.5); t*=f[...,None]*1.06
k=np.clip((h-60)/170,0,1)[...,None]; t=t*(1-k*.45)+np.array([176,172,160])*np.clip(f,.55,1.35)[...,None]*k*.45
# arboles: el tono baja donde hay bosque
b=open(G+'campo/arboles.dat','rb').read(); ini=np.frombuffer(b,'<i4',1601); R=np.frombuffer(b,np.uint8,offset=6404); print('arboles',ini[-1],len(R)/max(1,ini[-1]))
np.save(D+'k_mapa_base.npy',t.astype(np.float32)); print(t.min(),t.max())
RX=[] # cada árbol oscurece su lugar
m=R[:ini[-1]*8].reshape(-1,8); px=np.frombuffer(m[:,0:2].tobytes(),'<u2')*.1-3200; pz=np.frombuffer(m[:,2:4].tobytes(),'<u2')*.1-3200; i=((pz+3000)/2).astype(int); j=((px+3000)/2).astype(int); w=(i>=0)&(j>=0)&(i<N)&(j<N); B=np.zeros((N,N),np.float32); np.add.at(B,(i[w],j[w]),1); B=np.clip(gf(B,1.25)*6.5,0,1)[...,None]
t=t*(1-B*.62)+np.array([46,66,40])*np.clip(f,.6,1.35)[...,None]*B*.62
# agua: donde el terreno queda debajo del nivel, cerca del río, arroyo, lago o mar
ag=np.fromfile(D+'k_agua.bin',np.float32); 
yw=W['agua']; az=np.clip((yw-.1-h)/.5,0,1); az=gf(az.astype(np.float32),.6)[...,None]; pr=np.clip((yw-h)/2.5,0,1)[...,None]; t=t*(1-az)+(np.array([92,128,140])*(1-pr)+np.array([62,98,116])*pr)*az
E2=2; im=Image.fromarray(np.clip(t,0,255).astype(np.uint8)).resize((N*E2,N*E2),Image.BICUBIC); g=ImageDraw.Draw(im); K=E2/2; q=lambda x,z:((x+3000)*K,(z+3000)*K)
def poli(p,c,b=None): g.polygon([q(*v) for v in p],fill=c,outline=b)
def giro(x,z,w,d,a): ca,sa=np.cos(a),np.sin(a); return [(x+ca*u+sa*v,z-sa*u+ca*v) for u,v in ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
for p in W['pois']:
    if p['type']=='field': poli(giro(p['x'],p['z'],p['w'],p['d'],p.get('ry',0) or 0),[(136,126,82),(150,146,76),(176,152,84)][p['kind']],(96,92,62))
def linea(a,b,w,c):
    d=np.hypot(b[0]-a[0],b[1]-a[1]); 
    if d<.01: return
    nx,nz=-(b[1]-a[1])/d*w/2,(b[0]-a[0])/d*w/2; poli([(a[0]+nx,a[1]+nz),(b[0]+nx,b[1]+nz),(b[0]-nx,b[1]-nz),(a[0]-nx,a[1]-nz)],c)
    for v in (a,b): x,y=q(*v); r=w/2*K; g.ellipse([x-r,y-r,x+r,y+r],fill=c)
def dentro(s): return max(abs(s['a'][0]),abs(s['a'][1]),abs(s['b'][0]),abs(s['b'][1]))<380
SG=[s for s in W['seg'] if not dentro(s)]
for s in SG:
    if s['dirt']: linea(s['a'],s['b'],9,(122,106,76))
for s in SG:
    if s['dirt']: linea(s['a'],s['b'],6,(168,148,108))
for s in SG:
    if not s['dirt'] and not s['rail']: linea(s['a'],s['b'],s['w']+13,(62,62,58))
for s in SG:
    if not s['dirt'] and not s['rail']: linea(s['a'],s['b'],s['w']+7,(206,196,160) if s['ring'] else (188,182,158))
for s in SG:
    if s['rail']:
        linea(s['a'],s['b'],4,(70,64,58)); a,b=np.array(s['a']),np.array(s['b']); L=np.hypot(*(b-a)); v=(b-a)/max(L,1e-6)
        for o in np.arange(0,L,14): c0=a+v*o; linea(c0-np.array([-v[1],v[0]])*5,c0+np.array([-v[1],v[0]])*5,2.2,(70,64,58))
for p in W['pois']:
    if p['type']=='air': pass
n=0
for b in S['cajas'].values():
    for x0,x1,z0,z1,y1,y0 in b:
        if min(x1-x0,z1-z0)>3.4 and y1-y0>1.8 and max(x1-x0,z1-z0)<160 and max(abs(x0),abs(z0))>380: g.rectangle([q(x0,z0),q(x1,z1)],fill=(150,140,126),outline=(66,60,54)); n+=1
for c in S['cuartos']: g.rectangle([q(c['x0'],c['z0']),q(c['x1'],c['z1'])],fill=(206,190,166),outline=(66,58,50),width=2)
im=im.resize((N,N),Image.LANCZOS) if E2>1 else im
# la ciudad de siempre, más chica, en su lugar; y la parte que aún no se abre, apagada
c=Image.open(G+'ui/mapa_ciudad.png').convert('RGB'); s=c.size[0]/840; c=c.crop((int((420-374)*s),)*2+(int((420+374)*s),)*2).resize((374,374),Image.LANCZOS); im.paste(c,(1500-187,1500-187))
a=np.array(im).astype(np.float32); x0,z0,x1,z1=0,(625+3000)//2,(-1438+3000)//2,(3025+3000)//2; r=a[z0:z1,x0:x1]; y,x=np.mgrid[0:r.shape[0],0:r.shape[1]]; ra=((x+y)%24<3)[...,None]; gr=r.mean(-1,keepdims=True); a[z0:z1,x0:x1]=np.where(ra,92,(gr*.45+np.array([70,70,68])*.55)*.86)
Image.fromarray(a.clip(0,255).astype(np.uint8)).save(G+'ui/mapa_mundo.png',optimize=True); print('cajas',n)
Image.fromarray(a.clip(0,255).astype(np.uint8)).resize((1400,1400),Image.LANCZOS).save('/ruta/al/taller/nuevo/mm.jpg',quality=90)
