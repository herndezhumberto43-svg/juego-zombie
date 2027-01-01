# hoja.py salida ancho_columnas foto...: junta fotos en una hoja
import sys; from PIL import Image,ImageDraw
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
h=[int(i.height*w/i.width) for i in L]; H=max(h); s=Image.new('RGB',(c*w,((len(L)+c-1)//c)*H))
for i,a in enumerate(L): s.paste(a.resize((w,h[i]),Image.LANCZOS),((i%c)*w,(i//c)*H)); ImageDraw.Draw(s).text(((i%c)*w+8,(i//c)*H+6),sys.argv[4+i].split('/')[-1][4:-4],fill='white')
s.save(o)
