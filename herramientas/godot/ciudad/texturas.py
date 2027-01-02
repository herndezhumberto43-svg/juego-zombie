# arma los dos arreglos de texturas de la ciudad: color (24+ capas de 1024) y relieve+rugosidad (512)
import sys; sys.path.insert(0,'/ruta/al/taller/taller')
import json,numpy as np; from PIL import Image,ImageOps
from preparar import Glb
M='/ruta/al/taller/mapa/'; P='/ruta/al/taller/plano/'; import os; T=os.environ.get('SALE','/ruta/al/taller/app48/tex/')
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,None)**(1/2.4)-.055)
ph=lambda n,rot=0:('ph',n,rot); glb=lambda f,n:('glb',f,n)
CAPAS=[('pintura',ph('plastered_wall_04')),('concreto',glb('t_muros','concreto')),('yeso',glb('t_muros','yeso')),('yeso2',glb('t_muros','yeso2')),('techo',ph('grey_roof_01')),('tablones',ph('distressed_painted_planks',1)),('tabla',glb('t_muros','tabla')),('duela',ph('laminate_floor_02')),('loseta',ph('floor_tiles_06')),('azulejo',ph('long_white_tiles')),
 ('tapiz',ph('decrepit_wallpaper')),('cortina',ph('painted_metal_shutter')),('lamina',ph('corrugated_iron_02')),('oxido',ph('rusty_painted_metal')),('metal',ph('green_metal_rust')),('piel',ph('brown_leather')),('mueble',ph('wood_cabinet_worn_long')),('adoquin',ph('concrete_pavement_02')),('pasto',ph('leafy_grass')),('tierra',glb('t_suelo','tierra')),('hojas',glb('t_suelo','hojas')),('asfalto',glb('t_suelo','asfalto')),
 ('fa1',glb('t_fachadas','fa1')),('fa2',glb('t_fachadas','fa2')),('fa3',glb('t_fachadas','fa3')),('fa4',glb('t_fachadas','fa4')),('fa5',glb('t_fachadas','fa5')),('torre',('lienzo',4,5)),('letreros',('pinta','letreros_es')),('cosas',('pinta','cosas')),('productos',('pinta','productos')),('letreros_en',('pinta','letreros_en')),
 ('roca',ph('marble_cliff_03')),('arena',ph('dense_sand')),('grava',ph('forest_ground_04')),('prado',ph('forrest_ground_01')),('letras_c',('pinta','letras_c')),('letras_c_en',('pinta','letras_c_en')),('letras_na',('pinta','letras_na')),('letras_na_en',('pinta','letras_na_en')),('tienda',('pinta','tienda')),('ladrillo',ph('castle_brick_07'))]
GRIS={'pintura':1,'metal':.9,'oxido':.0,'piel':.9,'tablones':.55,'tapiz':.5,'mueble':.25,'techo':.3,'cortina':.8,'lamina':.6,'roca':.8,'arena':.6,'grava':.5,'prado':.25,'ladrillo':.4} # se tiñen con el color de cada pieza
SUAVE={'metal':.6,'pintura':1.6}
def une():
    G={}; C=[]; N=[]; inf={}
    for i,(n,f) in enumerate(CAPAS):
        if f[0]=='ph':
            c=Image.open(f'{M}ph/{f[1]}_d.jpg').convert('RGB'); m=Image.open(f'{M}ph/{f[1]}_n.jpg').convert('RGB'); r=Image.open(f'{M}ph/{f[1]}_r.jpg').convert('L')
            c=c.resize((1024,1024),Image.LANCZOS); m=np.asarray(m.resize((512,512),Image.LANCZOS)).astype(float); r=np.asarray(r.resize((512,512),Image.LANCZOS)).astype(float)
            if f[2]: c=c.rotate(90,expand=True); m=np.rot90(m).copy(); x,y=m[...,0].copy(),m[...,1].copy(); m[...,0]=255-y; m[...,1]=x; r=np.rot90(r) # giro de 90°: el relieve gira con la imagen
            m[...,2]=r; c=np.asarray(c).astype(float)/255
        elif f[0]=='glb':
            g=G.setdefault(f[1],Glb(P+f[1]+'.glb')); k=next(k for k in g.j['materials'] if k['name']==f[2]); c=np.asarray(g.img(k['pbrMetallicRoughness']['baseColorTexture']['index'])[1].convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(float)/255; m=g.img(k['normalTexture']['index'])[1]; m=np.asarray(m.resize((512,512),Image.LANCZOS)).astype(float)
            if m.shape[2]==4: c=c*(.3+.7*np.asarray(Image.fromarray(m[...,3].astype(np.uint8)).resize((1024,1024)))[...,None]/255) if n[:2]!='fa' else c
            m=m[...,:3]
        elif f[0]=='lienzo': c=np.asarray(Image.open(f'{M}datos/c_t4.png').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(float)/255; m=np.zeros((512,512,3)); m[:]=(128,128,40)
        else: c=np.asarray(Image.open(f'{M}pinta_{f[1]}.png').convert('RGB')).astype(float)/255; m=np.zeros((512,512,3)); m[:]=(128,128,150)
        if n=='tienda': m=np.asarray(Image.open(f'{M}pinta_tienda_n.png').convert('RGB')).astype(float)
        L=lin(c); med=L.reshape(-1,3).mean(0); g=GRIS.get(n,0)
        if f[0] in('ph','glb') and n[:2]!='fa':
            if g: l=(L*[.2126,.7152,.0722]).sum(2)[...,None]; L=L*(1-g)+l*g; med=L.reshape(-1,3).mean(0)
            e=SUAVE.get(n,1); q=(L/med); L=med*(q**e); med=L.reshape(-1,3).mean(0)
            k=.25/med.max(); L=L*k; med=med*k # mismo brillo para todas: la sombra usa textura/promedio
        if f[0] in('pinta','lienzo'): med=np.ones(3)
        C.append((np.clip(srgb(np.clip(L,0,1)),0,1)*255+.5).astype(np.uint8)); N.append(np.clip(m+.5,0,255).astype(np.uint8)); inf[n]=dict(i=i,med=[float(x) for x in med],rug=float(m[...,2].mean()/255)); print(i,n,np.round(med,3),round(inf[n]['rug'],2))
    W=6; H=-(-len(C)//W)
    for nom,L,t in (('ciudad_c',C,1024),('ciudad_n',N,512)):
        s=np.zeros((H*t,W*t,3),np.uint8)
        for i,a in enumerate(L): y,x=divmod(i,W); s[y*t:y*t+t,x*t:x*t+t]=a
        Image.fromarray(s).save(T+nom+('.webp' if nom[-1]=='c' else '.png'),**(dict(quality=90,method=4) if nom[-1]=='c' else {}))
    json.dump(dict(capas=inf,W=W,H=H),open(os.environ.get('SALE',M)+('/' if os.environ.get('SALE') else '')+'capas.json','w')); print(W,H)
if __name__=='__main__': une()
