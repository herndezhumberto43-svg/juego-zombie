import sys; sys.path.insert(0,'/ruta/al/taller/mapa/libs')
import glob,os; from fontTools.ttLib import TTFont
for f in glob.glob('/ruta/al/taller/mapa/letras/x_*/package/files/*.woff2'):
    t=TTFont(f); t.flavor=None; o='/ruta/al/taller/mapa/letras/'+os.path.basename(f)[:-6]+'.ttf'; t.save(o); print(o, 0xD1 in t.getBestCmap(), 0xC9 in t.getBestCmap())
