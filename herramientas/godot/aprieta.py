#!/usr/bin/env python3
# Vuelve a empacar un APK comprimiendo las texturas (Godot las mete sin comprimir). No cambia nada de lo que se ve: solo pesa menos.
# Después hay que pasarle zipalign y firmarlo otra vez. Uso: aprieta.py entrada.apk salida.apk
import sys, zipfile, zlib
def aprieta(a, b):
    antes = despues = 0
    with zipfile.ZipFile(a) as z, zipfile.ZipFile(b, 'w') as o:
        for i in z.infolist():
            if i.filename.startswith('META-INF/') and i.filename.upper().endswith(('.SF', '.RSA', '.DSA', '.EC', 'MANIFEST.MF')):
                continue  # firma vieja
            d = z.read(i); n = zipfile.ZipInfo(i.filename, (1980, 1, 1, 0, 0, 0)); n.external_attr = i.external_attr; n.compress_type = i.compress_type
            if i.compress_type == zipfile.ZIP_STORED and i.filename.startswith('assets/') and len(d) > 4096 and i.filename.endswith(('.ctex', '.dat', '.res', '.scn')):
                if len(zlib.compress(d, 6)) < len(d) * .9:
                    n.compress_type = zipfile.ZIP_DEFLATED
            o.writestr(n, d, compresslevel=9 if n.compress_type else None); antes += i.compress_size; despues += o.getinfo(i.filename).compress_size
    print(f'{a}: de {antes / 1e6:.1f} a {despues / 1e6:.1f} MB')
if __name__ == '__main__':
    aprieta(*sys.argv[1:3])
