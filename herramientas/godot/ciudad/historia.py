# de mapa/datos/misiones.json (sacado del juego original) a app09/historia.gd
import json,sys
d=json.load(open('/ruta/al/taller/mapa/datos/misiones.json'))
F={"c.stage >= 1":"etapa1","c.stage >= 2":"etapa2","c.stage >= 3":"etapa3","c.hour >= 19 || c.hour < 5":"hora 19 5","c.hour >= 20 || c.hour < 4":"hora 20 4","c.hour >= 21 || c.hour < 3":"hora 21 3","c.away > 0":"salio","c.driving":"maneja","c.water > 5":"agua5","c.radio >= 1":"radio","c.rescue !== 'off'":"cita","c.rescue === 'hold' || c.rescue === 'landed' || c.rescue === 'done'":"bengala","c.rescue === 'done'":"rescatado","c.hasDog":"perro","c.pos.y > 30":"alto","['tower', 'lights', 'tank', 'beds', 'armor'].every(c.built)":"todo","c.sideDone(['Cómics', 'Grabadora 1', 'Grabadora 2', 'Grabadora 3'])":"coleccion"}
for k in('tower','lights','tank','beds','armor'): F[f"c.built('{k}')"]='hecho '+k
def g(v):
    if isinstance(v,bool): return 'true' if v else 'false'
    if v is None: return 'null'
    if isinstance(v,(int,float)): return str(int(v)) if float(v).is_integer() else repr(round(v,3))
    if isinstance(v,str):
        if v.startswith('f:'): v=F[v[2:].replace('c => ','',1)]
        return '"'+v.replace('\\','\\\\').replace('"','\\"')+'"'
    if isinstance(v,list): return '['+', '.join(map(g,v))+']'
    return '{'+', '.join(f'"{a}": {g(b)}' for a,b in v.items())+'}'
L=['class_name Historia extends RefCounted','# Las 72 misiones de la historia y las 98 secundarias, tal como son en el juego original: textos, lugares, reglas y premios.','# Lo escribe herramientas/godot/historia.py; las reglas que usan estas palabras están en misiones.gd.']
L.append('const CAPITULOS := '+g(d['caps'])); L.append('const CLASES := '+g(d['cats']))
L.append('const LUGAR := {'+', '.join(f'"{k}": Vector2({g(x)}, {g(z)})' for k,(x,z) in d['P'].items())+'}')
L.append('const H := [')
for m in d['H']: L.append('\t'+g(m)+',')
L.append(']'); L.append('const D := [')
for m in d['D']: L.append('\t'+g(m)+',')
L.append(']')
open(sys.argv[1],'w').write('\n'.join(L)+'\n'); print(len('\n'.join(L)))
