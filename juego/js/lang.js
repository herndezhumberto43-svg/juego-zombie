// Idioma del juego: español (el original) o inglés.
// El juego está escrito en español; en inglés cada texto que aparece en pantalla (menús, avisos, misiones,
// letreros dibujados) se cambia al vuelo con el diccionario de en.js. Así hay un solo juego que mantener.
// - Se escoge solo: español si el navegador está en español, inglés en todo lo demás.
// - El botón de idioma (pausa / inicio) lo guarda y recarga el juego.
// - Las claves de en.js son el texto en español tal cual; {} marca una parte que cambia (número, nombre…).
import { EN } from './en.js';

const KEY = 'ur:lang';
function pick() {
  try { const s = localStorage.getItem(KEY); if (s === 'es' || s === 'en') return s; } catch (e) { }
  const q = new URLSearchParams(location.search).get('lang'); if (q === 'es' || q === 'en') return q;
  // en CrazyGames el idioma de inicio siempre es inglés (lo piden); el español queda en Settings › Language
  if (window.PORTAL) return 'en';
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  return /^es\b/i.test(nav) ? 'es' : 'en';
}
export const LANG = pick();
export const isEN = LANG === 'en';
export function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); }

// ---------------------------------------------------------------- traductor
const exact = new Map(), tpl = [], done = new Set(), cache = new Map();
const esc = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
if (isEN) {
  for (const [k, v] of Object.entries(EN)) {
    if (!v) continue;
    if (k.includes('{}')) {
      const parts = k.split('{}'), lit = parts.join('').length;
      if (lit < 2) continue;
      tpl.push({ re: new RegExp('^' + parts.map(esc).join('(.+?)') + '$', 's'), v, lit });
      exact.set(k, v);
    } else exact.set(k, v);
    // claves con números fijos ("800 Viales…") también se encuentran si el número cambia
    const kn = k.match(/\d+/g);
    if (kn && !k.includes('{}')) { const vn = v.match(/\d+/g) || []; if (kn.join() === vn.join()) { const nk = k.replace(/\d+/g, '{}'); if (!exact.has(nk)) exact.set(nk, v.replace(/\d+/g, '{}')); } }
    done.add(v);
  }
  tpl.sort((a, b) => b.lit - a.lit);
}
const fill = (v, caps) => { let i = 0; return v.replace(/\{(\d?)\}/g, (_, n) => { const c = caps[n ? +n - 1 : i++]; return c == null ? '' : L(c, 1); }); };
function core(s, depth) {
  let v = exact.get(s); if (v !== undefined) return v;
  // avance al final: "Elimina zombies (0/5)"
  if (depth < 3) { const q = /^(.+?) (\(\d+\/\d+\))$/.exec(s); if (q) { const a = L(q[1], depth + 1); if (a !== q[1]) return a + ' ' + q[2]; } }
  // números que cambian: "Tienes 12 balas" ↔ "Tienes {} balas"
  const nums = [], k = s.replace(/-?\d+(?:[.,]\d+)*/g, m => (nums.push(m), '{}'));
  if (nums.length && (v = exact.get(k)) !== undefined) return fill(v, nums);
  // plantillas largas primero ("Hablar con {} ({})"); las muy cortas ("{} de {}") solo si lo que cambia es corto
  if (depth < 3) for (const t of tpl) { if (t.lit < 6) continue; const m = t.re.exec(s); if (m) return fill(t.v, m.slice(1)); }
  // frases unidas con separadores: "Pistola · 12 balas", "Bruno: ¡Corre!"
  if (depth < 3) for (const sep of [' · ', ' — ', ' – ', ': ', ' | ', '. ', ' / ', ', ', '; ', ' + ']) {
    if (!s.includes(sep)) continue;
    const ps = s.split(sep), out = ps.map(p => L(p, depth + 1));
    if (out.some((o, i) => o !== ps[i])) return out.join(sep);
  }
  // texto con un paréntesis al final: "2 tornillos (tienes 0)"
  if (depth < 3) { const pm = /^(.+?) (\([^()]*\))$/.exec(s); if (pm) { const a = L(pm[1], depth + 1), b = L(pm[2], depth + 1); if (a !== pm[1] || b !== pm[2]) return a + ' ' + b; } }
  if (depth < 3) for (const t of tpl) { if (t.lit >= 6) continue; const m = t.re.exec(s); if (m && m.slice(1).every(c => c.split(' ').length <= 3)) return fill(t.v, m.slice(1)); }
  return null;
}
// L(texto): el texto en el idioma del jugador (si no hay traducción, se queda igual)
export function L(s, depth = 0) {
  if (!isEN || typeof s !== 'string' || !s) return s;
  if (done.has(s)) return s;
  const c = cache.get(s); if (c !== undefined) return c;
  const m = /^(\s*(?:[◻☑]\s*)?)([\s\S]*?)(\s*)$/.exec(s), body = m[2];
  let r = s;
  if (body && /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(body)) {
    // mayúsculas: "PAUSA" se busca como está y también como "Pausa"
    let v = core(body, depth);
    if (v == null && body === body.toUpperCase() && body !== body.toLowerCase()) { const low = core(body[0] + body.slice(1).toLowerCase(), depth) ?? core(body.toLowerCase(), depth); if (low != null) v = low.toUpperCase(); }
    // "Baterías" ↔ "baterías"
    if (v == null && body[0] !== body[0].toLowerCase()) { const low = core(body[0].toLowerCase() + body.slice(1), depth); if (low != null) v = low[0].toUpperCase() + low.slice(1); }
    if (v != null) {
      // si el original empieza con mayúscula, la traducción también ("norte…" → "North…")
      if (/^[A-ZÁÉÍÓÚÑ¿¡◻☑⚠➜]/.test(body) && /^[a-z]/.test(v)) v = v[0].toUpperCase() + v.slice(1);
      r = m[1] + v + m[3];
    }
  }
  if (cache.size > 6000) cache.clear();
  cache.set(s, r); return r;
}

