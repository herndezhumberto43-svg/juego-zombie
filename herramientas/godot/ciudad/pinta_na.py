# letreros de Nueva Aurora (es/en) y frentes de tienda, todo inventado. Hoja de 1024
import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
from pinta import *; import json
ES=['FARMACIA','DELI 24 H','LAVANDERÍA','PIZZERÍA','CAFÉ','FERRETERÍA','BANCO DEL VALLE','HOTEL CENTRAL','BAR LA ESQUINA','TINTORERÍA','ÓPTICA','LIBRERÍA','PANADERÍA','ABARROTES','ELECTRÓNICA','ROPA','ZAPATERÍA','ARMERÍA','JOYERÍA','TACOS','SUSHI','GIMNASIO','FLORERÍA','PAPELERÍA','METRO','ALTO','Av. 1','Av. 2','Av. 3','Av. 4','Av. 5','Av. 6','Av. 7','Av. 8','Av. 9','Av. 10','GRAN VÍA','HOSPITAL METROPOLITANO','COMISARÍA','BOMBEROS 12','ESCUELA PRIMARIA AURORA','MUSEO DE LA CIUDAD','SUPERMERCADO LA CANASTA','ESTACIÓN CENTRAL','TORRE AURORA','EL BASTIÓN','MOTEL EL DESCANSO','NUEVA AURORA']
EN=['PHARMACY','DELI 24 H','LAUNDROMAT','PIZZERIA','CAFÉ','HARDWARE','VALLEY BANK','HOTEL CENTRAL','CORNER BAR','DRY CLEANER','OPTICIAN','BOOKSTORE','BAKERY','GROCERY','ELECTRONICS','CLOTHING','SHOE STORE','GUN STORE','JEWELRY','TACOS','SUSHI','GYM','FLORIST','STATIONERY','METRO','STOP','Av. 1','Av. 2','Av. 3','Av. 4','Av. 5','Av. 6','Av. 7','Av. 8','Av. 9','Av. 10','GRAN VÍA','METROPOLITAN HOSPITAL','POLICE STATION','FIRE STATION 12','AURORA ELEMENTARY','CITY MUSEUM','LA CANASTA MARKET','CENTRAL STATION','AURORA TOWER','THE BASTION','EL DESCANSO MOTEL','NUEVA AURORA']
CO=[('#1c6a3e','#ffffff','anton'),('#a81d1a','#fff4e0','slab'),('#1f4470','#f3f0e4','osw'),('#8f1f1c','#f0d9a0','pac'),('#3a2317','#e9c98f','pac'),('#26365c','#f0c020','slab'),('#183a5c','#e8d08a','anton'),('#5c1c2a','#f4e6c8','slab'),('#16120f','#ffb040','pac'),('#e6dcc2','#2f4f73','osw'),('#eef0ee','#1d6a8a','osw'),('#2c5c38','#f2ead2','slab'),('#c27219','#20150b','pac'),('#a8261c','#ffe3a8','slab'),('#1c3c84','#e8f0ff','osw'),('#6c2460','#f6e6f4','osw'),('#c9b48a','#3a2012','slab'),('#2a2c24','#d8c890','anton'),('#101418','#e0c890','slab'),('#d9a62a','#4a1d12','slab'),('#141414','#e84030','anton'),('#1e407c','#ffd64a','anton'),('#f0e9dc','#7a2c58','pac'),('#20555c','#f3efe2','osw')]
ESP={24:('#1e3a7a','#ffffff','anton'),25:('#b01c18','#ffffff','anton'),36:('#0f5a33','#f4f4ee','osw'),37:('#e8ecec','#1d4a8a','osw'),38:('#1c3468','#ffffff','anton'),39:('#9c1a16','#ffe9c0','anton'),40:('#2c5c38','#f2ead2','osw'),41:('#3a3026','#e8d8b0','osw'),42:('#a81d1a','#fff4e0','osw'),43:('#22262a','#f0e6c8','osw'),44:('#14120e','#e0c070','osw'),45:('#4a5a34','#f0ecd8','anton'),46:('#6e1a1a','#f0d9a0','slab'),47:('#2a1830','#f0d0ff','osw')}
AD=[(('BURBUJA','el refresco de la ciudad'),('BURBUJA',"the city's soda"),'#c01f22','#fff4e6','pac'),(('NOVA X','el teléfono que lo hace todo'),('NOVA X','the phone that does it all'),'#121a2a','#7fd8ff','anton'),(('AEROLÍNEAS CÓNDOR','vuela más lejos'),('CONDOR AIRLINES','fly farther'),'#1d4a8a','#ffd040','osw'),(('PIZZA DON CHUY','llega caliente o es gratis'),('PIZZA DON CHUY',"hot or it's free"),'#e0b01c','#8a1a10','slab'),(('LUNA','perfume'),('LUNA','perfume'),'#2a1830','#f0d0ff','pac'),(('CANAL 9 NOTICIAS','la verdad a tiempo'),('CHANNEL 9 NEWS','the truth on time'),'#a81616','#ffffff','anton'),(('BANCO DEL VALLE','tu futuro seguro'),('VALLEY BANK','your secure future'),'#0e5a3a','#e8f0e0','slab'),(('CINE ESTRELLA','estreno este viernes'),('STAR CINEMA','opens this Friday'),'#101010','#ffcc33','anton')]
def deg(w,h,c): # fondo con luz y dibujo simple
    a=np.ones((h,w,3))*np.array([int(c[i:i+2],16) for i in (1,3,5)]); y,x=np.mgrid[0:h,0:w]; q=np.hypot((x-w*.3)/w,(y-h*.25)/h); return Image.fromarray((a*(1.35-.85*np.clip(q,0,1))[...,None]).clip(0,255).astype(np.uint8))
