# mapa chico de la calle y sangre de la pantalla
import re,random,math; from PIL import Image,ImageDraw,ImageFilter
A='/ruta/al/taller/app48/'
E=4; W=200; S=W*E*2  # 200 m, doble de fino y luego se reduce
im=Image.new('RGB',(S,S),'#2a2f2a'); d=ImageDraw.Draw(im); k=E*2; P=lambda x,z:((x+W/2)*k,(z+W/2)*k)
d.rectangle([*P(-8.05,-100),*P(8.05,100)],fill='#767670'); d.rectangle([*P(-5.1,-100),*P(5.1,100)],fill='#55575a')
for z in range(-98,98,7): d.rectangle([*P(-.12,z),*P(.12,z+3)],fill='#8a8c86')
for l in re.findall(r'\t\[(.+?)\]',open(A+'datos.gd').read()):
    x,z,a,b,g,h=map(float,l.split(',')); c=[(x+sx*a*math.cos(g)+sz*b*math.sin(g),z-sx*a*math.sin(g)+sz*b*math.cos(g)) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))]
    if a*b<.2 and h<3: continue
    d.polygon([P(*q) for q in c],fill='#8a8478' if abs(x)>8.5 else '#3b3d40',outline='#a39c8e' if abs(x)>8.5 else None)
im.resize((W*E,W*E),Image.LANCZOS).save(A+'ui/mapa.png',optimize=True)
random.seed(5); R=random.uniform; im=Image.new('RGBA',(1024,640),(90,4,2,0)); m=Image.new('L',(1024,640),0); col=Image.new('RGB',(1024,640),(96,5,3))
for i in range(90):
    lado=random.random()<.5; x=(R(0,90) if random.random()<.5 else R(422,512)) if lado else R(0,512); y=R(0,320) if lado else (R(0,60) if random.random()<.5 else R(260,320)); t=Image.new('L',(160,160),0); q=ImageDraw.Draw(t); a,b=R(4,34)*2,R(3,22)*2; al=int(255*R(.35,.8)); q.ellipse([80-a,80-b,80+a,80+b],fill=al); t=t.rotate(R(0,180),resample=Image.BICUBIC); m.paste(Image.composite(t,m.crop((int(x*2)-80,int(y*2)-80,int(x*2)+80,int(y*2)+80)),t.point(lambda v:255 if v else 0)),(int(x*2)-80,int(y*2)-80))
    for s in range(random.randint(0,5)): aa=R(0,6.3); r=R(30,80); c=R(1.5,6); ImageDraw.Draw(m).ellipse([x*2+math.cos(aa)*r-c,y*2+math.sin(aa)*r-c,x*2+math.cos(aa)*r+c,y*2+math.sin(aa)*r+c],fill=al)
    if random.random()<.3: ImageDraw.Draw(m).rounded_rectangle([x*2-3,y*2,x*2+3,y*2+R(20,120)],3,fill=al)
m=m.filter(ImageFilter.GaussianBlur(1.6)); col.putalpha(m); col.save(A+'tex/sangre_pantalla.png',optimize=True)
