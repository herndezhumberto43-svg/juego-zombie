// Texturas realistas hechas con código: color con suciedad, relieve (normal map) y brillo (roughness).
// Usan su propio generador de números al azar: no cambian el mundo ni el orden de los objetos guardados.
import * as THREE from 'three';

// tablet o computadora: texturas más grandes; en calidad BAJA (Ajustes) siempre chicas
const TQ = (() => { try { return localStorage.getItem('ultimo-refugio:texq'); } catch (e) { return null; } })();
export const HI = TQ === '0' ? false : TQ === '2' ? true : Math.min(innerWidth, innerHeight) >= 500;
export function rng(seed) { let s = (Math.abs(seed | 0) % 2147483646) + 1; const f = () => (s = s * 16807 % 2147483647) / 2147483647; f.R = (a, b) => a + f() * (b - a); f.pick = a => a[Math.floor(f() * a.length)]; f.i = n => Math.floor(f() * n); return f; }
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tex(c, srgb, rep) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(...rep); return t; }

// ruido suave que se repite sin costuras (para manchas grandes y variación de tono)
function noise2(r) {
  const N = 256, p = new Float32Array(N * N); for (let i = 0; i < p.length; i++) p[i] = r();
  const sm = t => t * t * (3 - 2 * t);
  return (x, y, per) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); const P = per | 0 || N;
    const a = ((xi % P) + P) % P, b = ((yi % P) + P) % P, a1 = (a + 1) % P, b1 = (b + 1) % P;
    const v00 = p[b * N + a], v10 = p[b * N + a1], v01 = p[b1 * N + a], v11 = p[b1 * N + a1];
    return (v00 + (v10 - v00) * fx) + ((v01 + (v11 - v01) * fx) - (v00 + (v10 - v00) * fx)) * fy; };
}
// mapa de ruido fractal (0..1) del tamaño dado, que se repite
function fbmMap(r, w, h, base = 4, oct = 5) {
  const n = noise2(r), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0, a = .5, f = base, t = 0; for (let o = 0; o < oct; o++) { v += a * n(x / w * f, y / h * f, f); t += a; a *= .5; f *= 2; }
    out[y * w + x] = v / t;
  }
  return out;
}
// relieve: de una imagen de alturas (gris) a normal map
function normalFrom(hc, strength) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const out = cv(w, h), og = out.getContext('2d'), img = og.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) { const ym = ((y - 1 + h) % h) * w, yp = ((y + 1) % h) * w, y0 = y * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w, xp = (x + 1) % w;
      const dx = (src[(y0 + xp) * 4] - src[(y0 + xm) * 4]) / 255 * strength, dy = (src[(yp + x) * 4] - src[(ym + x) * 4]) / 255 * strength;
      const l = Math.hypot(dx, dy, 1), i = (y0 + x) * 4;
      d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
    } }
  og.putImageData(img, 0, 0); return out;
}
// tres lienzos a la vez: color (g), altura (hg) y brillo (rg: blanco = mate, negro = brillante)
function painter(w, h, base, hBase = 128, rBase = 225) {
  const c = cv(w, h), hc = cv(w, h), rc = cv(w, h);
  const g = c.getContext('2d'), hg = hc.getContext('2d'), rg = rc.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h); hg.fillStyle = `rgb(${hBase},${hBase},${hBase})`; hg.fillRect(0, 0, w, h); rg.fillStyle = `rgb(${rBase},${rBase},${rBase})`; rg.fillRect(0, 0, w, h);
  const gray = v => `rgb(${v | 0},${v | 0},${v | 0})`;
  return { c, hc, rc, g, hg, rg, gray,
    // rectángulo en los tres lienzos (color, altura 0..255, brillo 0..255; null = no tocar)
    rect(x, y, ww, hh, col, ht, ro) { if (col) { g.fillStyle = col; g.fillRect(x, y, ww, hh); } if (ht !== null && ht !== undefined) { hg.fillStyle = gray(ht); hg.fillRect(x, y, ww, hh); } if (ro !== null && ro !== undefined) { rg.fillStyle = gray(ro); rg.fillRect(x, y, ww, hh); } },
    done(strength, rep, opts = {}) {
      const t = { map: tex(c, true, rep), normalMap: tex(normalFrom(hc, strength), false, rep) };
      if (!opts.noRough) t.roughnessMap = tex(rc, false, rep);
      return t;
    } };
}
// tono: multiplica el color por un mapa de ruido de 256x256 ampliado suave (manchas, variación de pintura)
function tone(P, map, w, h, k, warm = [1, 1, 1]) {
  const M = 256, img = P.g.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y++) { const fy = y * M / h, y0 = fy | 0, ty = fy - y0, y1 = (y0 + 1) % M;
    for (let x = 0; x < w; x++) { const fx = x * M / w, x0 = fx | 0, tx = fx - x0, x1 = (x0 + 1) % M;
      const a = map[y0 * M + x0], b = map[y0 * M + x1], c = map[y1 * M + x0], e = map[y1 * M + x1];
      const v = (a + (b - a) * tx) + ((c + (e - c) * tx) - (a + (b - a) * tx)) * ty, m = 1 - k + 2 * k * v, i = (y * w + x) * 4;
      d[i] *= m * warm[0]; d[i + 1] *= m * warm[1]; d[i + 2] *= m * warm[2]; } }
  P.g.putImageData(img, 0, 0);
}
function grain(P, r, w, h, n, cols, a, s, hAmp = 0) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, sz = r.R(1, s); P.g.globalAlpha = a * r(); P.g.fillStyle = r.pick(cols); P.g.fillRect(x, y, sz, sz); if (hAmp) { P.hg.globalAlpha = .6; P.hg.fillStyle = P.gray(128 + r.R(-hAmp, hAmp)); P.hg.fillRect(x, y, sz, sz); } }
  P.g.globalAlpha = 1; P.hg.globalAlpha = 1;
}
// grieta irregular (color oscuro y hundida)
function crack(P, r, x, y, len, wid, branch = 2) {
  const pts = [[x, y]]; let a = r() * 6.28; for (let i = 0; i < len; i++) { a += r.R(-.7, .7); x += Math.cos(a) * r.R(4, 10); y += Math.sin(a) * r.R(4, 10); pts.push([x, y]); }
  for (const [ctx, col, lw] of [[P.g, 'rgba(14,14,14,.75)', wid], [P.hg, 'rgb(30,30,30)', wid + 1]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts) ctx.lineTo(...p); ctx.stroke(); }
  if (branch > 0) for (let i = 0; i < 2; i++) { const p = pts[r.i(pts.length)]; crack(P, r, p[0], p[1], Math.max(2, len / 3 | 0), Math.max(.6, wid * .6), branch - 1); }
}
// escurrimientos verticales de agua/óxido debajo de un punto
function streak(P, r, x, y, w, len, col, a) {
  const gr = P.g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0));
  P.g.fillStyle = gr; P.g.beginPath(); P.g.moveTo(x, y); P.g.lineTo(x + w, y); P.g.lineTo(x + w * r.R(.2, .8), y + len); P.g.lineTo(x + w * r.R(0, .4), y + len); P.g.fill();
}
function blotch(ctx, x, y, rad, col0, col1) { const gr = ctx.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col0); gr.addColorStop(1, col1); ctx.fillStyle = gr; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }

