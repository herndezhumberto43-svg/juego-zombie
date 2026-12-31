# python3 -I alto.py carpeta salida.webp → pasto alto y seco (1.3 x 1 m) hecho con las matas largas
import sys, random; from PIL import Image, ImageFilter; import numpy as np
D,O=sys.argv[1:]; random.seed(11); W,H=768,590; K=[3,3,4,4,5,5,2,0]; T={k:Image.open(f'{D}/m{k}.png').convert('RGBA') for k in set(K)}; o=Image.new('RGBA',(W,H)); L=sorted((random.random(),random.choice(K),random.uniform(.12,.88),random.uniform(.55,1)) for _ in range(46))
for z,k,x,s in L:
    i=T[k]; h=H*(.97 if k in (3,4) else .8 if k==5 else .42)*s*(1-.5*abs(x-.5)); w=h*i.width/i.height; i=i.resize((max(6,int(w)),max(6,int(h))),Image.LANCZOS)
    if random.random()<.5: i=i.transpose(Image.FLIP_LEFT_RIGHT)
    r,g,b,a=i.split(); m=.6+.45*z; i=Image.merge('RGBA',[q.point(lambda v,m=m:int(min(255,v*m))) for q in (r,g,b)]+[a.point(lambda v:min(255,int(v*1.25)))]); X=int(x*W-i.width/2)
    if X<3 or X+i.width>W-3: continue
    o.alpha_composite(i,(X,H-i.height))
a=np.asarray(o,np.float32)/255; al=a[...,3:]; b=np.asarray(Image.fromarray((np.dstack([a[...,:3]*al,al])*255).astype('uint8'),'RGBA').filter(ImageFilter.GaussianBlur(14)),np.float32)/255; r=np.where(al>.35,a[...,:3],np.where(b[...,3:]>.02,b[...,:3]/np.maximum(b[...,3:],.02),[.45,.36,.2])); Image.fromarray((np.dstack([np.clip(r,0,1),al])*255).astype('uint8'),'RGBA').save(O,quality=86,exact=True,method=6)
