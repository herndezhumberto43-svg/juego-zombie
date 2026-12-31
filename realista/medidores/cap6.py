from PIL import Image,ImageDraw,ImageFont
import glob,os,json
from concurrent.futures import ProcessPoolExecutor
B=glob.glob('/usr/share/fonts/truetype/*/DejaVuSans-Bold.ttf')[0]
T=[('Dispara con el rifle','Un pie adelante, culata al hombro y mejilla pegada',5),('Camina sin dejar de apuntar','Las piernas avanzan y el arma sigue firme',4.25),('Pistola a dos manos','Rodillas flexionadas y retroceso en cada tiro',4),('Escopeta','Golpe fuerte, bombeo y cartucho que sale',4),('Recarga','Quita el cargador vacío, saca otro y lo mete',4),('Se agacha y avanza','Cadera baja, espalda inclinada y arma lista',5),('Una rodilla en el suelo','Apunta tras la barrera y recarga el cerrojo',5),('Se tira al suelo','Rodillas, mano de apoyo y pecho a tierra',3),('Se arrastra','Avanza con codos y rodillas',5),('Dispara acostado','Codos apoyados y piernas abiertas',3),('Recibe un golpe','Se dobla y se lleva la mano a la herida',3),('Sano, herido y grave','El grave va encorvado y un poco más lento',6),('Herida, pero sigue corriendo','Cojea, se aprieta la herida y no suelta el arma',3.5),('Golpe de machete','Gira la cadera y mete todo el peso',4),('Cae sin fuerzas','Primero las rodillas y luego el cuerpo',3.75)]
L=[]
for k,(a,b,d) in enumerate(T):
    n=round(d*24); L+=[(k,i,n,a,b) for i in range(n)]
f1=ImageFont.truetype(B,32); f2=ImageFont.truetype(B,20)
def go(j):
    k,i,n,a,b=L[j]; p=f'{k*1000+i:05d}.jpg'; m=Image.open('fr6/v/'+p).convert('RGB'); o=Image.new('RGBA',m.size,(0,0,0,0)); d=ImageDraw.Draw(o); q=min(1,(i+1)/5); q=1-(1-q)**3; w=max(d.textlength(a,font=f1),d.textlength(b,font=f2))+36; y=612+int((1-q)*10); d.rounded_rectangle((28,y,28+w,y+86),12,fill=(12,14,16,int(200*q))); d.text((46,y+9),a,font=f1,fill=(255,255,255,int(255*q))); d.text((46,y+53),b,font=f2,fill=(255,210,58,int(255*q))); m=Image.alpha_composite(m.convert('RGBA'),o).convert('RGB'); m.save(f'fr6/c/{j:05d}.jpg',quality=95,subsampling=0)
if __name__=='__main__':
    os.makedirs('fr6/c',exist_ok=True)
    with ProcessPoolExecutor(3) as e: list(e.map(go,range(len(L)),chunksize=25))
    print(len(L),'cuadros')
