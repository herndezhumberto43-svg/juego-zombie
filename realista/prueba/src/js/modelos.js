// Biblioteca de modelos comprimidos: descarga única (guardada en el aparato) y carga de texturas solo cuando hacen falta.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export const CAJA = 'ultimo-refugio-modelos-1', DIR = 'real/';
let GL = null, KT = null; const datos = new Map(), listos = new Map();
export function preparaCargador(renderer) { if (GL) return GL; KT = new KTX2Loader().setTranscoderPath('./lib/addons/libs/basis/').setWorkerLimit(Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 2))).detectSupport(renderer); GL = new GLTFLoader(); GL.setKTX2Loader(KT); GL.setMeshoptDecoder(MeshoptDecoder); return GL; }
// baja un archivo una sola vez; av(bytes) va avisando
export async function baja(n, v, av, suelto) { // suelto: no lo deja en memoria (queda en el aparato)
  if (datos.has(n)) return datos.get(n); const u = DIR + n + (v ? '?v=' + v : ''); let c = null; try { c = await caches.open(CAJA); const h = await c.match(u); if (h) { const b = await h.arrayBuffer(); av?.(b.byteLength); if (!suelto) datos.set(n, b); return b; } } catch { c = null; }
  const r = await fetch(u); if (!r.ok) throw new Error(n + ' ' + r.status); const rd = r.body.getReader(), P = []; let t = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; P.push(value); t += value.length; av?.(value.length); } const b = new Uint8Array(t); let o = 0; for (const p of P) { b.set(p, o); o += p.length; }
  if (c) try { await c.put(u, new Response(b.slice(0), { headers: { 'content-type': 'application/octet-stream', 'content-length': String(t) } })); } catch { /* sin espacio: se usa sin guardar */ } if (!suelto || !c) datos.set(n, b.buffer); return b.buffer;
}
export const suelta = n => datos.delete(n);
export function gltf(n) { if (listos.has(n)) return listos.get(n); const p = (async () => { const b = datos.get(n + '.glb') || await baja(n + '.glb'); datos.delete(n + '.glb'); return GL.parseAsync(b, DIR); })(); listos.set(n, p); return p; }
