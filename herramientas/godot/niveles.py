# versiones de media distancia (b) y de lejos (c) de objetos, plantas, edificios, vehículos y armas; reusa las texturas que ya existen
import sys,os; sys.path.insert(0,'/ruta/al/taller/taller')
import preparar as q
q.T='/ruta/al/taller/app48/tex/'; vieja=q.textura; nuevas=[]
def textura(nom,im,lado,norm=False):
    for f in (nom+'.webp',nom+'.jpg'):
        if os.path.exists(q.T+f): return f
    nuevas.append(nom); return vieja(nom,im,min(lado,512),norm)
q.textura=textura
for i in sys.argv[1:]:
    for n,s in (('1','b'),('2','c')):
        q.saca(i,pref=('S'+n,'C'+n),lc=512,ln=512,lo=256,sal=i+s)
print('NUEVAS',nuevas)
