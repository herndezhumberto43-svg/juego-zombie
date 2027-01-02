#!/usr/bin/env python3
# Vuelve a empacar un APK comprimiendo las texturas (Godot las mete sin comprimir) para que pese menos.
# Los recursos (.res) se abren y se comprimen enteros. Antes de comprimir, repite.c acomoda los cuadritos de las texturas ETC2: donde no se nota, uno repite los bytes de otro cercano y el zip los ahorra.
# Las piezas del mapa (.zm) y los datos (.dat) van con brotli, que el motor sabe abrir (pieza.gd lee las dos formas), y el zip se hace con libdeflate, que aprieta un poco más y se abre igual.
# Necesita: pip install brotli deflate. Después hay que pasarle zipalign y firmarlo otra vez. Uso: aprieta.py entrada.apk salida.apk
import sys, os, re, struct, hashlib, zipfile, zlib, ctypes, ctypes.util, subprocess, tempfile, multiprocessing as mp, brotli, deflate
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
Z = ctypes.CDLL(ctypes.util.find_library('zstd')); Z.ZSTD_decompress.restype = ctypes.c_size_t; Z.ZSTD_decompress.argtypes = [ctypes.c_void_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t]
def abre(d):  # Godot comprime sus recursos en pedazos de 4 KB; entero se comprime mejor
    if d[:4] != b'RSCC': return d
    modo, bl, total = struct.unpack_from('<3I', d, 4)
    if modo != 2: return d
    n = total // bl + 1; T = struct.unpack_from(f'<{n}I', d, 16); p = 16 + 4 * n; o = ctypes.create_string_buffer(bl); r = []
    for i, t in enumerate(T):
        q = bl if i < n - 1 else total % bl
        if q: g = Z.ZSTD_decompress(o, bl, d[p:p + t], t); assert g == q, (g, q); r.append(o.raw[:q])
        p += t
    r = bytearray(b'RSRC' + b''.join(r)); assert len(r) == total + 4
    u = lambda p: struct.unpack_from('<I', r, p)[0]; tx = lambda p: p + 4 + u(p)  # un texto: cuánto mide y sus letras
    def corre(p): v = struct.unpack_from('<Q', r, p)[0]; struct.pack_into('<Q', r, p, v + 4 if v else 0); return p + 8
    p = corre(tx(24)); fl = u(p); p += 12  # los lugares que apunta el archivo se recorren 4 bytes, por la marca del principio
    if fl & 8: p = tx(p)
    p += 44; n = u(p); p += 4
    for _ in range(n): p = tx(p)
    n = u(p); p += 4
    for _ in range(n): p = tx(tx(p)) + (8 if fl & 2 else 0)
    n = u(p); p += 4
    for _ in range(n): p = corre(tx(p))
    return bytes(r)
MARCA = 0x42325a5a  # la seña de lo apretado con brotli (la misma que en pieza.gd)
def trozo(n, d): return struct.pack('>I', len(d)) + n + d + struct.pack('>I', zlib.crc32(n + d))
def suelta(p):  # el mismo PNG con los renglones sin comprimir: así brotli los aprieta mejor
    i = 8; d = b''; c = None
    while i < len(p):
        k = struct.unpack_from('>I', p, i)[0]; t = p[i + 4:i + 8]; x = p[i + 8:i + 8 + k]; i += 12 + k
        if t == b'IHDR': c = x
        elif t == b'IDAT': d += x
        else: assert t == b'IEND', t
    return b'\x89PNG\r\n\x1a\n' + trozo(b'IHDR', c) + trozo(b'IDAT', zlib.compress(zlib.decompress(d), 0)) + trozo(b'IEND', b'')
def entero(d):  # lo que Godot guardó en pedazos de 4 KB, junto
    modo, bl, total = struct.unpack_from('<3I', d, 4); assert modo == 2
    n = total // bl + 1; T = struct.unpack_from(f'<{n}I', d, 16); p = 16 + 4 * n; o = ctypes.create_string_buffer(bl); r = []
    for i, t in enumerate(T):
        q = bl if i < n - 1 else total % bl
        if q: g = Z.ZSTD_decompress(o, bl, d[p:p + t], t); assert g == q, (g, q); r.append(o.raw[:q])
        p += t
    return b''.join(r)
def junto(nombre, d):
    if len(d) < 64 or struct.unpack_from('<I', d)[0] == MARCA: return d
    if nombre.endswith('.zm'):
        n = 4 + struct.unpack_from('<I', d)[0]; q = d[:n]
        if d[n:n + 4] == b'\x89PNG': q += suelta(d[n:])
        else:  # varias hojas: cada una con su largo por delante (los movimientos)
            while n < len(d): l = struct.unpack_from('<I', d, n)[0]; x = suelta(d[n + 4:n + 4 + l]); q += struct.pack('<I', len(x)) + x; n += 4 + l
    elif d[:4] == b'GCPF': q = entero(d)
    elif d[:4] == b'\x89PNG': q = suelta(d)
    else: q = d
    return min(struct.pack('<II', MARCA, len(q)) + brotli.compress(q, quality=11, lgwin=24), d, key=len)
