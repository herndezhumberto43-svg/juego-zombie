// Primer arranque de la versión realista: elegir protagonista y bajar los modelos una sola vez.
// Si se corta el internet, lo que ya bajó queda guardado y sigue desde ahí.
import { CAJA, DIR, VER, baja } from './modelos.js';
import { L as tr } from './lang.js';

const enMB = b => Math.max(1, Math.round(b / 1048576)), espera = ms => new Promise(r => setTimeout(r, ms));
export const sexo = () => { try { return localStorage.getItem('ur:sexo') === 'f' ? 'f' : 'm'; } catch { return 'm'; } };
export const ponSexo = s => { try { localStorage.setItem('ur:sexo', s); } catch { /* sin guardado */ } };

// ---------- barra de «Cargando…»: una sola, que nunca retrocede
let lleno = 0; export function barra(k) { lleno = Math.max(lleno, Math.min(1, k)); const e = document.getElementById('loadBar'); if (e) e.style.transform = `scaleX(${lleno.toFixed(3)})`; }

// ---------- qué falta por bajar
async function lista() {
  const u = DIR + 'lista.json'; let c = null, r = null; try { c = await caches.open(CAJA); } catch { /* navegador sin caja */ }
  try { r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw 0; if (c) await c.put(u, r.clone()).catch(() => {}); } catch { r = c && await c.match(u); } // sin internet: la última lista guardada
  if (!r) return null; const L = await r.json(); for (const [n, , v] of L) VER.set(n, v); return { L, c };
}
async function faltan({ L, c }) {
  if (!c) return L; const hay = new Set((await c.keys()).map(q => { const u = new URL(q.url); return u.pathname.split('/').pop() + u.search; })), vale = new Set(L.map(([n, , v]) => n + '?v=' + v));
  for (const q of await c.keys()) { const u = new URL(q.url), k = u.pathname.split('/').pop() + u.search; if (!vale.has(k) && !k.startsWith('lista.json')) await c.delete(q); } // versiones viejas
  return L.filter(([n, , v]) => !hay.has(n + '?v=' + v));
}

// ---------- pantalla
function pantalla(total) {
  const d = document.createElement('div'); d.id = 'sReal'; d.className = 'screen'; d.dataset.e = 'elige'; const s = sexo();
  const carta = (v, t) => `<label class="prota"><input type="radio" name="prota" value="${v}"${v === s ? ' checked' : ''}><img src="fotos/prota-${v}.webp" alt="" width="480" height="628" draggable="false"><b>${t}</b></label>`;
  d.innerHTML = `<div class="protas" role="radiogroup" aria-labelledby="prT">${carta('m', 'Hombre')}${carta('f', 'Mujer')}</div>
  <div class="info"><h2 id="prT">Elige tu protagonista</h2>
    <p>La primera vez se descargan los modelos realistas: <b class="nb" id="prMB"></b>. Conéctate a wifi. Se guardan en este aparato y no se vuelven a bajar.</p>
    <div class="pie"><button class="bigbtn" id="prGo" type="button">DESCARGAR</button>
      <div class="bajo"><div class="bar-load" id="prBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-labelledby="prT"><i></i></div><p class="cifra"><span id="prN"></span><span id="prQ"></span></p></div></div>
    <p class="nota" id="prNota" role="status">Puedes cambiar de protagonista después, en Ajustes.</p></div>`;
  d.querySelector('#prMB').textContent = enMB(total) + ' MB'; d.addEventListener('change', e => { if (e.target.name === 'prota') ponSexo(e.target.value); });
  document.body.append(d); return d;
}

// baja lo que falta de seis en seis; av(bytes) puede ser negativo si un archivo se corta y vuelve a empezar
async function trae(L, av) {
  let i = 0, roto = null; await Promise.all(Array.from({ length: 6 }, async () => { while (i < L.length && !roto) { const [n] = L[i++]; for (let k = 0; ; k++) { let t = 0; try { await baja(n, null, b => { t += b; av(b); }, true); break; } catch (e) { av(-t); if (k >= 3) { roto = e; break; } await espera(700 * 2 ** k); } } } })); if (roto) throw roto;
}

