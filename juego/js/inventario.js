// Pantallas de lo que llevas: las armas (arriba a la derecha) y el inventario.
// Aquí solo se dibuja; lo que pasa al tocar algo lo decide main.js con las funciones que recibe.
import { IC, ICA } from './iconos.js';

const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const mm = n => n[0] + n.slice(1).toLowerCase();

// ---------------------------------------------------------------- armas, arriba a la derecha: dos largas, una corta, una de golpe y la mano
export function armas(caja, api) {
  const HUECO = ['Arma larga', 'Arma larga', 'Pistola', 'Arma de golpe', 'Manos libres'], bs = HUECO.map((n, i) => { const b = el('div', 'ar ar' + i); b.setAttribute('role', 'button'); caja.append(b); return b; }); const era = [];
  caja.addEventListener('pointerdown', e => { const b = e.target.closest('.ar'); if (!b) return; e.preventDefault(); b.classList.add('down'); api.toca(b.dataset.k || null); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) caja.addEventListener(ev, () => bs.forEach(b => b.classList.remove('down')));
  return () => api.lista().forEach((a, i) => {
    const b = bs[i], t = a ? `${a.k}|${a.mag}|${a.res}|${a.dur < 25}|${a.en}` : ''; if (era[i] === t) return; const nueva = era[i]?.split('|')[0] !== (a?.k || ''); era[i] = t;
    if (nueva) { b.dataset.k = a?.k || ''; b.innerHTML = a ? ICA[a.k] + (a.melee ? '' : '<em></em>') : ''; b.setAttribute('aria-label', a ? a.n : HUECO[i] + ': vacío'); }
    if (a && !a.melee) { const m = b.querySelector('em'); m.innerHTML = `${a.mag}<small>/${a.res}</small>`; m.classList.toggle('cero', !a.mag && !a.res); }
    b.classList.toggle('on', !!a?.en); b.classList.toggle('vacio', !a); b.classList.toggle('mal', !!a && a.dur < 25);
  });
}

// ---------------------------------------------------------------- inventario
export function pantalla(caja, api) {
  let sel = null, E = null; // sel: { t: 'arma' | 'cosa', k, lado: 'yo' | 'otra' }
  const $ = q => caja.querySelector(q);
  const celda = (o, lado, t) => {
    const on = sel && sel.k === o.k && sel.lado === lado && sel.t === t, b = el('button', (t === 'arma' ? 'ca arma' : 'ca') + (on ? ' on' : '') + (o.en && lado === 'yo' ? ' en' : '') + (t === 'arma' && o.dur < 25 ? ' mal' : ''));
    b.type = 'button'; b.dataset.k = o.k; b.dataset.l = lado; b.dataset.t = t; b.setAttribute('aria-pressed', on);
    b.innerHTML = t === 'arma' ? `${ICA[o.k]}<span>${mm(o.n)}</span>${o.k === 'mano' ? '' : `<i style="--p:${o.dur}%"></i>`}` : `${IC[o.k]}<span>${o.nom}</span><b>${o.n}</b>`;
    return b;
  };
  function pinta(abre) {
    if (abre) sel = null; E = api.estado(); const { armas: A, cosas: C, otras: O } = E;
    if (sel) { const l = sel.lado === 'yo' ? (sel.t === 'arma' ? [...A, { k: 'mano' }] : C) : sel.t === 'arma' ? O.armas : O.cosas; if (!l.some(x => x.k === sel.k)) sel = null; }
    const lleno = E.peso >= E.cap - .05; $('.ipeso').innerHTML = `<b>${Math.floor(E.peso)}</b> de ${E.cap}`; $('.ibar i').style.transform = `scaleX(${Math.min(1, E.peso / E.cap)})`; $('.ibar').classList.toggle('lleno', lleno);
    const foco = document.activeElement?.closest?.('#sInv .ca'), fk = foco && [foco.dataset.k, foco.dataset.l, foco.dataset.t].join();
    $('.iarmas').replaceChildren(...A.map(a => celda(a, 'yo', 'arma')), celda({ k: 'mano', n: 'MANO', en: E.mano, dur: 100 }, 'yo', 'arma'));
    $('.icosas').replaceChildren(...C.map(c => celda(c, 'yo', 'cosa'))); $('.ivacia').hidden = !!C.length;
    $('.ibalas').innerHTML = [...E.balas, ...(E.lena ? [['leña', `${E.lena}/${E.lenaMax}`]] : [])].map(([n, v]) => `<span><b>${v}</b> <span>${n}</span></span>`).join('');
    $('.otit').textContent = E.ref ? 'BODEGA DEL REFUGIO' : 'EN EL SUELO'; $('.oarmas').replaceChildren(...O.armas.map(a => celda(a, 'otra', 'arma'))); $('.ocosas').replaceChildren(...O.cosas.map(c => celda(c, 'otra', 'cosa')));
    const v = $('.ovacia'); v.hidden = !!(O.armas.length || O.cosas.length); v.textContent = E.ref ? 'La bodega está vacía.' : 'Lo que dejes aquí se queda en este lugar. Puedes volver por ello.';
    $('.iref').hidden = !E.ref; accion();
    if (fk) [...caja.querySelectorAll('.ca')].find(b => [b.dataset.k, b.dataset.l, b.dataset.t].join() === fk)?.focus({ preventScroll: true });
  }
  const bot = (txt, f, sec, off) => { const b = el('button', 'ib2' + (sec ? ' sec' : '')); b.type = 'button'; b.textContent = txt; b.disabled = !!off; b.addEventListener('click', () => { f(); if (!caja.classList.contains('hide')) pinta(); }); return b; };
  // abajo: qué es lo que tocaste y qué puedes hacer con eso
  function accion() {
    const t = $('.iq'), a = $('.iac'); a.replaceChildren(); if (!sel) { t.innerHTML = '<span>Toca algo para usarlo, dejarlo o llevarlo.</span>'; return; }
    const { k, lado } = sel, yo = lado === 'yo', ref = E.ref, suena = f => () => { const r = f(); if (r !== 0) api.suena(); };
    if (sel.t === 'arma') {
      const o = (yo ? E.armas : E.otras.armas).find(x => x.k === k); if (k === 'mano') { t.innerHTML = '<b>Manos libres</b><span>No cargas arma. Si te atacan, pegas con el puño.</span>'; if (!E.mano) a.append(bot('GUARDAR EL ARMA', () => api.empunar('mano'))); return; }
      t.innerHTML = `<b>${mm(o.n)}</b><span>${o.melee ? '' : `<span>${o.mag} en el arma, ${o.res} de reserva</span> · `}<span>estado ${o.dur}%</span></span>`;
      if (yo) { if (!o.en) a.append(bot('USAR', () => api.empunar(k))); if (o.dur < 100) a.append(bot(E.kit ? `REPARAR (${E.kit})` : 'REPARAR: SIN KIT', () => api.reparar(k), true, !E.kit)); a.append(bot(ref ? 'GUARDAR' : 'DEJAR', suena(() => api.dejarArma(k)), true)); }
      else { const s = api.sale(k); a.append(bot(s ? `CAMBIAR POR ${s}` : 'LLEVAR', suena(() => api.llevarArma(k)))); }
      return;
    }
    const o = (yo ? E.cosas : E.otras.cosas).find(x => x.k === k); t.innerHTML = `<b>${o.nom}</b><span>${o.n === 1 ? `pesa ${o.peso}` : `pesa ${o.peso} cada uno · ${Math.round(o.n * o.peso * 10) / 10} en total`}</span>`;
    if (yo) { if (api.usa(k)) a.append(bot(api.usa(k).toUpperCase(), () => api.usar(k))); a.append(bot(ref ? 'GUARDAR 1' : 'DEJAR 1', suena(() => api.dejar(k, 1)), true)); if (o.n > 1) a.append(bot(ref ? 'GUARDAR TODO' : 'DEJAR TODO', suena(() => api.dejar(k, o.n)), true)); }
    else { const c = Math.min(o.n, api.cabe(k)); if (!c) { a.append(bot('NO CABE: DEJA ALGO PRIMERO', () => {}, true, true)); return; } a.append(bot('LLEVAR 1', suena(() => api.llevar(k, 1)))); if (o.n > 1) a.append(bot(c === o.n ? 'LLEVAR TODO' : `LLEVAR ${c}`, suena(() => api.llevar(k, c)), true)); }
  }
  caja.addEventListener('click', e => {
    const c = e.target.closest('.ca'); if (c) { const s = { t: c.dataset.t, k: c.dataset.k, lado: c.dataset.l }; sel = sel && sel.k === s.k && sel.lado === s.lado && sel.t === s.t ? null : s; for (const b of caja.querySelectorAll('.ca')) { const on = !!sel && b.dataset.k === sel.k && b.dataset.l === sel.lado && b.dataset.t === sel.t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } accion(); return; }
    if (e.target.closest('.ix') || e.target === caja) return api.cerrar();
    if (e.target.closest('#bBasico')) { if (api.basico()) api.suena(); pinta(); } if (e.target.closest('#bGuardaTodo')) { if (E.cosas.length) api.suena(); api.guardaTodo(); pinta(); }
  });
  return { pinta, dePausa: false };
}
