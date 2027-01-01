# letreros, empaques, cuadros y pintas de la ciudad: todo inventado, sin marcas reales
import numpy as np; from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter as gf
M='/ruta/al/taller/mapa/'; T='/ruta/al/taller/app48/tex/'; r=np.random.default_rng(5)
F=lambda n,t:ImageFont.truetype(M+'letras/'+{'anton':'anton-latin-400-normal','slab':'alfa-slab-one-latin-400-normal','osw':'oswald-latin-700-normal','osn':'oswald-latin-400-normal','pac':'pacifico-latin-400-normal','mar':'permanent-marker-latin-400-normal'}[n]+'.ttf',t)
def ruido(h,w,e,o=4):
    a=np.zeros((h,w)); k=1
    for i in range(o): a+=k*gf(r.standard_normal((h,w)),max(.5,e/2**i),mode='wrap')*max(.5,e/2**i); k*=.55
    return (a-a.min())/(a.max()-a.min())
def texto(d,xy,t,f,anc,fill): # ajusta el tamaño al ancho
    n,s=f
    while s>8 and d.textlength(t,font=F(n,s))>anc: s-=2
    d.text(xy,t,font=F(n,s),fill=fill,anchor='mm'); return s
def gasta(im,f=1.): # sol, polvo, óxido que escurre y pintura saltada
    a=np.asarray(im).astype(float)/255; h,w=a.shape[:2]; n=ruido(h,w,40); m=ruido(h,w,6); g=a.mean(2,keepdims=True); a=a*(1-.35*f)+g*.35*f; a*=(.72+.4*n)[...,None]; y=np.linspace(0,1,h)[:,None]
    salt=np.clip((m*.6+n*.55-.755)/.05,0,1)*f; a=a*(1-salt[...,None])+np.array([.34,.27,.22])*(.7+.5*m)[...,None]*salt[...,None]
    c=gf(r.standard_normal((h,w)),(h/5,1.6)); c=np.clip((c/c.std()-1.1)/1.6,0,1)*(.25+.75*y)*f; a=a*(1-.6*c[...,None])+np.array([.25,.13,.06])*.6*c[...,None]
    b=np.minimum(np.minimum(np.arange(w)[None],np.arange(w)[None,::-1]),np.minimum(np.arange(h)[:,None],np.arange(h)[::-1,None])); a*=(.55+.45*np.clip(b/7,0,1))[...,None]; return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
TXT=dict(es=(['FARMACIA','ABARROTES','LAVANDERÍA','PAPELERÍA','Café','FERRETERÍA','HOTEL','CLÍNICA','TORTILLERÍA','ÓPTICA','ZAPATERÍA','BANCO'],['ABARROTES','FARMACIA','TIENDA 24 H','FERRETERÍA','MINI SÚPER']),
 en=(['PHARMACY','GROCERY','LAUNDROMAT','STATIONERY','Café','HARDWARE','HOTEL','CLINIC','TORTILLA SHOP','OPTICIAN','SHOE STORE','BANK'],['GROCERY','PHARMACY','24 H STORE','HARDWARE','MINI MART']))
