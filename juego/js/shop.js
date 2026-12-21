// Tienda: Viales (la moneda del juego: viales de antídoto), ropa, ballesta, perro compañero y suministros.
// Fase 1: los Viales solo se ganan jugando. Los paquetes con dinero real se muestran como "muy pronto".
// Nada es al azar: cada cosa dice qué es y cuánto cuesta.

export const SHOP = { v: 0, own: new Set(['mateo']), fit: 'mateo', day: 0, st: 0, k25: 0, dog: null };
export const VIAL = '<svg class="vial" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2.5h6M10 2.5v4.2L5.6 18.4A2.2 2.2 0 0 0 7.6 21.5h8.8a2.2 2.2 0 0 0 2-3.1L14 6.7V2.5"/><path class="liq" d="M7.4 15h9.2l1.4 3.6a1.6 1.6 0 0 1-1.5 2.1H7.5A1.6 1.6 0 0 1 6 18.6z"/></svg>';

// paquetes con dinero (fase 2)
export const PACKS = [
  { n: 500, mxn: 19 }, { n: 1200, mxn: 39, tag: '+20%' }, { n: 2800, mxn: 79, tag: '+40%' },
  { n: 6500, mxn: 159, tag: 'POPULAR' }, { n: 15000, mxn: 329, tag: 'MEJOR VALOR' },
];
const STARTER = { name: 'Paquete de inicio', mxn: 29, what: '800 Viales + ropa de leñador + 10 virotes. Solo una vez.' };

// catálogo. once: se compra una sola vez; need: requiere tener otra cosa
export const ITEMS = [
  { id: 'mateo', tab: 'ropa', name: 'Ropa de siempre', desc: 'La chamarra con la que empezó todo.', price: 0, once: true, fit: true },
  { id: 'lenador', tab: 'ropa', name: 'Leñador', desc: 'Camisa a cuadros, gorra y guantes.', price: 500, once: true, fit: true },
  { id: 'moto', tab: 'ropa', name: 'Motociclista', desc: 'Chamarra negra y lentes oscuros.', price: 700, once: true, fit: true },
  { id: 'policia', tab: 'ropa', name: 'Policía', desc: 'Uniforme azul, chaleco y gorra.', price: 900, once: true, fit: true },
  { id: 'bombero', tab: 'ropa', name: 'Bombero', desc: 'Traje de bombero y casco rojo.', price: 900, once: true, fit: true },
  { id: 'militar', tab: 'ropa', name: 'Militar', desc: 'Uniforme verde olivo, chaleco, casco y mochila.', price: 1200, once: true, fit: true },
  { id: 'crossbow', tab: 'armas', name: 'Ballesta', desc: 'Casi no hace ruido: los zombies no te oyen. Un virote a la cabeza basta. Trae 10 virotes.', price: 1500, once: true },
  { id: 'bolts', tab: 'armas', name: '10 virotes', desc: 'Flechas para la ballesta.', price: 120, need: 'crossbow' },
  { id: 'dog', tab: 'perro', name: 'Perro compañero', desc: 'Te sigue a todos lados, ladra cuando hay infectados cerca y muerde a los que se te acercan. No muere: si lo lastiman, se repone.', price: 2500, once: true },
  { id: 'ammo', tab: 'sumi', name: 'Caja de munición', desc: 'Balas para todas las armas que tienes.', price: 150 },
  { id: 'meds', tab: 'sumi', name: '3 botiquines', desc: 'Para curarte cuando más lo necesitas.', price: 120 },
  { id: 'food', tab: 'sumi', name: 'Despensa', desc: '5 latas y 5 botellas de agua.', price: 100 },
  { id: 'mats', tab: 'sumi', name: 'Materiales', desc: 'Chatarra, tornillos, cinta, alambre, cobre y tela para construir.', price: 200 },
];
const TABS = [['viales', 'Viales'], ['ropa', 'Ropa'], ['armas', 'Armas'], ['perro', 'Compañero'], ['sumi', 'Suministros']];
const EARN = [['Entrar cada día', '50, y +10 por cada día seguido (hasta 120)'], ['Rescatar a un sobreviviente', '40'], ['Aguantar una horda en la zona segura', '75'], ['Cada 25 zombies eliminados', '10']];

