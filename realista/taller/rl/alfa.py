# Une la foto de color y la de transparencia de las plantas de Poly Haven (vienen aparte) en un PNG con recorte,
# rellena el fondo con el color de la hoja más cercana (sin orillas negras) y deja un glTF nuevo que las usa.
# uso: python3 -I alfa.py carpeta_ph conf.json salida.json
import json, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt
R, C, S = sys.argv[1:4]; conf = {r['id']: r for r in json.load(open(C))}; L = []
for i, p, gordo in [('n06', 'shrub_04', 1), ('n07', 'wild_rooibos_bush', 3), ('n08', 'fern_02', 1)]:
    D = f'{R}/{p}'; c = np.asarray(Image.open(f'{D}/textures/{p}_diff_1k.jpg').convert('RGB')); a = np.asarray(Image.open(f'{D}/alfa_1k.png')); a = a[..., 0] if a.ndim == 3 else a
    a = (a / 257 if a.max() > 255 else a).astype(np.uint8); _, (y, x) = distance_transform_edt(a < 200, return_indices=True); c = c[y, x]  # color de la hoja más cercana
    if gordo > 1: a = np.asarray(Image.fromarray(a).filter(ImageFilter.MaxFilter(gordo)))  # las agujas finas no deben desaparecer de lejos
    Image.fromarray(np.dstack([c, a])).save(f'{D}/textures/{p}_alfa.png'); j = json.load(open(f'{D}/{p}.gltf'))
    for im in j['images']:
        if '_diff_' in im['uri']: im['uri'] = f'textures/{p}_alfa.png'; im['mimeType'] = 'image/png'
    for m in j['materials']: m['alphaMode'] = 'MASK'; m['alphaCutoff'] = .4
    json.dump(j, open(f'{D}/{p}_alfa.gltf', 'w')); r = dict(conf[i]); r['archivo'] = f'{D}/{p}_alfa.gltf'; r['keep'] = 1; r.pop('mat', None); L.append(r); print(i, 'cubre', round((a > 102).mean(), 3))
json.dump(L, open(S, 'w'))