def hoja(l):
    k='es en'.split().index(l); s=Image.new('RGB',(1024,1024),(70,68,64)); R={}
    for i,t in enumerate((ES,EN)[k]):
        b,f,n=ESP.get(i) or (CO[i%24] if i<24 else ('#0f5a33','#f4f4ee','osw')); c=Image.new('RGB',(512,128),b); d=ImageDraw.Draw(c); d.rectangle((8,8,503,119),outline=f,width=4); texto(d,(256,64 if n!='pac' else 54),t,(n,88),462,f); x,y=i%5*204,i//5*51; c=gasta(c,.7).resize((204,51),Image.LANCZOS); s.paste(c,(x,y)); R[str(i)]=[x,y,204,51]
    for i,a in enumerate(AD):
        c=deg(682,340,a[2]); d=ImageDraw.Draw(c); d.rectangle((0,268,682,340),fill=a[3]); texto(d,(341,138 if a[4]!='pac' else 124),a[k][0],(a[4],150),610,a[3]); texto(d,(341,303),a[k][1],('osw',46),610,a[2]); c=gasta(c,.75).resize((341,170),Image.LANCZOS); x,y=i%3*341,512+i//3*170; s.paste(c,(x,y)); R['a%d'%i]=[x,y,341,170]
    s.save(f'{M}pinta_letras_na{"" if l=="es" else "_en"}.png'); return R