// ---------------------------------------------------------------- Viales
let H = null; // { apply(item) -> texto, toast(msg,s), gain(n, why), save(), thumb(id) -> Promise<dataURL|null>, closed() }
export function initShop(h) { H = h; wire(); }
function add(n, why) { if (n <= 0) return; SHOP.v += n; H?.gain?.(n, why); paintBal(); }
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
// regalo diario (y el de bienvenida la primera vez)
export function daily() {
  const t = today(); if (t <= SHOP.day) return;
  const first = SHOP.day === 0;
  SHOP.st = SHOP.day === t - 1 ? SHOP.st + 1 : 1; SHOP.day = t;
  const n = Math.min(120, 50 + 10 * (SHOP.st - 1));
  if (first) add(300 + n, 'Regalo de bienvenida');
  else add(n, SHOP.st > 1 ? `Regalo del día · ${SHOP.st} días seguidos` : 'Regalo del día');
}
export function reward(kind) {
  if (kind === 'rescue') add(40, 'Rescataste a un sobreviviente');
  else if (kind === 'horde') add(75, 'Aguantaste la horda');
}
export function kills(k) { const n = Math.floor(k / 25); if (n > SHOP.k25) { const d = n - SHOP.k25; SHOP.k25 = n; add(10 * d, `${n * 25} zombies eliminados`); } }
export function serialize() { return { v: SHOP.v, own: [...SHOP.own], fit: SHOP.fit, day: SHOP.day, st: SHOP.st, k25: SHOP.k25, dog: SHOP.dog }; }
export function load(d, killsNow = 0) {
  SHOP.v = d?.v || 0; SHOP.own = new Set(['mateo', ...(d?.own || []).filter(k => ITEMS.some(i => i.id === k && i.once))]);
  SHOP.fit = d?.fit && SHOP.own.has(d.fit) ? d.fit : 'mateo'; SHOP.day = d?.day || 0; SHOP.st = d?.st || 0;
  SHOP.k25 = d ? d.k25 || 0 : Math.floor(killsNow / 25); SHOP.dog = SHOP.own.has('dog') ? d?.dog || { hp: 100 } : null;
}

