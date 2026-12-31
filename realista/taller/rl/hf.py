# hoja final: por modelo, cerca, atrás, media y lejana
import sys,glob,json
from PIL import Image,ImageDraw,ImageFont
out,w,per=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ids=sys.argv[4:]; h=int(w*.65); n=4; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',max(11,w//22))
N={r['id']:r['nombre'] for r in json.load(open('rl/lista.json'))}
R=(len(ids)+per-1)//per; S=Image.new('RGB',(w*n*per,h*R)); d=ImageDraw.Draw(S)
for i,k in enumerate(ids):
    x0=i%per*w*n; y=i//per*h
    for j in range(n):
        try: S.paste(Image.open(f'rl/fin/{k}_{j}.jpg').resize((w,h),Image.LANCZOS),(x0+j*w,y))
        except Exception as e: d.text((x0+j*w+9,y+40),'FALTA',fill='red',font=F)
    d.text((x0+6,y+4),k+' '+N.get(k,''),fill='#ff0',font=F)
S.save(out,quality=88); print(S.size)