// botón de idioma en Ajustes (ESPAÑOL / ENGLISH): lo guarda y recarga el juego
function langButtons() {
  document.querySelectorAll('#segLang [data-lang]').forEach(b => {
    b.classList.toggle('on', b.dataset.lang === LANG);
    b.onclick = () => { if (b.dataset.lang !== LANG) setLang(b.dataset.lang); };
  });
}
if (document.body) langButtons(); else document.addEventListener('DOMContentLoaded', langButtons, { once: true });

// ---------------------------------------------------------------- pantalla: textos, atributos y letreros dibujados
if (isEN) {
  document.documentElement.lang = 'en';
  const ATTR = ['placeholder', 'title', 'aria-label', 'alt', 'data-tip'];
  const skip = n => { const p = n.parentNode; return !p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA'; };
  const txt = n => { if (skip(n)) return; const o = n.data, t = L(o); if (t !== o) n.data = t; };
  const attrs = el => { for (const a of ATTR) { const o = el.getAttribute(a); if (o) { const t = L(o); if (t !== o) el.setAttribute(a, t); } } if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) el.value = L(el.value); };
  const walkAll = root => {
    if (root.nodeType === 3) return txt(root);
    if (root.nodeType !== 1) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? txt(n) : attrs(n);
  };
  const mo = new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'characterData') txt(r.target);
      else if (r.type === 'attributes') { if (r.target.nodeType === 1) attrs(r.target); }
      else for (const n of r.addedNodes) walkAll(n);
    }
  });
  const start = () => { walkAll(document.body); mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); document.title = L(document.title); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
  // letreros, mapas y pantallas que se dibujan en canvas
  const P = CanvasRenderingContext2D.prototype;
  for (const fn of ['fillText', 'strokeText', 'measureText']) { const o = P[fn]; P[fn] = function (t, ...a) { return o.call(this, typeof t === 'string' ? L(t) : t, ...a); }; }
}
