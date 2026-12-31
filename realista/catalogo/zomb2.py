# piel muerta, ojeras, mugre y sangre sobre las texturas
import numpy as np
from PIL import Image,ImageFilter
from concurrent.futures import ProcessPoolExecutor
def noise(r,n,base,octv=5):
    a=np.zeros((n,n),np.float32); amp=1; tot=0
    for o in range(octv):
        k=base*2**o; g=r.random((k+1,k+1)).astype(np.float32); a+=amp*np.asarray(Image.fromarray(g).resize((n,n),Image.BICUBIC)); tot+=amp; amp*=.55
    a/=tot; return (a-a.min())/(a.max()-a.min())
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def go(j):
    a,t,seed=j; r=np.random.default_rng(seed); O='av/'
    for part in('body','head'):
        im=np.asarray(Image.open(f'{O}{a}__{t}_{part}_color.jpg').convert('RGB')).astype(np.float32)/255; n=im.shape[0]
        R,G,B=im[...,0],im[...,1],im[...,2]; l=(im@[.3,.59,.11])[...,None]
        skin=ss(.04,.14,R-G)*ss(.0,.08,G-B+.03)*ss(.12,.3,R)*(1-ss(.36,.5,R-G))
        if part=='head': skin=np.maximum(skin,.0)
        skin=np.asarray(Image.fromarray((skin*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)),np.float32)[...,None]/255
        if part=='body' and seed in(4,5): skin*=.9
        n1=noise(r,n,5)[...,None]; n2=noise(r,n,24)[...,None]; n3=noise(r,n,3)[...,None]; n4=noise(r,n,70,3)[...,None]
        dead=l*np.array([.93,.95,.82])*(.72+.3*n1); veins=1-ss(.0,.025,np.abs(n2-.5))
        dead=dead*(1-.28*veins*np.array([1,.9,.65])); dead=dead*(1-.5*ss(.58,.75,n1)*np.array([.75,1.,.85]))
        out=im*(1-skin*.88)+dead*skin*.88
        d=ss(.42,.7,n1*.6+n2*.4); out=out*(1-.55*d)+out*d*.55*np.array([.55,.45,.33])*1.6*.6+ .0
        out*= .86
        if part=='body': b=ss(.60,.66,n3*.62+n2*.38); 
        else: b=ss(.60,.68,n3*.55+n2*.45)*.9
        wet=b*(.75+.25*n4); blood=np.array([.20,.018,.012])*(.55+.8*n4)
        out=out*(1-wet*.92)+blood*wet*.92
        Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(f'{O}{a}Z__{t}_{part}_color.jpg',quality=92)
        rough=np.clip(.86-.42*b+.06*n4,0,1); Image.fromarray((rough[...,0]*255).astype(np.uint8)).resize((1024,1024)).save(f'{O}{a}Z__{t}_{part}_rough.jpg',quality=88)
    return a
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e: print(*e.map(go,[('Construction_Male_02','m101',11),('Fire_Male_01','m138',12),('Business_Male_02','m008',13),('Chef_Female_01','f110',14),('Military_Male_01','sm002',15)]))