// ---------------------------------------------------------------- pantalla
const $ = id => document.getElementById(id);
let tab = 'viales', armed = null, armT = 0;
const fmt = n => n.toLocaleString('es-MX');
function paintBal() { const t = fmt(SHOP.v); if ($('shopBal')) $('shopBal').textContent = t; if ($('bShopN')) $('bShopN').textContent = t; }
export const isOpen = () => !$('sShop').classList.contains('hide');
export function openShop(t) {
  if (t) tab = t; armed = null; paint(); $('sShop').classList.remove('hide');
  requestAnimationFrame(() => $('shopTabs').querySelector('.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
}
export function closeShop() { $('sShop').classList.add('hide'); armed = null; H?.closed?.(); }
function stateOf(it) {
  if (it.need && !SHOP.own.has(it.need)) return { txt: 'Necesitas la ballesta', off: true };
  if (it.fit && SHOP.own.has(it.id)) return SHOP.fit === it.id ? { txt: 'Puesta', off: true, on: true } : { txt: 'Ponerme', act: 'wear' };
  if (it.once && SHOP.own.has(it.id)) return { txt: 'Ya lo tienes', off: true, on: true };
  if (SHOP.v < it.price) return { txt: `Te faltan ${fmt(it.price - SHOP.v)}`, off: true, short: true };
  return { txt: fmt(it.price), act: 'buy', price: true };
}
function paint() {
  paintBal();
  $('shopTabs').querySelectorAll('button').forEach(b => { const on = b.dataset.t === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  const box = $('shopBody');
  if (tab === 'viales') {
    box.innerHTML = `<div class="vhero">${VIAL}<div><b>${fmt(SHOP.v)}</b><small>Viales de antídoto</small></div></div>
      <h3>CÓMO GANAR VIALES</h3><ul class="earn">${EARN.map(([a, b]) => `<li><span>${a}</span><b>${VIAL}${b}</b></li>`).join('')}</ul>
      <h3>PAQUETES</h3><div class="packs">${PACKS.map(p => `<div class="pack"><i>${p.tag || ''}</i>${VIAL}<b>${fmt(p.n)}</b><small>$${p.mxn} MXN</small></div>`).join('')}
      <div class="pack wide"><i>UNA VEZ</i><b>${STARTER.name}</b><small>${STARTER.what} · $${STARTER.mxn} MXN</small></div></div>
      <p class="small soon">Muy pronto se podrán comprar paquetes. Por ahora todo se gana jugando, y nada de la tienda es al azar: siempre sabes qué te llevas.</p>`;
    return;
  }
  const list = ITEMS.filter(i => i.tab === tab);
  box.innerHTML = `<div class="sgrid">${list.map(it => { const s = stateOf(it); return `<div class="sitem${s.on ? ' own' : ''}" data-id="${it.id}">
    <div class="thumb" data-th="${it.id}">${ICON[it.id] || ''}</div>
    <div class="sinfo"><b>${it.name}</b><small>${it.desc}</small></div>
    <button class="buy${s.price ? ' price' : ''}${s.short ? ' short' : ''}" data-act="${s.act || ''}" ${s.off ? 'disabled' : ''}>${s.price ? VIAL : ''}<span>${s.txt}</span></button></div>`; }).join('')}</div>`;
  // imágenes de la ropa, la ballesta y el perro: se dibujan con el mismo motor del juego
  for (const el of box.querySelectorAll('[data-th]')) { const id = el.dataset.th; if (ICON[id]) continue; H?.thumb?.(id).then(u => { if (u && el.isConnected) { el.style.backgroundImage = `url(${u})`; el.classList.add('ready'); } }); }
}
const ICON = {
  bolts: '<svg viewBox="0 0 48 48"><path d="M10 38L36 12M14 40L40 14M8 34L34 8"/><path d="M32 8h4v4M36 12h4v4M30 6l4-2"/><path d="M8 34l-2 6 6-2M10 38l-2 6 6-2"/></svg>',
  ammo: '<svg viewBox="0 0 48 48"><rect x="8" y="18" width="32" height="20" rx="3"/><path d="M8 24h32M20 18v-6h8v6"/><path d="M16 30h4M28 30h4"/></svg>',
  meds: '<svg viewBox="0 0 48 48"><rect x="8" y="14" width="32" height="24" rx="4"/><path d="M18 14v-4h12v4M24 20v12M18 26h12"/></svg>',
  food: '<svg viewBox="0 0 48 48"><rect x="9" y="20" width="14" height="18" rx="2"/><path d="M9 25h14M9 33h14"/><path d="M30 14h6v4l2 4v16h-10V22l2-4z"/></svg>',
  mats: '<svg viewBox="0 0 48 48"><circle cx="17" cy="30" r="7"/><circle cx="17" cy="30" r="2.5"/><path d="M28 12l8 8-12 12-8-8zM32 34h8M36 30v8"/></svg>',
};
function act(id, kind, btn) {
  const it = ITEMS.find(i => i.id === id); if (!it) return;
  if (kind === 'wear') { SHOP.fit = id; H.apply(it); paint(); H.save(); return; }
  if (kind !== 'buy') return;
  // dos toques: el primero pide confirmar (así no se compra nada por accidente)
  if (armed !== id) { armed = id; armT = performance.now(); btn.classList.add('arm'); btn.querySelector('span').textContent = '¿Comprar?'; clearTimeout(act.t); act.t = setTimeout(() => { if (armed === id) { armed = null; paint(); } }, 3000); return; }
  armed = null; if (performance.now() - armT < 250 || SHOP.v < it.price) return;
  SHOP.v -= it.price; if (it.once) SHOP.own.add(id); if (it.fit) SHOP.fit = id;
  const msg = H.apply(it); H.toast(msg || `Compraste: ${it.name}`, 3.6); paint(); H.save();
  const card = $('shopBody').querySelector(`[data-id="${id}"]`); card?.classList.add('bought'); setTimeout(() => card?.classList.remove('bought'), 600);
}
function wire() {
  $('shopTabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}">${n}</button>`).join('');
  $('shopTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.t === tab) return; tab = b.dataset.t; armed = null; paint(); $('shopBody').scrollTop = 0; });
  $('shopBody').addEventListener('click', e => { const b = e.target.closest('button.buy'); if (!b || b.disabled) return; act(b.closest('.sitem').dataset.id, b.dataset.act, b); });
  $('bShopClose').addEventListener('click', closeShop);
  $('sShop').addEventListener('click', e => { if (e.target === $('sShop')) closeShop(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && isOpen()) { e.stopImmediatePropagation(); closeShop(); } }, true);
}
