# constantes de las superficies para los sombreados, a partir de capas.json
import json,os; M='/ruta/al/taller/'; c=json.load(open(os.environ.get('SALE',M+'mapa')+'/capas.json'))['capas']; n=len(c)
v=', '.join('vec3(%.3f, %.3f, %.3f)'%tuple(1/x for x in k['med']) for k in c.values())
open(M+'godot/'+os.environ.get('APP','app48')+'/sombreado/capas.gdshaderinc','w').write(f'''// las {n} superficies de la ciudad y el campo en un solo paquete; cada foto trae su color medio para poder pintarla de otro color
uniform sampler2DArray tc : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray tn : filter_linear_mipmap, repeat_enable; // relieve (rojo y verde) y aspereza (azul)
const vec3 INV[{n}] = vec3[{n}]({v});
'''+''.join(f'const float C_{k.upper()} = {q["i"]}.0;\n' for k,q in c.items()))
