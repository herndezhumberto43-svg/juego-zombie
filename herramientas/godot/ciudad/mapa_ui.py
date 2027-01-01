# mapa de la ciudad para la pantalla (1 pixel = 0.5 m): calles, banquetas, pasto, casas, edificios, árboles y refugio
import numpy as np,json
from PIL import Image,ImageDraw,ImageFilter
D='/ruta/al/taller/mapa/datos/'; d=json.load(open(D+'c_datos.json')); E=2; M=840; S=M*E*2; im=Image.new('RGB',(S,S),(74,84,58)); g=ImageDraw.Draw(im); K=E*2
q=lambda x,z:((x+M/2)*K,(z+M/2)*K)
def caja(x0,z0,x1,z1,c,b=None): g.rectangle([q(min(x0,x1),min(z0,z1)),q(max(x0,x1),max(z0,z1))],fill=c,outline=b,width=2 if b else 0)
H=360; P=d['parque']; R=d['refugio']
for i in range(-H,H+1,120):
    for w,c in((13,(150,146,134)),):
        caja(-H-w,i-w,H+w,i+w,c); caja(i-w,-H-w,i+w,H+w,c)
for i in range(-H,H+1,120): caja(-H-9,i-9,H+9,i+9,(92,92,90)); caja(i-9,-H-9,i+9,H+9,(92,92,90))
com=[(e['x'],e['z']) for e in d['edificios']]
for a in range(-H,H,120):
    for b in range(-H,H,120):
        cx,cz=a+60,b+60; n=sum(abs(x-cx)<60 and abs(z-cz)<60 for x,z in com); caja(cx-47,cz-47,cx+47,cz+47,(126,122,110) if n else (88,98,66))
caja(P['x']-47,P['z']-47,P['x']+47,P['z']+47,(84,106,62)); caja(R['x']-R['r'],R['z']-R['r'],R['x']+R['r'],R['z']+R['r'],(134,138,104),(206,196,150))
for i in range(-H,H+1,120):
    for t in range(-H,H,14): caja(t,i-.3,t+6,i+.3,(178,158,92)); caja(i-.3,t,i+.3,t+6,(178,158,92))
for x,z,s in d['arboles']: a,b=q(x,z); r=2.6*s*K; g.ellipse([a-r,b-r,a+r,b+r],fill=(62,82,46))
for m in d['manzanas']:
    if m['t']=='h': caja(m['x']-m['w']/2,m['z']-m['d']/2,m['x']+m['w']/2,m['z']+m['d']/2,(176,140,112),(90,70,58))
for c in d['cuartos']:
    if c['tipo']=='shop': caja(c['x0'],c['z0'],c['x1'],c['z1'],(150,164,178),(70,82,94))
for e in d['edificios']: caja(e['x']-e['w']/2,e['z']-e['d']/2,e['x']+e['w']/2,e['z']+e['d']/2,(196,190,176),(84,80,72))
im=im.resize((M*E,M*E),Image.LANCZOS); im.save('/ruta/al/taller/app48/ui/mapa_ciudad.png',optimize=True); print(im.size)
