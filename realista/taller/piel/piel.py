# python3 -I piel.py fotos fachadas cielos salida → texturas crudas (RGBA) listas para comprimir, y el cielo en .jpg
# color: la foto. relieve: R,G = inclinación, B = aspereza, A = sombra de contacto.
import sys, json, numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as G, sobel
T,F,C,O=sys.argv[1:5]; J={}
def img(f,S=None,m='RGB'):
    i=Image.open(f).convert(m); return np.asarray(i.resize(S,Image.LANCZOS) if S else i,np.float32)/255
def sale(n,k,a): h,w=a.shape[:2]; x=np.ones((h,w,4),np.float32); x[...,:a.shape[2]]=a; (np.clip(x,0,1)*255+.5).astype(np.uint8).tofile(f'{O}/{n}.{k}.{w}x{h}')
lin=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
# ---------- superficies
for n,f,sc,sn in [('asfalto','asphalt_02',1024,1024),('tierra','grass_path_2',1024,1024),('hojas','brown_mud_leaves_01',1024,512),('yeso','painted_plaster_wall',1024,512),('yeso2','white_plaster_02',1024,512),('concreto','concrete_floor_worn_001',1024,512),('teja','grey_roof_01',1024,512),('tabla','weathered_planks',1024,512)]:
    c=img(f'{T}/{f}_color.jpg',(sc,sc)); nm=img(f'{T}/{f}_normal.jpg',(sn,sn)); a=img(f'{T}/{f}_arm.jpg',(sn,sn)); sale(n,'c',c); sale(n,'n',np.dstack([nm[...,:2],a[...,1],a[...,0]])); J[n]=[float(x) for x in lin(c).mean((0,1))]
# ---------- fachadas: recorte repetible, ventanas hundidas y con brillo de vidrio
def une(a,k=26):  # borra la costura de arriba con abajo
    r=np.linspace(0,1,k)[:,None,None]; b=a.copy(); return b
def fachada(n,c,W,H,vent,Hn=None):
    h0,w0=c.shape[:2]; im=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)); c=np.asarray(im.resize((W,H),Image.LANCZOS),np.float32)/255; l=c@np.array([.3,.59,.11],np.float32); m=np.zeros((H,W),np.float32)
    for x0,x1,y0,y1 in vent: m[int(y0*H):int(y1*H),int(x0*W):int(x1*W)]=1
    ms=G(m,(1.2,1.2),mode='wrap'); hue=c.max(2)-c.min(2); alto=(1-ms)*7+(l-G(l,6,mode='wrap'))*5*(1-ms*.6); gx=sobel(alto,1,mode='wrap')/8; gy=sobel(alto,0,mode='wrap')/8; q=np.sqrt(gx*gx+gy*gy+1); nx=-gx/q; ny=gy/q
    vid=np.clip(ms*(1-np.clip((l-.42)/.25,0,1)),0,1); ro=.93-.72*vid; oc=np.clip(1-(G(1-ms,9,mode='wrap')-(1-ms)).clip(0)*.55,.35,1); sale(n,'c',c); s=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((W//2,H//2),Image.BOX)); sale(n,'n',np.dstack([s(nx)*.5+.5,s(ny)*.5+.5,s(ro),s(oc)])); J[n]=[float(x) for x in lin(c).mean((0,1))]
rej=lambda xs,ys:[(a,b,c,d) for a,b in xs for c,d in ys]
def igual(a,ref): return a*(ref/np.maximum(a.mean((0,1)),1e-3))
def corta(f,x0,y0,x1,y1): return img(f'{F}/{f}')[y0:y1,x0:x1]
a=corta('A1.png',0,48,1600,48+389*6); fachada('fa1',a,1024,1472,rej([(.036,.312),(.345,.655),(.689,.964)],[((i+.525)/6,(i+.985)/6) for i in range(6)]))
b=img(f'{F}/B5.png'); p=1032; b=np.concatenate([b[96:96+p,450:2124],b[96:96+p,890:2564]]); fachada('fa2',b,1024,1264,rej([(.0215,.2425),(.283,.606),(.651,.983)],[((i+.02)/10,(i+.49)/10) for i in range(5)])+rej([(.02,.343),(.388,.72),(.756,.976)],[((i+.02)/10,(i+.49)/10) for i in range(5,10)]))
c=corta('A5.png',22,60,1180,60+2281); fachada('fa3',c,768,1512,rej([(.089,.205),(.30,.416),(.577,.695),(.791,.909)],[((i+.29)/9,(i+.775)/9) for i in range(9)]))
v=[(.138,.271),(.431,.566),(.724,.862)]; w=rej(v,[(.087,.417),(.548,.931)]); d=corta('A19.png',20,92,1180,1543).copy(); h0,w0=d.shape[:2]
for x0,x1,y0,y1 in w: d[int(y0*h0):int(y1*h0),int(x0*w0):int(x1*w0)]*=np.array([.42,.44,.46],np.float32)
fachada('fa4',d,768,960,w)
e=corta('A2.png',390,1075,1990,1075+2124); fachada('fa5',e,1024,1360,[])
# ---------- cielo nublado (mitad de arriba) y luz de ambiente
def lee(f):
    b=open(f,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); s=b[i:j].split(); H,W=int(s[1]),int(s[3]); p=j+1; o=np.zeros((H,W,4),np.uint8); d=np.frombuffer(b,np.uint8)
    for y in range(H):
        p+=4
        for c in range(4):
            x=0
            while x<W:
                n=int(d[p]); p+=1
                if n>128: n-=128; o[y,x:x+n,c]=d[p]; p+=1
                else: o[y,x:x+n,c]=d[p:p+n]; p+=n
                x+=n
    e=o[...,3].astype(np.float32); return o[...,:3].astype(np.float32)*np.where(e>0,np.exp2(e-136),0)[...,None]
k=lee(f'{C}/mud_road_puresky.hdr'); s=np.where(k<.0031308,k*12.92,1.055*np.maximum(k,1e-6)**(1/2.4)-.055); s=Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8))
s.crop((0,0,2048,512)).save(f'{O}/cielo.jpg',quality=93); s.resize((512,256),Image.LANCZOS).save(f'{O}/ambiente.jpg',quality=93)
json.dump(J,open(f'{O}/medias.json','w')); print({k:[round(x,3) for x in v] for k,v in J.items()})
