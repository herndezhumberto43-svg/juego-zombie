import json,re,glob,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
keys=json.load(open('keys.json'))
out={}; bad=[]
def norm(k): return re.sub(r'\{[a-z]\w*\}','{}',k)
def put(k,v):
    k=norm(k)
    if re.search(r'[A-Za-záéíóúñ]\{\}',k): bad.append(('adj',k)); return
    if k.count('{}')!=len(re.findall(r'\{\d?\}',v)): bad.append(('cnt',k,v)); return
    out[k]=v
for f in sorted(glob.glob('traducciones/t*.txt')):
    for line in open(f):
        line=line.rstrip('\n')
        if not line.strip(): continue
        a,v=line.split('|',1) if not line.startswith('K:') else (None,None)
        if line.startswith('K:'):
            k,v=line[2:].split('|',1); put(k,v); continue
        k=keys[int(a)]
        if '|' in k and v.count('|')==k.count('|'):
            for ks,vs in zip(k.split('|'),v.split('|')): put(ks,vs)
        put(k,v)
for k,v in list(out.items()):
    if k.endswith(':') and v.endswith(':') and k[:-1] not in out: out[k[:-1]]=v[:-1]
for b in bad: print(b)
js='// Traducción al inglés. Clave: el texto en español tal como está en el juego; {} = parte que cambia.\n// La genera herramientas/i18n (no editar a mano las claves).\nexport const EN = '+json.dumps(out,ensure_ascii=False,indent=0)+';\n'
open('../../juego/js/en.js','w').write(js)
print(len(out))