// Se resuelve cuando ya está todo en el aparato. Si no falta nada, no muestra ninguna pantalla.
export async function pide() {
  const T = await lista(); if (!T) return false; let F = await faltan(T); if (!F.length) return true;
  const total = T.L.reduce((a, x) => a + x[1], 0), $ = s => d.querySelector(s), d = pantalla(F.reduce((a, x) => a + x[1], 0)), go = $('#prGo'), nota = $('#prNota'), nota0 = nota.textContent;
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* no hace falta */ }
  let antes = !!T.c && F.length < T.L.length; try { antes ||= localStorage.getItem('ur:bajando') === '1'; } catch { /* sin guardado */ }
  for (let listo = false, auto = antes; !listo;) {
    if (!auto) await new Promise(r => { go.onclick = r; if (d.dataset.e === 'corte') addEventListener('online', r, { once: true }); }); auto = false; go.onclick = null;
    try { localStorage.setItem('ur:bajando', '1'); } catch { /* sin guardado */ }
    d.dataset.e = 'baja'; nota.textContent = tr(nota0); F = await faltan(T); let t = total - F.reduce((a, x) => a + x[1], 0), t0 = t; const ini = performance.now(), bar = $('#prBar'), rel = bar.firstElementChild; let vela = null; try { vela = await navigator.wakeLock?.request('screen'); } catch { /* la pantalla puede apagarse */ }
    const pinta = () => { const k = Math.min(1, t / total), s = (performance.now() - ini) / 1000, v = (t - t0) / s, q = (total - t) / v; rel.style.transform = `scaleX(${k.toFixed(4)})`; bar.setAttribute('aria-valuenow', Math.round(k * 100)); $('#prN').textContent = `${Math.min(enMB(total), enMB(t))} / ${enMB(total)} MB`; $('#prQ').textContent = s < 3 || !(v > 0) ? '' : q > 90 ? tr(`faltan ${Math.round(q / 60)} min`) : tr(`faltan ${Math.max(1, Math.ceil(q / 5) * 5)} s`); };
    pinta(); const reloj = setInterval(pinta, 250);
    try { await trae(F, b => { t += b; }); t = total; listo = true; } catch (e) { console.warn('descarga', e?.message || e); d.dataset.e = 'corte'; go.textContent = tr('CONTINUAR'); nota.textContent = tr('Se cortó la conexión. Lo que ya bajó quedó guardado.'); }
    clearInterval(reloj); if (listo) pinta(); vela?.release?.().catch(() => {});
  }
  try { localStorage.removeItem('ur:bajando'); } catch { /* sin guardado */ }
  if (!T.c || (await faltan(T)).length) console.warn('descarga: el aparato no dejó guardar todo'); await espera(260); d.classList.add('hide'); setTimeout(() => d.remove(), 400); return true;
}

// ---------- Ajustes: cambiar de protagonista sin salir de la partida
export function ajuste(PJ) {
  const s = document.getElementById('segSx'); if (!s) return; if (!PJ) { s.parentElement.remove(); return; } const B = [...s.children], marca = () => B.forEach(b => b.classList.toggle('on', b.dataset.sx === PJ.sexo));
  marca(); s.addEventListener('click', e => { const b = e.target.closest('[data-sx]'); if (!b || b.dataset.sx === PJ.sexo) return; ponSexo(b.dataset.sx); PJ.pon(b.dataset.sx); marca(); });
}

// ---------- calidad y tarjeta gráfica
export function calidad(q, { GE, RE, AN }) { GE.det = [.6, .85, 1][q]; AN.det = [.6, .85, 1][q]; RE.det = [.55, .8, 1][q]; RE.sombra = [30, 46, 62][q]; RE.tope = [40e6, 80e6, 130e6][q]; RE.cambio = true; }
// si Android le quita la tarjeta gráfica al juego (al cambiar de aplicación), guarda y vuelve a abrir: los modelos ya están en el aparato
export function vigila(renderer, guarda) {
  let ya = false; const abre = async () => { if (ya) return; ya = true; try { await Promise.race([guarda(), espera(2500)]); } catch { /* se abre con el último guardado */ } location.reload(); }, L = renderer.domElement;
  L.addEventListener('webglcontextlost', () => { const t = setInterval(() => { if (document.visibilityState === 'visible') { clearInterval(t); setTimeout(abre, 1500); } }, 400); }); L.addEventListener('webglcontextrestored', abre);
}
