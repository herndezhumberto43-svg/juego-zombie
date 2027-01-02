# vecinos del refugio -> geometría, texturas y datos de hueso para Godot (uso: vecinos.py ids...)
import sys,json,os; sys.path.insert(0,'/ruta/al/taller/taller')
import preparar as pr
A='/ruta/al/taller/'+os.environ.get('APP','app08')+'/tex/'; pr.T=A
ALTO={'p_k1':1.28,'p_k2':1.40} # los niños: la malla viene a 1.78 m
def importa(b):
    n=b.endswith('_n.jpg'); hq=b.endswith('_c.webp') or b.endswith('_a.webp')
    open(A+b+'.import','w').write(f'[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[deps]\n\nsource_file="res://tex/{b}"\n\n[params]\n\ncompress/mode=2\ncompress/high_quality={str(hq).lower()}\ncompress/lossy_quality=0.8\ncompress/hdr_compression=1\ncompress/normal_map={1 if n else 2}\ncompress/channel_pack=0\nmipmaps/generate=true\nmipmaps/limit=-1\nroughness/mode=1\nprocess/fix_alpha_border=true\nprocess/premult_alpha=false\nprocess/normal_map_invert_y=false\nprocess/size_limit=0\ndetect_3d/compress_to=0\n')
for w in sys.argv[1:]:
    g=pr.saca(w,pref=('S0','C0'),lc=1024,ln=1024,lo=256); x=g.j['scenes'][0]['extras']; s=x['s']*ALTO.get(w,1.78)/1.78
    json.dump({'s':s,'lo':x['lo'],'bind':[round(float(v),7) for b in x['bind'][:52] for v in b[:7]]},open(pr.O+w+'.hueso.json','w')); print(w,'s',round(s,4),'lo',x['lo'],len(x['helpers']))
    for q in json.load(open(pr.O+w+'.json'))['sup']:
        for k in 'cno':
            f=q['mat'].get(k)
            if f: importa(f)
# lo que es igual a algo que ya está en la app no se repite (la misma tela o el mismo pelo de un infectado)
import hashlib,glob
H={}
for f in sorted(glob.glob(A+'p_[zmf]*')):
    if f.endswith('.import'): continue
    H.setdefault(hashlib.sha1(open(f,'rb').read()).hexdigest(),os.path.basename(f))
for w in sys.argv[1:]:
    j=json.load(open(pr.O+w+'.json')); n=0
    for q in j['sup']:
        for k in 'cno':
            f=q['mat'].get(k)
            if f and os.path.exists(A+f):
                o=H.get(hashlib.sha1(open(A+f,'rb').read()).hexdigest())
                if o and o!=f: q['mat'][k]=o; os.remove(A+f); os.remove(A+f+'.import'); n+=1; print(f,'=',o)
    json.dump(j,open(pr.O+w+'.json','w'))
