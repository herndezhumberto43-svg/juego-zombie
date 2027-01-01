#!/usr/bin/env python3
# Vuelve a empacar un APK comprimiendo las texturas (Godot las mete sin comprimir) para que pese menos.
# Antes de comprimir, repite.c acomoda los cuadritos de las texturas ETC2: donde no se nota, uno repite los bytes de otro cercano y el zip los ahorra.
# Después hay que pasarle zipalign y firmarlo otra vez. Uso: aprieta.py entrada.apk salida.apk
import sys, os, re, struct, zipfile, zlib, ctypes, subprocess, tempfile, multiprocessing as mp
COLOR, RELIEVE = 90., 12.  # cuánto se permite cambiar: quedan a más de 36 dB del original
INTACTAS = re.compile(r'/(campo_|luz_|mapa_|ruido|ondas|sombra_)')  # no son fotos sino datos (luz, alturas): no se tocan
L = None
def prepara(so):
    global L
    L = ctypes.CDLL(so); L.repite.restype = ctypes.c_long; L.repite.argtypes = [ctypes.c_void_p, ctypes.c_long, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_float]
def hojas(b):  # cada nivel de cada hoja: formato, dónde empieza, cuadros de ancho y de alto
    p = 36
    while p + 16 <= len(b):
        f, wh, m, k = struct.unpack_from('<4I', b, p); w, h = wh & 65535, wh >> 16; p += 16
        if f or k not in (28, 30, 31): return
        for i in range(m + 1):
            bw, bh = (max(1, w >> i) + 3) // 4, (max(1, h >> i) + 3) // 4; n = bw * bh * (8 if k == 30 else 16)
            if p + n > len(b): return
            yield k, p, bw, bh; p += n
def repite(b):
    a = bytearray(b); c = (ctypes.c_char * len(a)).from_buffer(a); o = ctypes.addressof(c)
    for k, p, bw, bh in hojas(b):
        if k == 30: L.repite(o + p, bw * bh, 1, bw, 0, COLOR)
        elif k == 31: L.repite(o + p, bw * bh, 2, bw, 1, RELIEVE); L.repite(o + p + 8, bw * bh, 2, bw, 0, COLOR)
        else: L.repite(o + p, bw * bh * 2, 1, bw * 2, 2, RELIEVE)
    del c; return bytes(a)
def uno(t):
    nombre, d = t
    if b'GST' == d[:3] and not INTACTAS.search(nombre): d = repite(d)
    return nombre, d
def aprieta(a, b):
    antes = despues = 0
    with tempfile.TemporaryDirectory() as t, zipfile.ZipFile(a) as z, zipfile.ZipFile(b, 'w') as o:
        so = t + '/repite.so'; subprocess.run(['gcc', '-O3', '-mavx2', '-ffast-math', '-shared', '-fPIC', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'repite.c'), '-o', so], check=True)
        L = [i for i in z.infolist() if not (i.filename.startswith('META-INF/') and i.filename.upper().endswith(('.SF', '.RSA', '.DSA', '.EC', 'MANIFEST.MF')))]  # sin la firma vieja
        with mp.Pool(4, prepara, (so,)) as P: tx = dict(P.imap_unordered(uno, ((i.filename, z.read(i)) for i in L if i.filename.endswith(('.ctex', '.ctexarray'))), chunksize=2))
        for i in L:
            d = tx.pop(i.filename, None) or z.read(i); n = zipfile.ZipInfo(i.filename, (1980, 1, 1, 0, 0, 0)); n.external_attr = i.external_attr; n.compress_type = i.compress_type
            if i.compress_type == zipfile.ZIP_STORED and i.filename.startswith('assets/') and len(d) > 4096 and i.filename.endswith(('.ctex', '.ctexarray', '.dat', '.res', '.scn', '.mesh')):
                if len(zlib.compress(d, 6)) < len(d) * .95: n.compress_type = zipfile.ZIP_DEFLATED
            assert len(d) == i.file_size
            o.writestr(n, d, compresslevel=9 if n.compress_type else None); antes += i.compress_size; despues += o.getinfo(i.filename).compress_size
    print(f'{a}: de {antes / 1e6:.1f} a {despues / 1e6:.1f} MB')
if __name__ == '__main__':
    aprieta(*sys.argv[1:3])
