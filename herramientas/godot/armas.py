# armas del juego y los dos protagonistas -> geometría y texturas para Godot
import sys,json,os,re; sys.path.insert(0,'/ruta/al/taller/taller')
import numpy as np, preparar as pr
A48='/ruta/al/taller/app48/tex/'; pr.T=A48
def importa(b):
    n=b.endswith('_n.jpg'); hq=not n
    open(A48+b+'.import','w').write(f'[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[deps]\n\nsource_file="res://tex/{b}"\n\n[params]\n\ncompress/mode=2\ncompress/high_quality={str(hq).lower()}\ncompress/lossy_quality=0.8\ncompress/hdr_compression=1\ncompress/normal_map={1 if n else 2}\ncompress/channel_pack=0\nmipmaps/generate=true\nmipmaps/limit=-1\nroughness/mode=1\nprocess/fix_alpha_border=true\nprocess/premult_alpha=false\nprocess/normal_map_invert_y=false\nprocess/size_limit=0\ndetect_3d/compress_to=0\n')
def texs(mid):
    for s in json.load(open(pr.O+mid+'.json'))['sup']:
        for k in 'cno':
            f=s['mat'].get(k)
            if f and not os.path.exists(A48+f+'.import'): importa(f)
q=sys.argv[1:]
for w in q:
    if w=='p_f': g=pr.saca('p_f',pref=('S0','C0'),lc=3072,ln=2048,lo=512); texs(w); continue
    g=pr.saca(w,pref=('S0','C0'),lc=1024,ln=1024 if w=='w_ak' else 512,lo=512); ex=g.j['scenes'][0].get('extras') or {}; cen=np.array(ex.get('cen',[0,0,0]),float); off=ex.get('off') or [[0,0,0]]
    # medidas del arma completa y la boca del cañón (promedio de los puntos más adelantados), igual que armas.js
    j=json.load(open(pr.O+w+'.json')); B=open(pr.O+w+'.bin','rb').read(); ps=[]
    for s in j['sup']: k=int(re.match(r'[SC]\d_(\d+)',s['nodo']).group(1)); s['pieza']=k; p0=cen+np.array(off[k] if k<len(off) else [0,0,0]); ps.append(np.frombuffer(B,np.float32,s['datos']['p'][1]//4,s['datos']['p'][0]).reshape(-1,3)+p0)
    al=np.concatenate(ps); mn,mx=al.min(0),al.max(0); pt=al[al[:,2]>mx[2]-.025].mean(0); pt[2]=mx[2]
    j['arma']={'cen':((mn+mx)/2).round(5).tolist(),'tam':(mx-mn).round(5).tolist(),'punta':pt.round(5).tolist(),'p0':[(cen+np.array(off[k] if k<len(off) else [0,0,0])).round(5).tolist() for k in range(1+max(s['pieza'] for s in j['sup']))]}
    json.dump(j,open(pr.O+w+'.json','w')); texs(w); print(w,j['arma'],flush=True)