def zipea(d): return deflate.deflate_compress(d, 12)
def uno(t):
    nombre, d, ya = t
    if nombre.endswith(('.zm', '.dat')): return nombre, junto(nombre, d), None
    if nombre.endswith('.res'): d = abre(d)
    if b'GST' == d[:3] and not INTACTAS.search(nombre): d = repite(d)
    z = zipea(d) if ya or nombre.startswith('assets/') and len(d) > 4096 else None
    return nombre, d, z if z and (ya or len(z) < len(d) * .95) else None
class Hecho:  # le entrega al zip lo que ya viene comprimido
    def __init__(self, z): self.z = z
    def compress(self, _): return b''
    def flush(self): return self.z
LISTA = 'assets/assets.sparsepck'
def renglones(d):  # la lista que Godot lee al abrir: por cada archivo, dónde va su tamaño y su huella
    assert d[:4] == b'GDPC' and struct.unpack_from('<I', d, 4)[0] in (3, 4) and not struct.unpack_from('<I', d, 20)[0] & 1, 'lista de archivos en un formato que no conozco'
    p = struct.unpack_from('<Q', d, 32)[0]; n = struct.unpack_from('<I', d, p)[0]; p += 4
    for _ in range(n):
        k = struct.unpack_from('<I', d, p)[0]; f = d[p + 4:p + 4 + k].rstrip(b'\0').decode(); p += 4 + k
        yield 'assets/' + f.removeprefix('res://'), p + 8; p += 8 + 8 + 16 + 4
def anota(d, tx):  # los que cambiaron de tamaño o de contenido se anotan de nuevo; si no, la app los leería cortados
    d = bytearray(d)
    for f, p in list(renglones(bytes(d))):
        if f in tx: struct.pack_into('<Q', d, p, len(tx[f])); d[p + 8:p + 24] = hashlib.md5(tx[f]).digest()
    return bytes(d)
def revisa(b):  # cada archivo debe medir lo que dice la lista
    with zipfile.ZipFile(b) as z:
        d = z.read(LISTA); hay = {i.filename: i.file_size for i in z.infolist()}; n = 0
        for f, p in renglones(d):
            q = struct.unpack_from('<Q', d, p)[0]; assert hay.get(f) == q, f'{f}: la lista dice {q} y mide {hay.get(f)}'; n += 1
    print(f'{b}: {n} archivos miden lo que dice la lista')
def aprieta(a, b):
    antes = despues = 0
    with tempfile.TemporaryDirectory() as t, zipfile.ZipFile(a) as z, zipfile.ZipFile(b, 'w') as o:
        so = t + '/repite.so'; subprocess.run(['gcc', '-O3', '-mavx2', '-ffast-math', '-shared', '-fPIC', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'repite.c'), '-o', so], check=True)
        L = [i for i in z.infolist() if not (i.filename.startswith('META-INF/') and i.filename.upper().endswith(('.SF', '.RSA', '.DSA', '.EC', 'MANIFEST.MF')))]  # sin la firma vieja
        firma = lambda i: i.compress_type == zipfile.ZIP_DEFLATED
        with mp.Pool(4, prepara, (so,)) as P: tx = {n: (d, c) for n, d, c in P.imap_unordered(uno, ((i.filename, z.read(i), firma(i)) for i in L if i.filename != LISTA and (firma(i) or i.filename.startswith('assets/') and i.filename.endswith(('.ctex', '.ctexarray', '.res', '.dat', '.zm')))), chunksize=2)}
        if any(i.filename == LISTA for i in L): d = anota(z.read(LISTA), {n: d for n, (d, _) in tx.items()}); tx[LISTA] = d, zipea(d) if firma(z.getinfo(LISTA)) else None
        haz = zipfile._get_compressor
        for i in L:
            d, c = tx.pop(i.filename, None) or (z.read(i), None); n = zipfile.ZipInfo(i.filename, (1980, 1, 1, 0, 0, 0)); n.external_attr = i.external_attr; n.compress_type = zipfile.ZIP_DEFLATED if c else zipfile.ZIP_STORED
            assert len(d) == i.file_size or i.filename.endswith(('.res', '.zm', '.dat')), i.filename
            zipfile._get_compressor = (lambda *_, c=c: Hecho(c)) if c else haz
            try: o.writestr(n, d)
            finally: zipfile._get_compressor = haz
            antes += i.compress_size; despues += o.getinfo(i.filename).compress_size
    revisa(b)
    print(f'{a}: de {antes / 1e6:.1f} a {despues / 1e6:.1f} MB')
if __name__ == '__main__':
    aprieta(*sys.argv[1:3])
