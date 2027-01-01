# ruido repetible, mancha de sombra y ajustes de importación
import numpy as np,os,glob
from PIL import Image
A='/ruta/al/taller/app/'; T=A+'tex/'; R=np.random.default_rng(7)
def fbm(N,f0,oc,per=.55):
    o=np.zeros((N,N)); a=1; y,x=np.mgrid[0:N,0:N]/N
    for k in range(oc):
        f=f0*2**k; g=R.random((f,f))*2*np.pi; X,Y=x*f,y*f; x0,y0=X.astype(int),Y.astype(int); fx,fy=X-x0,Y-y0; s=lambda t:t*t*t*(t*(t*6-15)+10)
        d=lambda i,j:np.cos(g[(y0+j)%f,(x0+i)%f])*(fx-i)+np.sin(g[(y0+j)%f,(x0+i)%f])*(fy-j)
        o+=a*((d(0,0)*(1-s(fx))+d(1,0)*s(fx))*(1-s(fy))+(d(0,1)*(1-s(fx))+d(1,1)*s(fx))*s(fy)); a*=per
    r=np.argsort(np.argsort(o.ravel())).reshape(N,N)/(N*N-1); return r
if __name__=='__main__':
    Image.fromarray((np.stack([fbm(512,4,6),fbm(512,8,5),fbm(512,24,4)],-1)*255).astype(np.uint8)).save(T+'ruido.png')
    y,x=np.mgrid[0:64,0:64]/63*2-1; r=np.hypot(x,y); a=np.clip(1-r,0,1)**1.4*.72; Image.fromarray(np.dstack([np.zeros((64,64,3)),a*255]).astype(np.uint8)).save(T+'mancha.png')
    ALTA=('p_','w_','s_asfalto','s_concreto')
    for f in glob.glob(T+'*.*'):
        b=os.path.basename(f)
        if b.endswith('.import'): continue
        if os.path.exists(f+'.import'): continue
        n=b.endswith('.jpg'); hq=b.startswith(ALTA) and not n; modo=0 if b=='mancha.png' else 2
        open(f+'.import','w').write(f'[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[deps]\n\nsource_file="res://tex/{b}"\n\n[params]\n\ncompress/mode={modo}\ncompress/high_quality={str(hq).lower()}\ncompress/lossy_quality=0.8\ncompress/hdr_compression=1\ncompress/normal_map={1 if n else 2}\ncompress/channel_pack=0\nmipmaps/generate=true\nmipmaps/limit=-1\nroughness/mode=1\nprocess/fix_alpha_border=true\nprocess/premult_alpha=false\nprocess/normal_map_invert_y=false\nprocess/size_limit=0\ndetect_3d/compress_to=0\n')