PIN=dict(es=[['NO','ENTRAR'],['INFECTADOS','ADENTRO'],['AYUDA'],None,['VIVOS','ADENTRO'],['ZONA','SEGURA'],['NO HAY','COMIDA'],['DIOS','NOS AYUDE']],en=[['KEEP','OUT'],['INFECTED','INSIDE'],['HELP'],None,['ALIVE','INSIDE'],['SAFE','ZONE'],['NO','FOOD'],['GOD','HELP US']])
EST=[('#8f1f1c','#f1e6cd','slab'),('#1f4470','#f3f0e4','anton'),('#e6dcc2','#2f4f73','osw'),('#2c5c38','#f2ead2','slab'),('#3a2317','#e9c98f','pac'),('#f0e9dc','#9c2a1c','anton'),('#6e1a1a','#f0d9a0','slab'),('#eef0ee','#1d6a8a','osw'),('#d9a62a','#4a1d12','slab'),('#20555c','#f3efe2','osw'),('#c9b48a','#3a2012','slab'),('#183a5c','#e8d08a','anton')]
ES2=[('#8c2b1b','#ffe3a8','slab'),('#1c6a3e','#ffffff','anton'),('#1e407c','#ffd64a','anton'),('#c27219','#20150b','slab'),('#5c1c52','#f6eef6','osw')]
def letreros(l):
    s=Image.new('RGB',(1024,1024)); A,B=TXT[l]
    for i,t in enumerate(A):
        b,f,n=EST[i]; c=Image.new('RGB',(512,128),b); d=ImageDraw.Draw(c); d.rectangle((9,9,502,118),outline=f,width=3); texto(d,(256,64 if n!='pac' else 58),t,(n,82),430,f)
        if i in(0,7): d.rectangle((26,52,62,76),fill=f); d.rectangle((38,40,50,88),fill=f); d.rectangle((450,52,486,76),fill=f); d.rectangle((462,40,474,88),fill=f)
        s.paste(gasta(c),((i%2)*512,(i//2)*128))
    for i,t in enumerate(B):
        b,f,n=ES2[i]; c=Image.new('RGB',(512,85),b); d=ImageDraw.Draw(c); d.rectangle((0,74,512,85),fill=f); texto(d,(256,38),t,(n,62),460,f); s.paste(gasta(c),((i%2)*512,768+(i//2)*85))
    s.save(f'{M}pinta_letreros_{l}.png')
def productos():
    N=['ARROZ','FRIJOL','SOPA','CAFÉ','LECHE','AVENA','GALLETAS','JABÓN','ATÚN','CHILES','HARINA','AZÚCAR','SAL','PASTA','MAÍZ','PURÉ','TÉ','CEREAL','LENTEJA','MIEL','ACEITE','CREMA','CALDO','PAPILLA']; col=['#b5281f','#1f56a8','#e2b428','#2f8040','#efe9dc','#7a2c78','#d9661f','#1f7f80','#7a4a22','#1b1e28','#c8d4dc','#e8c7a0']
    s=Image.new('RGB',(1024,1024))
    for i in range(64):
        k=256; a,b,c=[col[j] for j in r.choice(len(col),3,replace=False)]; im=Image.new('RGB',(k,k),a); d=ImageDraw.Draw(im); e=i%6
        if e==0: d.ellipse((38,70,218,210),fill=b)
        elif e==1: d.rectangle((0,86,k,178),fill=b); d.rectangle((0,78,k,84),fill=c)
        elif e==2: d.polygon([(0,k),(k,110),(k,k)],fill=b)
        elif e==3: d.rectangle((22,28,234,120),fill=b); d.ellipse((80,136,176,232),fill=c)
        elif e==4:
            for x in range(-256,256,44): d.polygon([(x,k),(x+22,k),(x+278,0),(x+256,0)],fill=b)
            d.rectangle((18,84,238,172),fill=c)
        else: d.rectangle((0,0,k,70),fill=b); d.ellipse((60,110,196,230),fill=c)
        cl=lambda h:sum(int(h[j:j+2],16) for j in(1,3,5))>400; f=b if e<2 else c if e==4 else b if e==3 else a; y={0:140,1:132,2:60,3:74,4:128,5:36}[e]; fo=b if e==5 else f if e!=2 else a
        texto(d,(128,y),N[i%24],(['anton','slab','osw'][i%3],64),196,'#1a1512' if cl(fo) else '#fbf6ea')
        for j in range(3): d.rectangle((70,y+46+j*9,186-j*22,y+49+j*9),fill='#2a2622' if cl(fo) else '#e8e2d4')
        a2=np.asarray(im.resize((128,128),Image.LANCZOS)).astype(float)/255; n=ruido(128,128,20); g=a2.mean(2,keepdims=True); a2=(a2*.72+g*.14+.05)*(.66+.42*n)[...,None]; a2=a2*.86+np.array([.33,.29,.23])*.14; s.paste(Image.fromarray((np.clip(a2,0,1)*255).astype(np.uint8)),((i%8)*128,(i//8)*128))
    s.save(M+'pinta_productos.png')
def cosas():
    s=Image.new('RGB',(1024,1024),(90,88,84)); 
    for i in range(4): # cuadros 256x192
        h,w=192,256; y=np.linspace(0,1,h)[:,None]; n=ruido(h,w,26); C=[((.62,.66,.68),(.80,.72,.58),(.16,.19,.15)),((.85,.55,.30),(.95,.80,.52),(.12,.10,.12)),((.45,.58,.70),(.85,.86,.82),(.22,.30,.18)),((.30,.33,.40),(.66,.60,.55),(.10,.12,.13))][i]
        a=np.array(C[0])*(1-y[...,None])+np.array(C[1])*y[...,None]; a=np.broadcast_to(a,(h,w,3)).copy()*(.85+.3*n)[...,None]
        for k in range(4): p=.42+.13*k+.16*(gf(r.standard_normal(w),22-4*k,mode='wrap')*(22-4*k)**.5*.9); m=(y>p[None])[...,None]; q=np.array(C[1])*(1-(k+1)/4.)+np.array(C[2])*((k+1)/4.); a=np.where(m,q*(.75+.5*n)[...,None],a)
        a=gf(a,(1.1,1.1,0)); im=Image.fromarray((np.clip(a*.85,0,1)*255).astype(np.uint8)); d=ImageDraw.Draw(im)
        for q,cc in ((0,'#2c1d12'),(3,'#4a3220'),(8,'#6a4c30'),(11,'#1b130d')): d.rectangle((q,q,w-1-q,h-1-q),outline=cc,width=4)
        s.paste(im,((i%2)*256,(i//2)*192))
    # puertas de alacena 512x128
    c=Image.new('RGB',(512,128),'#b9b2a4'); d=ImageDraw.Draw(c)
    for i in range(4): x=i*128; d.rectangle((x+3,3,x+124,124),fill='#c8c1b2',outline='#6d675d',width=2); d.rectangle((x+18,18,x+109,109),outline='#8d8679',width=3); d.rectangle((x+21,21,x+106,106),outline='#dcd6c8',width=2); d.rectangle((x+112,50,x+116,78),fill='#55524c')
    s.paste(gasta(c,.45),(512,0))
    # refrigerador de tienda con vidrio 256x512
    for v in (0,1):
        P=Image.open(M+'pinta_productos.png'); c=Image.new('RGB',(256,512),'#1a2022'); d=ImageDraw.Draw(c)
        for q in range(4):
            y0=22+q*120; d.rectangle((10,y0+104,246,y0+112),fill='#7d8688')
            for x in range(8):
                if r.random()<.35: continue
                k=int(r.integers(64)); w=25; h=int(r.integers(54,88)); b=P.crop(((k%8)*128+20,(k//8)*128+10,(k%8)*128+108,(k//8)*128+118)).resize((w,h)); c.paste(b,(14+x*29,y0+104-h)); d.rectangle((14+x*29+7,y0+104-h-10,14+x*29+17,y0+104-h),fill='#cfd4d2')
        a=np.asarray(c).astype(float)/255; n=ruido(512,256,50); yy,xx=np.mgrid[0:512,0:256]; br=np.clip(1-abs((xx+yy*.45)%300-90)/26,0,1)*.14; a=a*.62*(.7+.5*n)[...,None]+np.array([.11,.13,.13])*.5+br[...,None]*np.array([.8,.9,.95]); c=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)); d=ImageDraw.Draw(c); d.rectangle((0,0,255,511),outline='#3b4143',width=10); d.rectangle((232,210,240,300),fill='#9aa0a0'); s.paste(c,(512+v*256,128))
    # aire acondicionado 256x256
    c=Image.new('RGB',(256,256),'#b3ada0'); d=ImageDraw.Draw(c); d.rectangle((8,8,247,247),outline='#7e786c',width=3); d.ellipse((70,36,246,212),fill='#26282a'); 
    for q in range(6): a=q*np.pi/3; d.polygon([(158,124),(158+80*np.cos(a),124+80*np.sin(a)),(158+80*np.cos(a+.55),124+80*np.sin(a+.55))],fill='#3c4043')
    for q in range(8,90,9): d.ellipse((158-q,124-q,158+q,124+q),outline='#8d8a80',width=2)
    for q in range(0,180,45): a=np.radians(q); d.line((158-88*np.cos(a),124-88*np.sin(a),158+88*np.cos(a),124+88*np.sin(a)),fill='#8d8a80',width=3)
    for q in range(30,220,13): d.rectangle((20,q,58,q+5),fill='#56534c')
    s.paste(gasta(c,.8),(0,384))
    # franjas de retén 256x64 y cartón 256x256
    c=Image.new('RGB',(256,64),'#d8d2c4'); d=ImageDraw.Draw(c)
    for x in range(-64,256,64): d.polygon([(x,64),(x+32,64),(x+96,0),(x+64,0)],fill='#a3231b')
    s.paste(gasta(c,.9),(256,384))
    n=ruido(256,256,30); m=gf(r.standard_normal((256,256)),(.6,6)); a=np.array([.50,.36,.22])*(.78+.3*n+.05*m/m.std())[...,None]; c=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)); d=ImageDraw.Draw(c,'RGBA'); d.rectangle((0,108,256,148),fill=(176,140,92,120)); d.line((0,128,256,128),fill=(60,40,24,160),width=2); texto(d,(70,48),'FRÁGIL',('osw',34),110,(70,30,20,170)); s.paste(c,(256,448))
    s.save(M+'pinta_cosas.png')
def calcas(l):
    o=np.zeros((1024,1024,4),np.uint8); A=np.asarray(Image.open(T+'manchas.png').convert('RGBA')); cel=lambda a,i:a[(i//4)*256:(i//4)*256+256,(i%4)*256:(i%4)*256+256]
    def seca(c): c=c.copy(); m=c[...,:3].astype(float); g=ruido(256,256,18); c[...,:3]=np.clip(m*(.42+.35*g)[...,None]+np.array([10,5,3]),0,255); c[...,3]=(c[...,3]*(.72+.28*g)).astype(np.uint8); return c
    def hoyos(n,a=(22,40)):
        b=Image.new('RGBA',(256,256))
        for _ in range(n): t=int(r.integers(*a)); q=Image.fromarray(cel(A,int(r.integers(10,16)))).resize((t*2,t*2),Image.LANCZOS).rotate(float(r.uniform(0,360))); b.alpha_composite(q,(int(r.integers(4,252-2*t)),int(r.integers(4,252-2*t))))
        return np.asarray(b)
    def rocia(L,c,t=86):
        m=Image.new('L',(512,512)); d=ImageDraw.Draw(m)
        if L is None:
            for p in (((90,80),(420,430)),((425,90),(85,420))): d.line(p,fill=255,width=30)
            d.text((256,75),'2',font=F('mar',74),fill=255,anchor='mm'); d.text((256,440),'3',font=F('mar',74),fill=255,anchor='mm'); d.text((86,256),'12/4',font=F('mar',56),fill=255,anchor='mm')
        else:
            z=[]
            for q in L:
                s=150
                while d.textlength(q,font=F('mar',s))>440: s-=4
                z.append(s)
            y=256-(sum(z)*.95)/2
            for q,s in zip(L,z): d.text((256+float(r.uniform(-8,8)),y+s*.48),q,font=F('mar',s),fill=255,anchor='mm'); y+=s*.95
        a=np.asarray(m).astype(float)/255; h=gf(a,7)*.5; n=ruido(512,512,10); a=np.clip(gf(a,1.4)*(.72+.45*n),0,1)
        for _ in range(9): # escurridos
            x=int(r.integers(60,450)); ys=np.nonzero(a[:,x]>.6)[0]
            if len(ys): y0=ys[-1]; k=int(r.integers(30,110)); a[y0:y0+k,x-2:x+3]=np.maximum(a[y0:y0+k,x-2:x+3],np.linspace(.9,.35,len(a[y0:y0+k]))[:,None])
        a=np.maximum(a,h*(.4+.5*n)); q=np.zeros((512,512,4)); q[...,:3]=c; q[...,3]=np.clip(a,0,1)*235; return np.asarray(Image.fromarray(q.astype(np.uint8)).resize((256,256),Image.LANCZOS))
    R=(150,22,16); K=(20,19,18); W=(214,210,200); B=(36,74,150); V=(34,104,50); C=[R,K,W,R,B,V,K,R]
    def mancha(f): 
        y,x=np.mgrid[0:256,0:256]/128.-1; n=ruido(256,256,30); d=np.hypot(x,y)+(n-.5)*.7; q=np.zeros((256,256,4)); q[...,:3]=f; q[...,3]=np.clip((.82-d)/.5,0,1)*200; return q.astype(np.uint8)
    def arrastre():
        q=np.zeros((256,256,4)); n=ruido(256,256,9); st=gf(r.standard_normal((256,256)),(40,1.5)); st=st/st.std(); x=np.mgrid[0:256,0:256][1]/128.-1; e=np.clip((.42-abs(x+.06*np.sin(np.mgrid[0:256,0:256][0]/40)))/.16,0,1); q[...,:3]=np.array([62,12,9])*(.6+.6*n)[...,None]; q[...,3]=np.clip(e*(.55+.35*st)*(.6+.7*n),0,1)*210; return q.astype(np.uint8)
    L=[seca(cel(A,2)),seca(cel(A,6)),seca(cel(A,8)),hoyos(12)]+[rocia(PIN[l][i],C[i]) for i in range(8)]+[mancha((16,14,12)),arrastre(),seca(cel(A,4)),hoyos(1,(120,126))]
    for i,c in enumerate(L): cel(o,i)[...]=c
    Image.fromarray(o).save(f'{T}calcas_{l}.png')
if __name__=='__main__':
    for l in('es','en'): letreros(l); calcas(l)
    productos(); cosas(); s=Image.new('RGB',(2048,2048),(128,124,116))
    for i,f in enumerate(('pinta_letreros_es','pinta_productos','pinta_cosas')): s.paste(Image.open(f'{M}{f}.png'),((i%2)*1024,(i//2)*1024))
    q=Image.open(T+'calcas_es.png'); s.paste(q,(1024,1024),q); s.resize((1400,1400),Image.LANCZOS).save(M+'pinta.png')
