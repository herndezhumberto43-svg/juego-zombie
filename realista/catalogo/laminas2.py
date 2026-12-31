import sys; sys.path.insert(0,'/tmp/claude-0/s/506338123662/scratchpad/gfx')
from final2 import C
from PIL import Image,ImageDraw,ImageFont
import glob
B=glob.glob('/usr/share/fonts/truetype/*/DejaVuSans-Bold.ttf')[0]; F=lambda s:ImageFont.truetype(B,s); RED=(196,40,30,235)
def tag(d,x,y,t,s=30,bg=(0,0,0,180)): w=d.textlength(t,font=F(s)); d.rounded_rectangle((x,y,x+w+s*.9,y+s*1.6),9,fill=bg); d.text((x+s*.45,y+s*.2),t,font=F(s),fill='white')
def sheet(blocks,out):
    W0=1932; H=0
    for t,L,n,w,h in blocks: H+=90+-(-len(L)//n)*(h+6)
    m=Image.new('RGB',(W0,H),'#15171a'); d=ImageDraw.Draw(m,'RGBA'); y=0
    for t,L,n,w,h in blocks:
        d.text((24,y+20),t,font=F(44),fill='white'); y+=90
        for i,(k,name,f) in enumerate(L):
            im=Image.open(f).convert('RGB'); r=w/h; a,b=im.size
            if a/b>r: q=int(b*r); im=im.crop(((a-q)//2,0,(a-q)//2+q,b))
            else: q=int(a/r); im=im.crop((0,(b-q)//2,a,(b-q)//2+q))
            X,Y=i%n*(w+6),y+i//n*(h+6); m.paste(im.resize((w,h),Image.LANCZOS),(X,Y)); tag(d,X+10,Y+10,k,27,RED); tag(d,X+10,Y+h-46,name,20)
        y+=-(-len(L)//n)*(h+6)
    m.save(out,quality=88); print(out,m.size)
G=lambda s:[(f'{s.upper()}{i+1}',x['n'],f"cat/g/{x['id']}.jpg") for i,x in enumerate(C[s])]
Z=['Policía','Médico','Civil mujer','Civil hombre','Obrero','Bombero','Oficinista','Soldado']; P=['Soldado','Soldado 2','Enfermera','Guardia','Piloto','Mecánico','Bombero','Civil']
sheet([('ZOMBIES',[(f'Z{i+1}',n,f'ld_z{i+1}.jpg') for i,n in enumerate(Z)],4,478,600),('OTRA GENTE',[(f'G{i+1}',n,f'ld_g{i+1}.jpg') for i,n in enumerate(P)],4,478,600)],'lam-6-zombies-gente.jpg')
sheet([('ARMAS',G('a'),3,640,400)],'lam-7-armas.jpg')
sheet([('OBJETOS',G('o'),4,478,330)],'lam-8-objetos.jpg')
A=[('Pastor alemán','Dog_GermanShepard_01'),('Venado','Deer_Roe_Tabby_01'),('Vaca','Cow_Brown_01'),('Toro','Bull_Brown_01'),('Cerdo','Pig_Pink_01'),('Caballo','Horse_Brown_01'),('Cabra','Goat_Brown_01'),('Gallo','Bird_Rooster_Brown_01'),('Gallina','Bird_Chicken_Brown_01')]
fa=[(n,f'cat/an/{k}.jpg') for n,k in A]+[(x['n'],f"cat/g/{x['id']}.jpg") for x in C['f']]
na=[(x['n'],f"cat/g/{x['id']}.jpg") for x in C['n'] if x['n'] not in('Árbol chico','Muro vial','Matas')]
sheet([('ANIMALES',[(f'F{i+1}',n,f) for i,(n,f) in enumerate(fa)],3,640,400),('NATURALEZA',[(f'N{i+1}',n,f) for i,(n,f) in enumerate(na)],3,640,400)],'lam-9-animales-naturaleza.jpg')
