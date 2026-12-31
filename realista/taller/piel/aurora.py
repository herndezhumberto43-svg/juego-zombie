# python3 -I aurora.py fachadas cielo.jpg salida.jpg → 12 fachadas de Nueva Aurora (4 × 3 celdas de 512) hechas con fotos
import sys, numpy as np; from PIL import Image, ImageDraw, ImageFilter
F,C,O=sys.argv[1:4]; S=512; A=Image.new('RGB',(S*4,S*3)); R=np.random.default_rng(7)
op=lambda n:Image.open(f'{F}/{n}.png').convert('RGB'); cie=Image.open(C).convert('RGB')
def tono(i,k,sat=1,con=1):
    a=np.asarray(i,np.float32)/255; l=a@np.array([.3,.59,.11],np.float32); a=l[...,None]+(a-l[...,None])*sat; m=l.mean(); return Image.fromarray((np.clip((m+(a-m)*con)*np.array(k,np.float32),0,1)*255).astype('uint8'))
def pon(k,i): A.paste(i.resize((S,S),Image.LANCZOS),(k%4*S,k//4*S))
def corte(n,x0,y0,x1,y1): return op(n).crop((x0,y0,x1,y1))
def vidrio(k,tinte,marco,cols=6,fil=6):  # muro cortina: reflejo del cielo, vidrios de distinto tono, algunos rotos o tapados, y mugre
    ref=np.asarray(cie.crop((300+k*420,60,900+k*420,460)).resize((S,S),Image.LANCZOS),np.float32)/255; im=np.zeros((S,S,3),np.float32); cw,rh=S/cols,S/fil; L=np.asarray(corte('T1',30,20,1560,2300).convert('L').resize((S,S)).filter(ImageFilter.GaussianBlur(3)),np.float32)/255
    im[:]=np.array(marco)*(.7+.6*L[...,None])
    for f in range(fil):
        for c in range(cols):
            for q,(a,b) in enumerate([(.05,.30),(.33,.96)]):  # antepecho y ventana
                x0,x1,y0,y1=int(c*cw+3),int((c+1)*cw-2),int((f+a)*rh),int((f+b)*rh); v=R.uniform(.72,1.12)*(.55 if q==0 else 1); sh=(int(R.integers(-30,30)),int(R.integers(-30,30))); p=np.roll(ref,sh,(0,1))[y0:y1,x0:x1]; g=np.linspace(1.15,.62,y1-y0)[:,None,None]; w=R.random()
                if q and w<.09: im[y0:y1,x0:x1]=np.array([.035,.037,.04])*(1+.6*g)
                elif q and w<.13: im[y0:y1,x0:x1]=np.array([.36,.29,.20])*(.7+.5*L[y0:y1,x0:x1,None])
                else: im[y0:y1,x0:x1]=np.array(tinte)*p**1.5*v*g
                if q and .13<w<.18:
                    d=Image.new('L',(x1-x0,y1-y0)); dr=ImageDraw.Draw(d); W,H=d.size; n=11; dr.polygon([(W/2+np.cos(t)*W*.42*R.uniform(.45,1),H/2+np.sin(t)*H*.42*R.uniform(.45,1)) for t in np.linspace(0,6.28,n)],fill=255); m=np.asarray(d,np.float32)[...,None]/255; im[y0:y1,x0:x1]=im[y0:y1,x0:x1]*(1-m)+m*.03
    im*=(.80+.34*L[...,None]/L.mean()*.6); n=R.random((S//4,S//4)); n=np.asarray(Image.fromarray((n*255).astype('uint8')).resize((S,S),Image.BICUBIC),np.float32)/255; im*=.95+.1*n[...,None]; return Image.fromarray((np.clip(im,0,1)*255).astype('uint8'))
vidrio_=[vidrio(0,(.56,.63,.70),(.13,.15,.17)),vidrio(1,(.50,.61,.57),(.11,.15,.13)),vidrio(2,(.62,.55,.46),(.17,.13,.10))]
for k,i in enumerate(vidrio_): pon(k,i)
f1=lambda n:corte('T1',0,0,1600,389*n)
pon(3,tono(f1(5),(1.55,1.45,1.30),.7)); pon(4,tono(corte('T2',0,0,1600,1770),(1.12,1.12,1.10),.55)); pon(5,tono(corte('T6',0,0,1158,2281*6//9),(1.0,.98,.92),.55))
b=corte('T19',0,0,1160,1467); w=Image.new('RGB',(1160,2934)); w.paste(b,(0,0)); w.paste(b,(0,1467)); pon(6,tono(w,(.78,.80,.82),.8)); pon(7,tono(w,(.52,.52,.55),.6))
pon(8,tono(corte('T5',0,0,1674,int(2064*.4)),(.62,.60,.60),.7)); pon(9,tono(corte('T6',0,2281*4//9,1158,2281),(1.02,1.02,.98),.8)); pon(10,tono(f1(5).transpose(Image.FLIP_LEFT_RIGHT),(1.25,1.28,1.32),.6)); pon(11,tono(corte('T5',0,int(2064*.5),1674,2064),(.86,.86,.84),.45))
A.save(O,quality=84,optimize=True); print(A.size)
