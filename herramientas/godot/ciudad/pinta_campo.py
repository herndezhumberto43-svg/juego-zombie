# letreros del campo (carreteras, pueblo, plaza, motel…) en español e inglés, en una sola hoja de 1024. Todo inventado
import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
from pinta import *; import json
ES,EN=0,1; V='#0f5a33'; B='#f4f4ee'
ANU={5:(('BURBUJA','el refresco de la ciudad'),('BURBUJA',"the city's soda"),'#c01f22','#fff4e6','pac'),8:(('CANAL 9 NOTICIAS','la verdad a tiempo'),('CHANNEL 9 NEWS','the truth on time'),'#a81616','#ffffff','anton'),35:(('AEROLÍNEAS CÓNDOR','vuela más lejos'),('CONDOR AIRLINES','fly farther'),'#1d4a8a','#ffd040','osw'),73:(('LLANTAS EL CAMINO','aguantan todo'),('EL CAMINO TIRES','they take it all'),'#1c1c1c','#f0c020','slab'),
 81:(('NUEVA AURORA','te espera'),('NUEVA AURORA','awaits you'),'#2a1830','#f0d0ff','pac'),129:(('PIZZA DON CHUY','llega caliente'),('PIZZA DON CHUY','arrives hot'),'#e0b01c','#8a1a10','slab'),134:(('SEGUROS LA ROCA','siempre contigo'),('LA ROCA INSURANCE','always with you'),'#0e4a6a','#ffffff','anton')}
VER={6:('NUEVA AURORA|SALIDA 1 →','NUEVA AURORA|EXIT 1 →'),7:('NUEVA AURORA|CENTRO →','NUEVA AURORA|DOWNTOWN →'),9:('COLONIA|LOS ÁLAMOS →',)*2,28:('NUEVA AURORA ↑',)*2,29:('PLAZA DE|LA AURORA ↑',)*2,53:('LAGO AZUL ↓',)*2,72:('GRANJAS|CIUDAD ↑','FARMS|CITY ↑'),98:('← MOTEL|EL DESCANSO',)*2,126:('SAN ISIDRO|BAHÍA SERENA ↑',)*2,128:('← BASE MILITAR','← MILITARY BASE')}
OTR={59:('CINE','CINEMA','#141414','#ffd040','anton'),63:('PLAZA LAS FUENTES','LAS FUENTES MALL','#1f3f78','#f4f2e6','slab'),65:('SÚPER','SUPERMARKET','#a81d1a','#fff4e0','anton'),66:('MODA','FASHION','#6c2460','#f6e6f4','pac'),67:('ELECTRÓNICA','ELECTRONICS','#1c3c84','#e8f0ff','osw'),68:('FARMACIA','PHARMACY','#1c6a3e','#ffffff','anton'),85:('CHISPA VERDE','CHISPA VERDE','#e8ece0','#1c7a34','slab'),89:('ALTO · RETÉN MILITAR','STOP · CHECKPOINT','#a81d1a','#ffffff','osw'),95:('OFICINA','OFFICE','#26365c','#f4f2e6','osw'),96:('EL DESCANSO','EL DESCANSO','#8f1f1c','#ffe9b0','pac'),97:('HAY CUARTOS','VACANCY','#15181a','#54c8e8','osw'),
 100:('CASETA DE COBRO','TOLL BOOTH','#1f3f78','#ffffff','osw'),104:('HOSPITAL GENERAL','GENERAL HOSPITAL','#e8ecec','#1d4a8a','osw'),106:('URGENCIAS','EMERGENCY','#b01c18','#ffffff','anton'),114:('BIENVENIDOS A SAN ISIDRO','WELCOME TO SAN ISIDRO','#2c5c38','#f2ead2','slab'),118:('ABARROTES','GROCERY','#a8261c','#ffe3a8','slab'),119:('POLICÍA','POLICE','#1c3468','#ffffff','anton'),125:('FERRETERÍA','HARDWARE','#26365c','#f0c020','slab'),136:('ESTACIÓN SAN ISIDRO','SAN ISIDRO STATION','#33230f','#ecd8a4','slab'),42:('ABARROTES · BEBIDAS','GROCERIES · DRINKS','#1d5c8a','#ffffff','osw'),47:('GASOLINERA · 24 HORAS','GAS STATION · 24 HOURS','#b01c18','#ffffff','osw')}
def flecha(d,x,y,t,q,c):
    a={'→':(1,0),'←':(-1,0),'↑':(0,-1),'↓':(0,1)}[q]; n=(-a[1],a[0]); P=lambda u,v:(x+a[0]*u*t+n[0]*v*t,y+a[1]*u*t+n[1]*v*t); d.polygon([P(.5,0),P(.02,.42),P(.02,.15),P(-.5,.15),P(-.5,-.15),P(.02,-.15),P(.02,-.42)],fill=c)