// ---------------------------------------------------------------- asfalto (12 m por textura)
const _asphaltTexM = {}; export function asphaltTex() { return _asphaltTexM.t || (_asphaltTexM.t = _asphaltTex()); }
function _asphaltTex() {
  const S = HI ? 1024 : 512, k = S / 1024, r = rng(101), P = painter(S, S, '#47484a', 128, 235);
  tone(P, fbmMap(r, 256, 256, 3, 5), S, S, .22);
  grain(P, r, S, S, 90000 * k * k, ['#2e2f31', '#5d5e60', '#3b3c3e', '#6a6a6a', '#403b36'], .8, 2.4 * k + 1, 18);
  // parches de reparación (más oscuros, con borde)
  for (let i = 0; i < 5; i++) { const x = r() * S, y = r() * S, w = r.R(60, 220) * k, h = r.R(40, 160) * k; P.g.fillStyle = 'rgba(28,28,30,.55)'; P.g.fillRect(x, y, w, h); P.hg.fillStyle = 'rgb(138,138,138)'; P.hg.fillRect(x, y, w, h); P.g.strokeStyle = 'rgba(15,15,15,.6)'; P.g.lineWidth = 2 * k; P.g.strokeRect(x, y, w, h); P.rg.fillStyle = P.gray(200); P.rg.fillRect(x, y, w, h); }
  // manchas de aceite y humedad (más brillantes)
  for (let i = 0; i < 10; i++) { const x = r() * S, y = r() * S, rad = r.R(25, 90) * k; blotch(P.g, x, y, rad, 'rgba(10,10,12,.45)', 'rgba(10,10,12,0)'); blotch(P.rg, x, y, rad, 'rgba(90,90,90,.8)', 'rgba(90,90,90,0)'); }
  // grietas largas y piel de cocodrilo
  for (let i = 0; i < 7; i++) crack(P, r, r() * S, r() * S, r.i(14) + 8, r.R(1.2, 2.4) * k, 2);
  for (let i = 0; i < 2; i++) { const cx = r() * S, cy = r() * S; for (let j = 0; j < 14; j++) crack(P, r, cx + r.R(-80, 80) * k, cy + r.R(-60, 60) * k, 4, 1.2 * k, 0); }
  // baches
  for (let i = 0; i < 3; i++) { const x = r() * S, y = r() * S, rad = r.R(14, 34) * k; blotch(P.g, x, y, rad, 'rgba(25,22,20,.85)', 'rgba(25,22,20,0)'); blotch(P.hg, x, y, rad, 'rgba(40,40,40,1)', 'rgba(128,128,128,0)'); }
  return P.done(3.2, null);
}
// ---------------------------------------------------------------- banqueta: losas de concreto (3 m por textura)
const _sidewalkTexM = {}; export function sidewalkTex() { return _sidewalkTexM.t || (_sidewalkTexM.t = _sidewalkTex()); }
function _sidewalkTex() {
  const S = HI ? 512 : 256, k = S / 512, r = rng(202), P = painter(S, S, '#a8a397', 150, 230), n = 3, cs = S / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = r.R(-10, 10); P.rect(x * cs, y * cs, cs, cs, `rgb(${168 + v},${163 + v},${151 + v})`, 150 + r.R(-6, 6)); }
  tone(P, fbmMap(r, 256, 256, 4, 5), S, S, .2, [1, .99, .96]);
  grain(P, r, S, S, 30000 * k * k, ['#8f8a80', '#bdb8ac', '#7d786f', '#c8c3b6'], .7, 2.5, 14);
  for (let i = 0; i <= n; i++) for (const [ctx, col, lw] of [[P.g, 'rgba(60,58,52,.7)', 3 * k], [P.hg, 'rgb(40,40,40)', 5 * k]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(i * cs, 0); ctx.lineTo(i * cs, S); ctx.moveTo(0, i * cs); ctx.lineTo(S, i * cs); ctx.stroke(); }
  for (let i = 0; i < 4; i++) crack(P, r, r() * S, r() * S, r.i(6) + 4, 1.2 * k, 1);
  for (let i = 0; i < 8; i++) blotch(P.g, r() * S, r() * S, r.R(15, 60) * k, 'rgba(60,50,35,.28)', 'rgba(60,50,35,0)');
  for (let i = 0; i < 40; i++) { P.g.fillStyle = 'rgba(40,40,40,.5)'; P.g.beginPath(); P.g.arc(r() * S, r() * S, r.R(1, 2.5) * k, 0, 7); P.g.fill(); } // chicles
  return P.done(2.5, null);
}
// ---------------------------------------------------------------- muro de concreto de planta baja (4 m x 4 m por textura)
const _wallTexM = {}; export function wallTex() { return _wallTexM.t || (_wallTexM.t = _wallTex()); }
function _wallTex() {
  const S = HI ? 512 : 256, k = S / 512, r = rng(303), P = painter(S, S, '#b9b4aa', 150, 235);
  tone(P, fbmMap(r, 256, 256, 3, 5), S, S, .25, [1, .99, .97]);
  grain(P, r, S, S, 26000 * k * k, ['#9d988e', '#c9c4b8', '#8a857c'], .6, 2, 10);
  // juntas de los paneles y agujeros de cimbra
  for (const [ctx, col, lw] of [[P.g, 'rgba(70,66,60,.55)', 2.5 * k], [P.hg, 'rgb(60,60,60)', 4 * k]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2); ctx.stroke(); }
  for (let y = S / 8; y < S; y += S / 4) for (let x = S / 8; x < S; x += S / 4) { P.g.fillStyle = 'rgba(60,58,54,.6)'; P.g.beginPath(); P.g.arc(x, y, 3 * k, 0, 7); P.g.fill(); P.hg.fillStyle = 'rgb(70,70,70)'; P.hg.beginPath(); P.hg.arc(x, y, 3 * k, 0, 7); P.hg.fill(); }
  // escurrimientos desde arriba y lodo salpicado abajo
  for (let i = 0; i < 26; i++) streak(P, r, r() * S, r.R(0, S * .4), r.R(4, 18) * k, r.R(60, 300) * k, 'rgba(45,40,32,A)', r.R(.12, .35));
  const gr = P.g.createLinearGradient(0, S, 0, S * .78); gr.addColorStop(0, 'rgba(55,45,32,.55)'); gr.addColorStop(1, 'rgba(55,45,32,0)'); P.g.fillStyle = gr; P.g.fillRect(0, S * .78, S, S * .22);
  for (let i = 0; i < 300; i++) { P.g.fillStyle = `rgba(50,40,28,${r.R(.15, .5)})`; P.g.fillRect(r() * S, S - Math.pow(r(), 2.5) * S * .25, r.R(1, 3) * k, r.R(1, 3) * k); }
  for (let i = 0; i < 3; i++) crack(P, r, r() * S, r() * S, r.i(5) + 3, k, 1);
  return P.done(2.2, null);
}
// ---------------------------------------------------------------- azotea: impermeabilizante con charcos secos (4 m por textura)
const _roofTexM = {}; export function roofTex() { return _roofTexM.t || (_roofTexM.t = _roofTex()); }
function _roofTex() {
  const S = HI ? 512 : 256, k = S / 512, r = rng(404), P = painter(S, S, '#5a5550', 130, 235);
  tone(P, fbmMap(r, 256, 256, 3, 5), S, S, .3);
  grain(P, r, S, S, 40000 * k * k, ['#4a4642', '#6e6862', '#3e3a36', '#7a746c'], .7, 2.5, 22);
  for (let i = 0; i < 6; i++) { const x = r() * S, y = r() * S, rad = r.R(30, 90) * k; blotch(P.g, x, y, rad, 'rgba(30,32,28,.45)', 'rgba(30,32,28,0)'); blotch(P.rg, x, y, rad, 'rgba(120,120,120,.7)', 'rgba(120,120,120,0)'); }
  for (let i = 0; i < 4; i++) { const x = r() * S, y = r() * S, w = r.R(80, 200) * k; P.g.fillStyle = 'rgba(150,40,30,.25)'; P.g.fillRect(x, y, w, w * r.R(.4, 1)); } // parches de impermeabilizante rojo
  for (let i = 0; i < 5; i++) crack(P, r, r() * S, r() * S, r.i(6) + 3, 1.2 * k, 1);
  return P.done(2.6, [5, 5]);
}
// ---------------------------------------------------------------- fachadas (14 x 20 m o 16 x 22 m por textura)
const FCOL = { office: ['#b9b2a5', '#a39c91'], apt: ['#d9cfbc', '#c2c7c2'], brick: ['#8a4a32', '#8a4a32'], glass: ['#16202a', '#16202a'] };
const FLAY = { office: { cols: 6, rows: 8, inset: .16 }, glass: { cols: 8, rows: 10, inset: .03 }, apt: { cols: 5, rows: 6, inset: .2, balc: true }, brick: { cols: 4, rows: 6, inset: .22, brick: true } };
const GLASS_GR = (g, S) => { const gr = g.createLinearGradient(0, 0, S * .35, S); gr.addColorStop(0, '#9fb6c9'); gr.addColorStop(.3, '#6d8599'); gr.addColorStop(.6, '#3a4d5d'); gr.addColorStop(1, '#1a232c'); return gr; };
export function facadeTex(type, k) {
  const S = HI ? 1024 : 512, q = S / 1024, r = rng(500 + k * 31 + type.length * 7), L = FLAY[type], P = painter(S, S, FCOL[type][k], 140, 230);
  const cw = S / L.cols, rh = S / L.rows, glassType = type === 'glass';
  // pared: ladrillo, concreto con franjas de losa o muro cortina
  if (L.brick) {
    const bh = 9 * q, bw = 26 * q;
    P.rect(0, 0, S, S, '#5e5650', 70, 245);
    for (let y = 0; y < S; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < S; x += bw) { const c = r.pick(['#8a4a32', '#7a3e2a', '#94523a', '#6e3826', '#9a5a40', '#83442e']); P.rect(x + q, y + q, bw - 2 * q, bh - 2 * q, c, 150 + r.R(-12, 12)); }
  } else if (!glassType) {
    tone(P, fbmMap(r, 256, 256, 3, 5), S, S, .18);
    grain(P, r, S, S, 70000 * q * q, ['rgba(0,0,0,.5)', 'rgba(255,255,255,.35)', 'rgba(90,80,60,.4)'], .25, 2.5, 10);
    for (let row = 0; row < L.rows; row++) P.rect(0, row * rh + rh - 7 * q, S, 7 * q, 'rgba(255,255,255,.10)', 175, 235); // franja de losa
  }
  if (glassType) for (let i = 0; i <= L.cols; i++) P.rect(i * cw - 3 * q, 0, 6 * q, S, '#2a3036', 175, 140);
  for (let row = 0; row < L.rows; row++) {
    if (glassType) P.rect(0, row * rh - 3 * q, S, 6 * q, '#2a3036', 175, 140);
    for (let col = 0; col < L.cols; col++) {
      const x = col * cw + cw * L.inset, y = row * rh + rh * (L.inset + .04), ww = cw * (1 - 2 * L.inset), hh = rh * (1 - 2 * L.inset - .04), v = r();
      const fr = glassType ? 0 : 5 * q;
      if (!glassType) P.rect(x - fr, y - fr, ww + 2 * fr, hh + 2 * fr, type === 'brick' ? '#c8c0b0' : '#8e8a84', 190, 200); // marco
      // vidrio: refleja el cielo; adentro cortinas, persianas, oscuro, roto, tapiado o quemado
      if (glassType) { // muro cortina: un solo reflejo grande del cielo; cada panel apenas cambia de tono; pocos rotos u oscuros
        P.g.fillStyle = GLASS_GR(P.g, S); P.g.fillRect(x, y, ww, hh); P.g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '180,200,215'},${r.R(0, .12).toFixed(3)})`; P.g.fillRect(x, y, ww, hh);
        P.hg.fillStyle = P.gray(70); P.hg.fillRect(x, y, ww, hh); P.rg.fillStyle = P.gray(14); P.rg.fillRect(x, y, ww, hh);
        if (v < .035) { P.rect(x, y, ww, hh, '#07090b', 60, 170); P.g.strokeStyle = 'rgba(200,215,225,.5)'; P.g.lineWidth = q; for (let s = 0; s < 3; s++) { P.g.beginPath(); P.g.moveTo(x + r() * ww, y); P.g.lineTo(x + r() * ww, y + r() * hh); P.g.lineTo(x + r() * ww, y + hh); P.g.stroke(); } }
        else if (v < .07) { P.g.fillStyle = 'rgba(4,5,7,.7)'; P.g.fillRect(x, y, ww, hh); }
        continue;
      }
      const gr = P.g.createLinearGradient(x, y, x + ww * .5, y + hh); gr.addColorStop(0, '#a9bfd2'); gr.addColorStop(.45, '#4a6276'); gr.addColorStop(1, '#141b22');
      P.g.fillStyle = gr; P.g.fillRect(x, y, ww, hh); P.hg.fillStyle = P.gray(70); P.hg.fillRect(x, y, ww, hh); P.rg.fillStyle = P.gray(18); P.rg.fillRect(x, y, ww, hh);
      if (v < .07) { // tapiado con tablas
        for (let t = 0; t < 4; t++) { const ty = y + hh * (t / 4) + 2 * q; P.rect(x - 2 * q, ty, ww + 4 * q, hh / 4 - 4 * q, r.pick(['#7a6044', '#6a5038', '#85694a']), 200, 245); }
      } else if (v < .13) { // quemado: negro y hollín hacia arriba
        P.rect(x, y, ww, hh, '#0a0908', 60, 200);
        const sg = P.g.createLinearGradient(0, y, 0, y - rh * 1.4); sg.addColorStop(0, 'rgba(10,8,6,.85)'); sg.addColorStop(1, 'rgba(10,8,6,0)'); P.g.fillStyle = sg; P.g.beginPath(); P.g.moveTo(x - 4 * q, y); P.g.quadraticCurveTo(x + ww / 2, y - rh * 1.6, x + ww + 4 * q, y); P.g.fill();
      } else if (v < .22) { // roto: oscuro con grietas
        P.rect(x, y, ww, hh, '#0c0e10', 60, 160); P.g.strokeStyle = 'rgba(200,215,225,.6)'; P.g.lineWidth = 1.2 * q;
        for (let s = 0; s < 3; s++) { P.g.beginPath(); P.g.moveTo(x + r() * ww, y); P.g.lineTo(x + r() * ww, y + r() * hh); P.g.lineTo(x + r() * ww, y + hh); P.g.stroke(); }
      } else if (v < .42) { P.g.fillStyle = `rgba(${r.R(170, 230) | 0},${r.R(150, 215) | 0},${r.R(120, 200) | 0},.6)`; P.g.fillRect(x, y, ww * r.R(.3, .55), hh); P.g.fillRect(x + ww * r.R(.6, .8), y, ww, hh); } // cortinas
      else if (v < .55) { P.g.fillStyle = 'rgba(210,205,190,.55)'; for (let b = 0; b < hh * r.R(.3, 1); b += 4 * q) P.g.fillRect(x, y + b, ww, 2 * q); } // persianas
      else if (v < .7) { P.g.fillStyle = 'rgba(5,6,8,.65)'; P.g.fillRect(x, y, ww, hh); } // oscuro
      if (!glassType) {
        P.rect(x - 7 * q, y + hh, ww + 14 * q, 6 * q, '#b4afa6', 215, 210); // repisón
        // escurrimientos sucios debajo del repisón
        for (let s = 0; s < 3; s++) streak(P, r, x + r() * ww, y + hh + 6 * q, r.R(3, 12) * q, r.R(.3, 1.1) * rh, 'rgba(40,34,26,A)', r.R(.2, .5));
        if (r() < .25) streak(P, r, x + r() * ww, y + hh + 6 * q, 5 * q, rh * r.R(.4, .9), 'rgba(120,60,25,A)', .45); // óxido
      }
      if (L.balc && col % 2 === 0) { P.g.fillStyle = 'rgba(50,50,50,.9)'; P.g.fillRect(x - 6 * q, y + hh * .6, ww + 12 * q, 3 * q); for (let b = 0; b < 8; b++) P.rect(x - 6 * q + b * (ww + 12 * q) / 7, y + hh * .6, 2 * q, hh * .4, 'rgba(45,45,45,.9)', 200, 150); }
    }
  }
  // suciedad general: manchas, lluvia escurrida desde arriba, salitre
  if (!glassType) {
    for (let i = 0; i < 70; i++) streak(P, r, r() * S, r() * S * .4, r.R(6, 34) * q, r.R(.2, .8) * S, 'rgba(30,28,24,A)', r.R(.1, .3));
    for (let row = 0; row < L.rows; row++) { const gy = row * rh + rh - 7 * q, gr = P.g.createLinearGradient(0, gy, 0, gy + rh * .5); gr.addColorStop(0, 'rgba(35,32,26,.28)'); gr.addColorStop(1, 'rgba(35,32,26,0)'); P.g.fillStyle = gr; P.g.fillRect(0, gy, S, rh * .5); } // agua que escurre de cada losa
    for (let i = 0; i < 6; i++) blotch(P.g, r() * S, r() * S, r.R(60, 180) * q, 'rgba(25,24,20,.35)', 'rgba(25,24,20,0)');
    for (let i = 0; i < 4; i++) blotch(P.g, r() * S, r() * S, r.R(40, 120) * q, 'rgba(235,232,220,.18)', 'rgba(235,232,220,0)');
  } else for (let i = 0; i < 12; i++) streak(P, r, r() * S, r() * S * .3, r.R(10, 40) * q, r.R(.2, .7) * S, 'rgba(70,66,56,A)', r.R(.1, .25));
  return P.done(L.brick ? 3 : 2.4, null);
}
// ---------------------------------------------------------------- piezas chicas: aire acondicionado, letreros
export function acTex() {
  const c = cv(128, 128), g = c.getContext('2d'); g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#3a3a38'; g.beginPath(); g.arc(80, 64, 34, 0, 7); g.fill(); g.strokeStyle = '#8a8880'; g.lineWidth = 3; for (let i = -30; i <= 30; i += 8) { g.beginPath(); g.moveTo(80 + i, 30); g.lineTo(80 + i, 98); g.stroke(); }
  for (let y = 20; y < 108; y += 6) { g.fillStyle = 'rgba(60,60,58,.5)'; g.fillRect(10, y, 26, 2); }
  const gr = g.createLinearGradient(0, 70, 0, 128); gr.addColorStop(0, 'rgba(110,60,25,0)'); gr.addColorStop(1, 'rgba(110,60,25,.6)'); g.fillStyle = gr; g.fillRect(0, 70, 128, 58);
  return tex(c, true);
}
export const SIGNS = ['FARMACIA', 'ABARROTES', 'LAVANDERÍA', 'PAPELERÍA', 'CAFÉ', 'FERRETERÍA', 'HOTEL', 'CLÍNICA', 'TORTILLERÍA', 'ÓPTICA', 'ZAPATERÍA', 'BANCO'];
// atlas de letreros despintados: 2 columnas x 6 filas
export function signAtlas() {
  const W = 1024, H = 768, c = cv(W, H), g = c.getContext('2d'), r = rng(606), cw = W / 2, ch = H / 6;
  const bgs = [['#7a1e1a', '#f2e6c8'], ['#1d3e6a', '#f0f0e8'], ['#e8dcc0', '#3a2a1a'], ['#2a5a32', '#f2ecd8'], ['#d8b030', '#2a2018'], ['#f0ece2', '#1a4a8a']];
  SIGNS.forEach((t, i) => {
    const x = (i % 2) * cw, y = Math.floor(i / 2) * ch, [bg, fg] = bgs[i % bgs.length];
    g.fillStyle = bg; g.fillRect(x + 4, y + 4, cw - 8, ch - 8); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 6; g.strokeRect(x + 7, y + 7, cw - 14, ch - 14);
    g.fillStyle = fg; g.font = `bold ${ch * .52}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + cw / 2, y + ch / 2 + 2, cw - 40);
    // despintado: rayones, óxido y manchas
    for (let k = 0; k < 260; k++) { g.fillStyle = r() < .5 ? bg : `rgba(${r.R(90, 130) | 0},${r.R(50, 70) | 0},25,${r.R(.2, .6)})`; g.globalAlpha = r.R(.3, .9); g.fillRect(x + r() * cw, y + r() * ch, r.R(2, 14), r.R(1, 5)); }
    g.globalAlpha = 1;
    for (let k = 0; k < 4; k++) { const sx = x + r() * cw, gr = g.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, 'rgba(110,55,20,.5)'); gr.addColorStop(1, 'rgba(110,55,20,0)'); g.fillStyle = gr; g.fillRect(sx, y + ch * .6, r.R(4, 10), ch * .4); }
  });
  return { tex: tex(c, true), cols: 2, rows: 6 };
}
// sombras suaves de contacto: degradado lineal (base de edificios) y redondo (carros, árboles)
export function shadeTex(round) {
  const c = cv(64, 64), g = c.getContext('2d'); let gr;
  if (round) { gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.55, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
  else { gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.4, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
}
// nubes: ruido fractal en alfa (se repite a lo ancho)
export function cloudTex() {
  const W = 512, H = 128, r = rng(707), m = fbmMap(r, W, H, 6, 6), c = cv(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  let lo = 1, hi = 0; for (const v of m) { if (v < lo) lo = v; if (v > hi) hi = v; } // estirar el ruido a 0..1 para que haya cielo despejado y nubes densas
  const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, tY = 1 - y / H, fade = Math.min(1, tY * 6) * (1 - tY * .4), n = (m[i] - lo) / (hi - lo);
    const v = ss(.42, .72, n) * fade, sh = 248 - 70 * ss(.6, .95, n); // panza de la nube más gris
    d[i * 4] = sh; d[i * 4 + 1] = sh + 2; d[i * 4 + 2] = sh + 6; d[i * 4 + 3] = v * 245; }
  g.putImageData(img, 0, 0); const t = tex(c, true); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
