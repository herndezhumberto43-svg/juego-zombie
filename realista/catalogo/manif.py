# manifiesto maestro: id, nombre, archivo, medidas, autor, licencia y enlace exactos
import json,struct,sys,os
sys.path.insert(0,'/tmp/claude-0/s/506338123662/scratchpad/gfx')
from final import C as C1
from final2 import C as C2
OUT='/home/user/juego-zombie/realista/catalogo/'
M=[];bad=[]
for s,L in {**C1,**C2}.items():
    for x in L:
        r={'id':x['id'],'nombre':x['n'],'clave':x['k'],'archivo':x['path'],**{k:v for k,v in x.items() if k in('len','ry','dirt','rust','crash','hide','flat','mats')}}
        if x['k'].startswith('ph:'): n=x['k'][3:]; r.update(autor='Poly Haven',titulo=n,licencia='CC0 1.0',fuente='https://polyhaven.com/a/'+n)
        elif x['k'].startswith('gz:'): n=x['k'][3:]; r.update(autor='Open Robotics (gazebo_models)',titulo=n,licencia='CC-BY 3.0',fuente='https://github.com/osrf/gazebo_models/tree/master/'+n)
        else:
            b=open(x['path'],'rb').read(200000000); n=struct.unpack('<I',b[12:16])[0]; e=json.loads(b[20:20+n])['asset'].get('extras')
            if not e: bad.append((x['id'],x['k'])); continue
            r.update(autor=e['author'].split(' (')[0],autor_url=e['author'].split('(')[-1].rstrip(')'),titulo=e['title'],licencia=e['license'].split(' (')[0],fuente=e['source'])
        M.append(r)
print(len(M),'sin ficha',bad); from collections import Counter; print(Counter(r['licencia'] for r in M))
json.dump(M,open(OUT+'manifiesto.json','w'),ensure_ascii=False,indent=0)
EOFX=0
seen={}
for r in M: seen.setdefault(r['fuente'],r)
with open(OUT+'CREDITOS.md','w') as f:
    f.write('# Créditos de los modelos 3D de la versión realista\n\nTodos los modelos fueron modificados (tamaño, texturas, daño, partes quitadas).\n\n')
    f.write('- Personajes, zombis, gente, animales de granja y clips de caminata: Microsoft Rocketbox Avatar Library, © Microsoft Corporation, licencia MIT. https://github.com/microsoft/Microsoft-Rocketbox\n')
    for r in sorted(seen.values(),key=lambda r:(r['licencia'],r['autor'].lower())): f.write(f"- “{r['titulo']}” — {r['autor']} — {r['licencia']} — {r['fuente']}\n")
print(len(seen),'fuentes')
