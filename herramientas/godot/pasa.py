# pasa la copia de trabajo al repositorio: el proyecto a prueba-godot/ y los programas del taller a herramientas/godot/
import os,shutil,filecmp
G='/ruta/al/taller/'; A=G+'app11/'; R='/home/user/juego-zombie/prueba-godot/'; H='/home/user/juego-zombie/herramientas/godot/'
fuera={'.godot','taller'}; vivos=set(); n=c=0
for d,ds,fs in os.walk(A):
    if d==A: ds[:]=[x for x in ds if x not in fuera]
    for f in fs:
        o=os.path.join(d,f); r=os.path.relpath(o,A)
        if f.endswith('_mov.res') or f.endswith('.tmp'): continue
        vivos.add(r); q=R+r; os.makedirs(os.path.dirname(q),exist_ok=True)
        if not os.path.exists(q) or not filecmp.cmp(o,q,False): shutil.copyfile(o,q); c+=1
        n+=1
for d,ds,fs in os.walk(R):
    for f in fs:
        r=os.path.relpath(os.path.join(d,f),R)
        if r not in vivos and r not in ('LEEME.md','.gitignore'): print('sobra',r); os.remove(R+r)
os.makedirs(H+'falso',exist_ok=True)
def taller(o,q): t=open(o,encoding='utf8').read().replace(G.rstrip('/'),'/ruta/al/taller').replace('/ruta/al/taller','/ruta/al/taller'); open(q,'w',encoding='utf8').write(t)
for f in os.listdir(A+'taller'):
    if f.endswith(('.gd','.tscn','.txt')): taller(A+'taller/'+f,H+f)
for o,q in [('conv/simp.mjs','simp.mjs'),('taller/niveles.py','niveles.py'),('taller/preparar.py','preparar.py'),('pelea.sh','pelea.sh'),('barrio.sh','barrio.sh'),('fuera.sh','fuera.sh'),('ciu.sh','ciudad.sh'),('taller/creditos.py','creditos.py'),('hoja.py','hoja.py'),('taller48.sh','taller.sh'),('poses48.sh','poses.sh'),('revisa.sh','revisa.sh'),('limpio.sh','limpio.sh')]+[('taller/'+x+'.py',x+'.py') for x in ('pasos','armas','zombis','manchas','cosas','importa','pantalla','colgado','traga','aprieta','aprieta_zm','motor','ambiente','vecinos','modelos48','animales','movs_zm','sin_insignias')]+[('taller/repite.c','repite.c'),('compila.sh','compila.sh'),('esc.sh','escena.sh'),('va.sh','va.sh'),('conv/ico.mjs','ico.mjs'),('conv/plano.mjs','plano.mjs')]+[('corre48.sh','corre.sh'),('pasa.py','pasa.py'),('arregla_zm.py','arregla_zm.py'),('conv/plano_r1.mjs','plano_r1.mjs'),('regr.sh','todas.sh'),('nuevo/lista.txt','todas.txt'),('taller/idioma.mjs','idioma.mjs'),('idioma_mas.json','idioma_mas.json'),('nuevo/saca.py','textos.py'),('taller/lejanos_son.py','lejanos_son.py'),('falso/servidor.py','falso/servidor.py')]: taller(G+o,H+q)
M='/ruta/al/taller/mapa/'; os.makedirs(H+'ciudad',exist_ok=True)
for f in sorted(os.listdir(M)):
    if f.endswith(('.py','.js')) and not f.startswith('mira'): taller(M+f,H+'ciudad/'+f)
print('archivos',n,'cambiados',c)
