import json,sys,os,urllib.request,concurrent.futures as cf
D='/ruta/al/taller/mapa/ph/'; U={'User-Agent':'taller/1.0'}
def baja(a):
    n,mapas,res=a; r=urllib.request.Request('https://api.polyhaven.com/files/'+n,headers=U); j=json.load(urllib.request.urlopen(r,timeout=30)); o=[]
    for m in mapas:
        k=next((x for x in ({'d':['Diffuse','diffuse','Color'],'n':['nor_gl'],'r':['Rough','rough'],'a':['AO','ao'],'arm':['arm']}[m]) if x in j),None)
        if not k: o.append(f'{n}: falta {m}'); continue
        f=D+f'{n}_{m}.jpg'
        if not os.path.exists(f): u=j[k][res]['jpg']['url']; assert u.startswith('https://dl.polyhaven.org/'); open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=U),timeout=60).read())
    return o
if __name__=='__main__':
    with cf.ThreadPoolExecutor(8) as e:
        for r in e.map(lambda n:baja((n,sys.argv[1].split(','),'1k')),sys.argv[2:]):
            if r: print(r)
