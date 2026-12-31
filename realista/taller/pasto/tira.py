# python3 -I tira.py carpeta salida.webp → dos franjas de pasto seco (0.9 x 0.3 m cada una) hechas con matas sueltas
import sys, random; from PIL import Image, ImageEnhance
D,O=sys.argv[1:]; random.seed(5); A={1:(.29,.19),0:(.189,.157),2:(.205,.199),3:(.153,.32),4:(.164,.361),5:(.156,.265),6:(.194,.112),7:(.207,.162)}
T={k:Image.open(f'{D}/m{k}.png').convert('RGBA') for k in A}; W,H=1024,320; px=W/.9; o=Image.new('RGBA',(W,H*2))
for f in (0,1):
    c=Image.new('RGBA',(W,H)); L=[]
    for i in range(44): k=random.choice([0,1,1,2,2,7,6,3,5,4] if f else [0,1,1,2,7,6,6,2]); L.append((random.random(),k,random.uniform(.10,.90),random.uniform(.55,1)))
    for z,k,x,s in sorted(L):
        w,h=A[k]; s*=1-.55*abs(x-.5)*1.4; i=T[k].resize((max(8,int(w*px*s)),max(8,int(h*px*s*.86))),Image.LANCZOS)
        if random.random()<.5: i=i.transpose(Image.FLIP_LEFT_RIGHT)
        r,g,b,a=i.split(); m=.62+.42*z; i=Image.merge('RGBA',[q.point(lambda v,m=m:int(min(255,v*m))) for q in (r,g,b)]+[a]); X=int(x*W-i.width/2); Y=H-i.height+4
        if X<4 or X+i.width>W-4: continue
        c.alpha_composite(i,(X,max(0,Y)),(0,0 if Y>=0 else -Y))
    o.paste(c,(0,H*f))
# color de las hojas también bajo lo transparente, para que la orilla no se vea oscura
import numpy as np; from PIL import ImageFilter
a=np.asarray(o,np.float32)/255; al=a[...,3:]; b=np.asarray(Image.fromarray((np.dstack([a[...,:3]*al,al])*255).astype('uint8'),'RGBA').filter(ImageFilter.GaussianBlur(14)),np.float32)/255; col=b[...,:3]/np.maximum(b[...,3:],.02); r=np.where(al>.35,a[...,:3],np.where(b[...,3:]>.02,col,[.45,.36,.2])); r=np.dstack([np.clip(r,0,1),al]); Image.fromarray((r*255).astype('uint8'),'RGBA').save(O,quality=88,exact=True,method=6)
