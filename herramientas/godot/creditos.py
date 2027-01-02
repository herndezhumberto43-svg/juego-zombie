# arma creditos.gd con el autor, el título exacto y la licencia de cada modelo que sale en el juego
import json,collections,re
L=json.load(open('/home/user/juego-zombie/realista/taller/rl/conf.json')); d=json.load(open('/ruta/al/taller/mapa/datos/c_datos.json'))
ids={m[0] for m in d['modelos']}|{m[0] for m in json.load(open('/ruta/al/taller/mapa/datos/k_sitios.json'))['modelos']}|{'n04','n05','n10','n11'}|{'e01','e02','e03','e04','e05','e06','e07','e08','e19','e22'} # las fachadas de la ciudad salen de estos
A=collections.OrderedDict()
for q in L:
    if q['id'] in ids and q['autor']!='Poly Haven':
        a=q['autor'].replace(' (gazebo_models)',''); l=q['licencia'].replace('CC-BY-','CC BY ').replace('CC-BY ','CC BY '); t=re.sub(r' - Low ?[Pp]oly( [Mm]odel)?$','',q['titulo'].strip()).strip(); A.setdefault((a,l),[]); t in A[(a,l)] or A[(a,l)].append(t)
T=['Personajes, zombies y movimientos: Microsoft Rocketbox, © Microsoft Corporation (MIT).']
for (a,l),t in sorted(A.items(),key=lambda x:(-len(x[1]),x[0][0].lower())): T.append(f"{a} ({l}): {', '.join(t)}.")
T+=['Armas (CC BY 4.0): lokeig, AK-47. Urpo, Remington 870 Shotgun. Artem Goyko, Revolver .357 Magnum. pashtetuser, Sniper rifle GameReady Free. wolkoed, Crossbow. ArnieRosemary, Basic Bow.']
T+=['Animales: venado, perro y animales de granja, Microsoft Rocketbox (MIT). Animales (CC BY 4.0): Alexei Ostapenko, Fox, Crow. Nyilonelycompany, Bear, Rat (Test) Free. manoeldarochadeoliveira, Low Poly wolf. FourthGreen, Rabbit Rigged.']
T+=['Poly Haven (CC0): árboles, bolsas de basura, muebles, armas de mano, comida, plantas, rocas, faroles, llantas, barriles, texturas de calles y muros, y cielo.','Todos los modelos fueron modificados para el juego (tamaño, texturas y detalle).','Letras: Barlow, Alfa Slab One, Anton, Oswald y Pacifico (OFL 1.1); Permanent Marker y Rock Salt (Apache 2.0).','Hecho con Godot Engine (MIT), godotengine.org/license.']
s='\\n'.join(x.replace('\\','\\\\').replace('"','\\"') for x in T); open('/ruta/al/taller/app48/creditos.gd','w').write('class_name Creditos\nconst T := "'+s+'"\n'); print('\n'.join(T)); print(len(s))
