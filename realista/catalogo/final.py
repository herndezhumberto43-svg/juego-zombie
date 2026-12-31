import json,math,os,glob
G='/tmp/claude-0/s/506338123662/scratchpad/gfx/ob/g/'; Z='/home/user/osrf/gazebo_models/'; PH='/tmp/claude-0/s/506338123662/scratchpad/gfx/ph/m/'
pi=math.pi; V=[[.78,.24,.84]]; B=[[.78,.2,1.02]]; T=[[.78,.16,1.24]]
o=lambda k,n,**a:dict(path=G+k+'.glb',n=n,k=k,**a)
z=lambda k,n,**a:dict(path=[f for e in('dae','obj') for f in glob.glob(f'{Z}{k}/meshes/*.{e}')][0],n=n,k='gz:'+k,**a)
C={'v':[o('892b2684','Sedán verde',len=5,dirt=.55),o('e2678da9','Sedán gris',len=4.9,dirt=.55,ry=pi),o('aa0becb6','Vagoneta familiar',len=5,dirt=.55,ry=pi),
 o('61766c1e','Patrulla de ciudad',len=5.05,dirt=.5,ry=pi),o('9eff77e9','Patrulla de caminos',len=4.7,dirt=.5,ry=pi),o('6c48c94b','Pickup todoterreno',len=4.9,dirt=.6,ry=pi),
 o('30700a84','Pickup compacta',len=4.5,dirt=.55,ry=pi),o('22015d18','Camioneta 4x4',len=4.6,dirt=.6,ry=pi),o('22732575','Jeep largo',len=4.4,dirt=.6,ry=pi),
 o('09d718c9','Van negra',len=5,dirt=.55,ry=pi),o('2856dd3c','Ambulancia',len=5.6,dirt=.55,ry=pi),o('26e809cc','Camión blindado',len=6.4,dirt=.55),
 o('30159432','Camión militar',len=7.4,dirt=.3,ry=pi),o('56f462ac','Camión de carga chico',len=4.8,dirt=.3),o('6hiH0iyD','Casa rodante',len=9.3,dirt=.5),
 o('a959ee8c','Autobús escolar',len=10,dirt=.6),o('c7cb694a','Autobús viejo',len=8.4),o('f623ab40','Motocicleta',len=2.4,dirt=.4),
 o('adfc0705','Camión SWAT',len=5.8,dirt=.4,hide='sombra'),o('3131460d','Helicóptero',len=15.8,dirt=.4),o('cd9a5677','Remolque de tráiler',len=13,dirt=.5)],
'c':[o('892b2684','Sedán chocado',len=5,dirt=.85,crash=dict(front=1,depth=.8,side=1)),o('61766c1e','Patrulla chocada',len=5.05,dirt=.8,ry=pi,crash=dict(front=1,depth=.85,side=-1)),o('6c48c94b','Pickup chocada y oxidada',len=4.9,dirt=.9,rust=.8,ry=pi,crash=dict(front=1,depth=.8,side=1)),
 o('2856dd3c','Ambulancia chocada',len=5.6,dirt=.85,ry=pi,crash=dict(front=1,depth=.7,side=1)),o('09d718c9','Van chocada',len=5,dirt=.8,rust=.55,ry=pi,crash=dict(front=1,depth=.7,side=-1)),o('a959ee8c','Autobús escolar chocado',len=10,dirt=.9,rust=.6,crash=dict(front=1,depth=1.0,side=1,zone=2.3)),
 o('ad16f708','Patrullas quemadas (una volcada)',len=6.9),o('2964ff64','Sedán desmantelado',len=4.7),o('6a7e1978','Tres deportivos oxidados',len=7),
 o('52888b17','Tres clásicos podridos',len=7.1),o('83bcb308','Clásico oxidado',len=4.4),o('341cafae','Furgoneta podrida',len=5.2),
 o('fa254cc7','Van con llantas ponchadas',len=4.9),o('3c5ee424','Carrocería quemada',len=4.6),o('5d3bf2cf','Restos de pickup',len=5),
 o('eb0941fd','Antiguo con vidrios rotos',len=4.4),o('30331d8e','Carro de demolición',len=4.5,dirt=.5),dict(path=PH+'covered_car/covered_car.gltf',n='Carro con lona',k='ph:covered_car')],
'e':[o('1aa48172','Edificio abandonado',vw=T),o('bd9ab148','Torre con plantas',vw=T),o('05ad0ac8','Edificio de Nueva York',vw=T),
 o('ccee0507','Edificio de esquina',vw=B),o('3bac3574','Multifamiliar',vw=B),z('collapsed_industrial','Oficinas derrumbadas',vw=T),
 z('collapsed_fire_station','Bomberos derrumbado',vw=B),z('collapsed_police_station','Comisaría derrumbada',vw=B),z('collapsed_house','Casa quemada',vw=B),
 o('8f6e41b3','Casa sin techo',vw=B),o('a4ba41df','Casa de lámina',vw=B),o('9b8e6ee9','Casa americana',vw=V),
 o('2563eced','Casa de madera',vw=B),o('ade10f5a','Casa de ladrillo dañada',vw=B),o('d665126c','Cochera vieja',vw=V),
 o('2542852d','Cochera con grafiti',vw=V),o('87edf04d','Estación de bomberos',vw=V),o('64f7d287','Hangar',vw=V),
 z('law_office','Local de tres pisos',vw=T),z('school','Escuela',vw=V),o('56fbfe44','Tanque de agua',vw=T),
 o('ecf559ba','Espectacular roto',vw=T),o('a704327e','Muros en ruinas',vw=B),o('a61ea99f','Montón de escombro',vw=V)]}
for s,L in C.items():
    for i,x in enumerate(L): x['id']=f'{s}{i+1:02d}'; x['views']=x.pop('vw',V)
if __name__=='__main__':
    A=[x for L in C.values() for x in L]; A.sort(key=lambda x:x['id']); n=4
    for k in range(n): json.dump(A[k::n],open(f'lf{k}.json','w'))
    D={x['u'][:8]:x for f in glob.glob('ob/ix*.json') for x in json.load(open(f))}
    for x in A:
        if x['k'] in D: d=D[x['k']]; print(x['id'],x['k'],d['l'],d['us'],'|',d['n'],'|',d['d'][:170].replace('\n',' '))
