// Biblioteca de modelos comprimidos: descarga única (guardada en el aparato) y carga de texturas solo cuando hacen falta.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export const CAJA = 'ultimo-refugio-modelos-1', DIR = 'real/', VER = new Map(); // VER: nombre → versión del archivo
const SUF = ''; // en la copia privada los modelos viajan como texto (.b64.txt) y se guardan ya convertidos
function deTexto(u8) { const s = new TextDecoder().decode(u8).trim(), P = []; let t = 0; for (let i = 0; i < s.length; i += 1 << 20) { const x = atob(s.slice(i, i + (1 << 20))), o = new Uint8Array(x.length); for (let k = 0; k < x.length; k++) o[k] = x.charCodeAt(k); P.push(o); t += o.length; } const b = new Uint8Array(t); let o = 0; for (const p of P) { b.set(p, o); o += p.length; } return b; }
let GL = null, KT = null; const datos = new Map(), listos = new Map();
export function preparaCargador(renderer) { if (GL) return GL; KT = new KTX2Loader().setTranscoderPath('./lib/addons/libs/basis/').setWorkerLimit(Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 2))).detectSupport(renderer); GL = new GLTFLoader(); GL.setKTX2Loader(KT); GL.setMeshoptDecoder(MeshoptDecoder); return GL; }
// baja un archivo una sola vez; av(bytes) va avisando
export async function baja(n, v, av, suelto) { // suelto: no lo deja en memoria (queda en el aparato)
  if (datos.has(n)) return datos.get(n); v ||= VER.get(n); const u = DIR + n + (v ? '?v=' + v : ''); let c = null; try { c = await caches.open(CAJA); const h = await c.match(u); if (h) { const b = await h.arrayBuffer(); av?.(b.byteLength); if (!suelto) datos.set(n, b); return b; } } catch { c = null; }
  const ab = new AbortController(); let tm = 0; const vivo = () => { clearTimeout(tm); tm = setTimeout(() => ab.abort(), 25000); }; vivo(); // 25 s sin recibir nada = conexión caída
  const P = []; let t = 0; try { const r = await fetch(DIR + n + SUF + (v ? '?v=' + v : ''), { signal: ab.signal }); if (!r.ok) throw new Error(n + ' ' + r.status); const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; vivo(); P.push(value); t += value.length; av?.(value.length); } } finally { clearTimeout(tm); } let b = new Uint8Array(t), o = 0; for (const p of P) { b.set(p, o); o += p.length; } if (SUF) { b = deTexto(b); t = b.length; }
  if (c) try { await c.put(u, new Response(b.slice(0), { headers: { 'content-type': 'application/octet-stream', 'content-length': String(t) } })); } catch { c = null; /* sin espacio: se usa sin guardar */ } if (!suelto || !c) datos.set(n, b.buffer); return b.buffer;
}
export const suelta = n => datos.delete(n);
export function gltf(n) { if (listos.has(n)) return listos.get(n); const p = (async () => { const b = datos.get(n + '.glb') || await baja(n + '.glb'); datos.delete(n + '.glb'); const g = await GL.parseAsync(b, DIR); g.parser = null; return g; })(); listos.set(n, p); return p; } // sin el lector: guardaba el archivo entero en memoria
// ---------- memoria
// calidad con la que se cargan las texturas: 0 baja, 1 media (tabletas), 2 alta (computadora). La misma regla que usa el juego.
export const CAL = (() => { let q = null; try { q = localStorage.getItem('ultimo-refugio:texq'); } catch { /* sin guardado */ } if (q === '0' || q === '1' || q === '2') return +q; const m = Math.min(innerWidth, innerHeight); return matchMedia('(pointer: coarse)').matches ? (m < 500 ? 0 : 1) : 2; })();
const COLA = new Set();
// quita los tamaños que en esta calidad nunca se alcanzan a ver, sube la textura a la tarjeta gráfica y suelta la copia
export function alivia(t, max) {
  if (!t?.isCompressedTexture || COLA.has(t) || t.userData.al) return; t.userData.al = 1; const M = t.mipmaps; while (M.length > 1 && Math.max(M[0].width, M[0].height) > max) M.shift(); t.image = { width: M[0].width, height: M[0].height }; COLA.add(t);
}
const TX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'];
export function aliviaTodo(o, max) { o.traverse(m => { for (const x of [m.material].flat()) if (x) for (const k of TX) if (x[k]) alivia(x[k], max); }); }
export async function sube(renderer) { let i = 0; for (const t of COLA) { renderer.initTexture(t); for (const m of t.mipmaps) m.data = null; if (++i % 10 === 0) await new Promise(r => setTimeout(r)); } COLA.clear(); }