def hoja(l):
    k='es en'.split().index(l); s=Image.new('RGB',(1024,1024),(96,94,90)); R={}
    def pon(m,im,x,y,f=.7): im=gasta(im,f) if f else im; s.paste(im,(x,y)); R[m]=(x,y,*im.size)
    for i,(m,a) in enumerate(ANU.items()):
        c=Image.new('RGB',(682,256),a[2]); d=ImageDraw.Draw(c); d.rectangle((0,206,682,256),fill=a[3]); texto(d,(341,104 if a[4]!='pac' else 92),a[k][0],(a[4],118),600,a[3]); texto(d,(341,230),a[k][1],('osw',34),600,a[2]); c=gasta(c,.8).resize((341,128),Image.LANCZOS); pon(m,c,i%3*341,i//3*128,0)
    for i,(m,a) in enumerate(VER.items()):
        c=Image.new('RGB',(512,136),V); d=ImageDraw.Draw(c); d.rounded_rectangle((7,7,504,128),14,outline=B,width=5); t=a[k]; q=next((z for z in '→←↑↓' if z in t),None); L=[z.replace(q,'').strip() for z in t.split('|')]; izq=t.startswith(q); cx=300 if izq else 212; n=58 if len(L)==1 else 46
        for j,z in enumerate(L): texto(d,(cx,68 if len(L)==1 else 41+j*53),z,('osw',n),370,B)
        flecha(d,60 if izq else 450,68,74,q,B); c=gasta(c,.55).resize((256,68),Image.LANCZOS); pon(m,c,i%4*256,384+i//4*68,0)
    for i,(m,a) in enumerate(OTR.items()):
        c=Image.new('RGB',(512,128),a[2]); d=ImageDraw.Draw(c); d.rectangle((8,8,503,119),outline=a[3],width=3); texto(d,(256,64 if a[4]!='pac' else 54),a[k],(a[4],82),460,a[3]); c=gasta(c,.75).resize((256,64),Image.LANCZOS); pon(m,c,i%4*256,588+i//4*64,0)
    for i in range(5): c=Image.new('RGB',(64,44),'#d8cfb4'); d=ImageDraw.Draw(c); texto(d,(32,21),str(i+1),('anton',40),60,'#2a2018'); pon(90+i,c,i*64,976,.4)
    c=Image.new('RGB',(96,44),'#e6eef2'); d=ImageDraw.Draw(c); texto(d,(48,21),('HIELO','ICE')[k],('anton',36),80,'#1f6ea8'); pon(52,c,320,976,.4)
    c=Image.new('RGB',(128,24),'#e8e4da'); d=ImageDraw.Draw(c); [d.polygon([(x,24),(x+16,24),(x+28,0),(x+12,0)],fill='#a82018') for x in range(-32,128,32)]; pon(99,c,416,976,.3)
    c=Image.new('RGB',(40,128),'#e6e0d2'); d=ImageDraw.Draw(c); [d.rectangle((0,y,40,y+15),fill='#a8281e') for y in range(0,128,32)]; pon(137,c,341,256,.4) # faro
    c=Image.new('RGB',(80,128),'#a81d1a'); d=ImageDraw.Draw(c); d.rectangle((4,4,75,34),fill='#f4f0e4'); texto(d,(40,18),('GAS','GAS')[k],('anton',26),66,'#a81d1a')
    for j,(a,p) in enumerate(((('MAGNA','REGULAR'),'23.49'),(('PREMIUM','PREMIUM'),'25.89'),(('DIÉSEL','DIESEL'),'24.99'))): d.rectangle((4,38+j*30,75,65+j*30),fill='#16120f'); texto(d,(40,44+j*30),a[k],('osw',10),60,'#f4f0e4'); texto(d,(40,57+j*30),p,('osw',17),60,'#ff9a2c')
    pon(50,c,390,256,.4)
    c=Image.new('RGB',(204,76),'#101418'); d=ImageDraw.Draw(c); d.text((8,3),('SALIDAS','DEPARTURES')[k],font=F('osw',13),fill='#ffd040')
    for j,(a,p) in enumerate((('MÉXICO',0),('BOGOTÁ',0),('MADRID',0),('LIMA',1))): d.text((8,19+j*13),a,font=F('osn',11),fill='#ffd040'); d.text((112,19+j*13),(('CANCELADO','CERRADO'),('CANCELED','CLOSED'))[k][p],font=F('osn',11),fill='#ff5a3a')
    pon(77,c,478,256,.15)
    a=np.ones((52,200,3))*np.array([.72,.70,.63]); a[:5]=a[-5:]=[.18,.18,.18]; a[11:13]=[.16,.30,.45]; a[40:42]=[.16,.30,.45]; 
    for x in range(14,190,30): a[17:34,x:x+22]=[.05,.06,.07]
    pon(61,Image.fromarray((a*255).astype(np.uint8)),478,332,.7) # costado de vagón
    a=np.zeros((128,128,3)); a[:]=[.36,.07,.05]; y,x=np.mgrid[:128,:128]; e=np.maximum(abs(x-63.5),abs(y-63.5)); a[(e>50)&(e<56)|(e>26)&(e<31)]=[.66,.50,.24]; a[(abs(x-63.5)+abs(y-63.5))<18]=[.66,.50,.24]; a[(e>58)]=[.20,.05,.04]; pon(23,Image.fromarray((a*255).astype(np.uint8)),690,256,.35) # tapete
    s.save(f'{M}pinta_letras_c{"" if l=="es" else "_en"}.png'); return R
if __name__=='__main__':
    R=hoja('es'); assert hoja('en')==R; json.dump(R,open(M+'letras_campo.json','w')); print(len(R),max(a[0]+a[2] for a in R.values()),max(a[1]+a[3] for a in R.values()))
