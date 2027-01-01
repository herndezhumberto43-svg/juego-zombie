# ajustes de importación de las texturas nuevas (mismo formato que las demás)
import os
T='/ruta/al/taller/app48/tex/'
for f in sorted(os.listdir(T)):
    if f.endswith('.import') or os.path.exists(T+f+'.import'): continue
    n=f.rsplit('.',1)[0].endswith('_n'); hq=f.rsplit('.',1)[0].endswith('_c') or '_' not in f
    open(T+f+'.import','w').write(f'[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[deps]\n\nsource_file="res://tex/{f}"\n\n[params]\n\ncompress/mode=2\ncompress/high_quality={str(hq).lower()}\ncompress/lossy_quality=0.8\ncompress/hdr_compression=1\ncompress/normal_map={1 if n else 2}\ncompress/channel_pack=0\nmipmaps/generate=true\nmipmaps/limit=-1\nroughness/mode=1\nprocess/fix_alpha_border=true\nprocess/premult_alpha=false\nprocess/normal_map_invert_y=false\nprocess/size_limit=0\ndetect_3d/compress_to=0\n'); print('ajuste',f)