def tienda(): # tres frentes de 1024 x 341 (9 x 4.95 m): dos de tienda y uno de vestíbulo. Con relieve y brillo aparte
    s=np.zeros((1024,1024,3)); H=np.zeros((1024,1024)); G=np.full((1024,1024),.75); rr=np.random.default_rng(11); hx=lambda c:np.array([int(c[i:i+2],16) for i in (1,3,5)])/255
    def rec(y0,y1,x0,x1,c,h,g=None): y0,y1,x0,x1=[int(round(v)) for v in (y0,y1,x0,x1)]; s[y0:y1,x0:x1]=c; H[y0:y1,x0:x1]=h; G[y0:y1,x0:x1]=G[y0:y1,x0:x1] if g is None else g
    for f,(muro,lad,mar,zoc) in enumerate(((hx('#57534c'),0,hx('#22262a'),hx('#3a3733')),(hx('#7a4434'),1,hx('#3a2a1e'),hx('#4a423a')),(hx('#8d887c'),0,hx('#4a4234'),hx('#5c574e')))):
        y=f*341; A=341 if f<2 else 342; rec(y,y+A,0,1024,muro,.8); n=ruido(A,1024,30); s[y:y+A]*=(.8+.4*n)[...,None]
        if lad: # tabique
            yy,xx=np.mgrid[0:A,0:1024]; fi=yy//9; j=(yy%9<1)|((xx+(fi%2)*13)%26<1); t=rr.random((60,60)); s[y:y+A]*=(.82+.36*t[fi%60,((xx+(fi%2)*13)//26)%60])[...,None]; s[y:y+A][j]*=.62; H[y:y+A][j]=.66
        loc=2 if f<2 else 1; cw=1024/loc
        for q in range(loc):
            x=q*cw; rec(y+26,y+84,x+14,x+cw-14,hx(['#2a2f35','#3a2420','#2c2a26'][f])*(.8+.4*q),.95) # franja del letrero
            x0,x1=x+18,x+cw-18; y0,y1=y+98,y+318; rec(y0-5,y1,x0-5,x1+5,mar,.9,.4); px=x+cw*.60; pw=cw*.22 if f<2 else cw*.16 # marco y puerta
            vid=lambda h,w,o:(np.linspace(.20,.05,h)[:,None]*np.ones((1,w))*(.7+.6*ruido(h,w,40)))[...,None]*np.array([.85,1.,1.05])*o
            cols=3 if f<2 else 6; z0=x0; zs=[(z0,px-6)]+[(px+pw+6,x1)]
            for a,b in zs:
                m=max(1,int(round((b-a)/(95 if f<2 else 130))))
                for w_ in range(m):
                    a1,b1=[int(v) for v in (a+(b-a)*w_/m+2,a+(b-a)*(w_+1)/m-2)]; t0=int(y0+(0 if f==2 else 0)); rec(t0,y1-22,a1,b1,0,.5,.12); s[t0:y1-22,a1:b1]=vid(y1-22-t0,b1-a1,1.9); k=rr.random()
                    if k<.22: # tapiado con tablas
                        for v in range(6): yy=t0+8+v*(y1-38-t0)/6; c=hx('#7a6246')*(.6+.5*rr.random()); rec(yy,yy+26,a1-3,b1+3,c,1.,.8)
                    elif k<.42: # vidrio roto: hueco oscuro con picos
                        cx,cy=(a1+b1)/2,(t0+y1)/2; an=np.sort(rr.random(13)*6.28); im=Image.new('L',(1024,1024)); ImageDraw.Draw(im).polygon([(cx+np.cos(w)*(b1-a1)*.42*rr.uniform(.45,1),cy+np.sin(w)*70*rr.uniform(.4,1)) for w in an],fill=255); mk=np.asarray(im)>0; s[mk]=[.008,.008,.01]; H[mk]=.2; G[mk]=.9
                    elif k<.6: # cartel pegado
                        c=hx(['#c8b48a','#b8c0c0','#a84030','#d8d0b8'][int(rr.integers(4))])*.8; rec(y0+60,y0+118,a1+12,a1+12+min(46,b1-a1-20),c,.55,.8); [rec(y0+68+v*12,y0+72+v*12,a1+18,a1+6+min(46,b1-a1-20),c*.45,.55,.8) for v in range(4)]
            # puerta
            rec(y0,y+336,px-5,px+pw+5,mar*.8,.9,.4); d0,d1=int(px+3),int(px+pw-3)
            if rr.random()<.45: # cortina metálica bajada
                for v in range(int(y0+6),int(y+334)): u=(v%9)/9; s[v,d0:d1]=hx('#6a6c6a')*(.55+.5*abs(u-.5)*2)*.8; H[v,d0:d1]=.6+.15*abs(u-.5)
                G[int(y0+6):int(y+334),d0:d1]=.5
            else: rec(y0+5,y+334,d0,d1,hx('#2e2a24'),.55,.5); rec(y0+18,y+250,d0+9,d1-9,0,.45,.12); s[int(y0+18):int(y+250),d0+9:d1-9]=vid(int(y+250)-int(y0+18),d1-d0-18,1.3)
            rec(y1-20,y+338,x0-5,px-8,zoc,.85); rec(y1-20,y+338,px+pw+8,x1+5,zoc,.85)
        rec(y+A-4,y+A,0,1024,zoc*.6,.8); rec(y,y+12,0,1024,muro*.7,.95)
    m=ruido(1024,1024,26); e=gf(rr.standard_normal((1024,1024)),(40,1.4)); e=np.clip((e/e.std()-1)/1.5,0,1); s*=(.72+.5*m)[...,None]; s*=(1-.45*e)[...,None]; yy=np.arange(1024)%341; s*=(1-.35*np.clip((yy-270)/70,0,1)*ruido(1024,1024,12))[:,:] [...,None] if False else (1-.35*np.clip((yy-270)/70,0,1)[:,None]*ruido(1024,1024,12))[...,None]
    Image.fromarray((np.clip(s,0,1)**(1/1.0)*255).astype(np.uint8)).save(f'{M}pinta_tienda.png'); h=gf(H,.8); gy,gx=np.gradient(h*9); n=np.dstack([-gx,gy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2)[...,None]; o=np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(G,0,1)]); Image.fromarray((o*255).astype(np.uint8)).resize((512,512),Image.LANCZOS).save(f'{M}pinta_tienda_n.png')
if __name__=='__main__':
    R=hoja('es'); assert hoja('en')==R; json.dump(R,open(M+'letras_na.json','w')); tienda()
    o=Image.new('RGB',(2048,1024)); o.paste(Image.open(M+'pinta_letras_na.png'),(0,0)); o.paste(Image.open(M+'pinta_tienda.png'),(1024,0)); o.save(M+'mira_pna.jpg',quality=88)
