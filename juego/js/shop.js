// Tienda: Viales (la moneda del juego: viales de antídoto), ropa, ballesta, perro compañero y suministros.
// Fase 1: los Viales solo se ganan jugando. Los paquetes con dinero real se muestran como "muy pronto".
// Nada es al azar: cada cosa dice qué es y cuánto cuesta.

export const SHOP = { v: 0, own: new Set(['mateo', 'skin0', 'criollo']), fit: 'mateo', skin: 'skin0', breed: 'criollo', acc: new Set(), day: 0, st: 0, k25: 0, dog: null, rev: 0, xp2: 0, tm: null };
export const VIAL = '<svg class="vial" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2.5h6M10 2.5v4.2L5.6 18.4A2.2 2.2 0 0 0 7.6 21.5h8.8a2.2 2.2 0 0 0 2-3.1L14 6.7V2.5"/><path class="liq" d="M7.4 15h9.2l1.4 3.6a1.6 1.6 0 0 1-1.5 2.1H7.5A1.6 1.6 0 0 1 6 18.6z"/></svg>';

// paquetes con dinero (fase 2)
export const PACKS = [
  { n: 500, mxn: 19 }, { n: 1200, mxn: 39, tag: '+20%' }, { n: 2800, mxn: 79, tag: '+40%' },
  { n: 6500, mxn: 159, tag: 'POPULAR' }, { n: 15000, mxn: 329, tag: 'MEJOR VALOR' },
];
const STARTER = { name: 'Paquete de inicio', mxn: 29, what: '800 Viales + ropa de leñador + 10 flechas. Solo una vez.' };

// catálogo
// once: se compra una vez · sel: se elige entre varias (ropa, pintura de armas, raza) · acc: accesorio que se pone y se quita
// need: requiere tener otra cosa · lo demás se puede comprar las veces que quieras
const I = (id, tab, name, desc, price, o = {}) => ({ id, tab, name, desc, price, ...o });
const FIT = { once: true, sel: 'fit' }, ACC = { once: true, acc: true }, SKIN = { once: true, sel: 'skin' }, BREED = { once: true, sel: 'breed', need: 'dog' }, ONCE = { once: true };
export const ITEMS = [
  // ---- ropa (solo se ve, no da ventaja)
  I('mateo', 'ropa', 'Ropa de siempre', 'La chamarra con la que empezó todo.', 0, FIT),
  I('lenador', 'ropa', 'Leñador', 'Camisa a cuadros, gorra y guantes.', 500, FIT),
  I('granjero', 'ropa', 'Granjero', 'Camisa verde a cuadros y pantalón de trabajo.', 500, FIT),
  I('harapos', 'ropa', 'Sobreviviente', 'Ropa gastada de quien lleva meses afuera.', 500, FIT),
  I('deportivo', 'ropa', 'Deportivo', 'Sudadera roja y pants.', 600, FIT),
  I('estudiante', 'ropa', 'Estudiante', 'Sudadera azul y mochila.', 600, FIT),
  I('moto', 'ropa', 'Motociclista', 'Chamarra negra y lentes oscuros.', 700, FIT),
  I('mecanico', 'ropa', 'Mecánico', 'Overol azul y gorra.', 700, FIT),
  I('vaquero', 'ropa', 'Vaquero', 'Camisa de mezclilla, botas café y gorra.', 800, FIT),
  I('doctor', 'ropa', 'Doctor', 'Bata blanca y uniforme azul.', 900, FIT),
  I('policia', 'ropa', 'Policía', 'Uniforme azul, chaleco y gorra.', 900, FIT),
  I('bombero', 'ropa', 'Bombero', 'Traje de bombero y casco rojo.', 900, FIT),
  I('quimico', 'ropa', 'Traje químico', 'Traje amarillo, casco, lentes y guantes.', 1100, FIT),
  I('militar', 'ropa', 'Militar', 'Uniforme verde olivo, chaleco, casco y mochila.', 1200, FIT),
  I('acc_cap', 'ropa', 'Gorra', 'Se pone encima de cualquier ropa.', 150, ACC),
  I('acc_glasses', 'ropa', 'Lentes oscuros', 'Se ponen con cualquier ropa.', 150, ACC),
  I('acc_helmet', 'ropa', 'Casco', 'Casco táctico para cualquier ropa.', 250, ACC),
  I('acc_vest', 'ropa', 'Chaleco táctico', 'Chaleco encima de cualquier ropa.', 300, ACC),
  // ---- armas
  I('revolver', 'armas', 'Revólver', 'Seis tiros que pegan fuerte. Usa balas de pistola.', 900, ONCE),
  I('bow', 'armas', 'Arco', 'Silencioso y rápido de recargar. Usa flechas. Trae 10.', 1000, ONCE),
  I('crossbow', 'armas', 'Ballesta', 'Casi no hace ruido y un tiro a la cabeza basta. Usa flechas. Trae 10.', 1500, ONCE),
  I('sniper', 'armas', 'Rifle de francotirador', 'Muy preciso y de lejos, pero hace mucho ruido. 5 tiros, usa balas de rifle.', 2200, ONCE),
  I('axe', 'armas', 'Hacha', 'Golpea fuerte y tala los árboles en la mitad del tiempo.', 700, ONCE),
  I('bat', 'armas', 'Bate con clavos', 'Golpes rápidos cuerpo a cuerpo.', 500, ONCE),
  I('bolts', 'armas', '10 flechas', 'Para el arco y la ballesta.', 120),
  I('scope', 'armas', 'Mira telescópica', 'Para el rifle y el francotirador: acerca más la vista y es más precisa al apuntar.', 600, ONCE),
  I('silencer', 'armas', 'Silenciador', 'Para la pistola: casi no hace ruido ni destello.', 700, ONCE),
  I('skin0', 'armas', 'Pintura original', 'Tus armas como vienen.', 0, SKIN),
  I('skin1', 'armas', 'Pintura camuflaje', 'Verde militar para todas tus armas.', 300, SKIN),
  I('skin2', 'armas', 'Pintura negro mate', 'Todas tus armas en negro.', 300, SKIN),
  I('skin3', 'armas', 'Pintura desierto', 'Color arena para todas tus armas.', 300, SKIN),
  I('skin4', 'armas', 'Pintura cromada', 'Metal brillante para todas tus armas.', 500, SKIN),
  // ---- perro
  I('dog', 'perro', 'Perro compañero', 'Te sigue, ladra cuando hay infectados cerca y muerde a los que se acercan. No muere: si lo lastiman, se repone.', 2500, ONCE),
  I('criollo', 'perro', 'Raza: callejero', 'Tu perro de siempre, fiel y valiente.', 0, BREED),
  I('pastor', 'perro', 'Raza: pastor alemán', 'Grande y de orejas paradas.', 800, BREED),
  I('husky', 'perro', 'Raza: husky', 'Gris y blanco, de cola esponjada.', 800, BREED),
  I('xolo', 'perro', 'Raza: xoloitzcuintle', 'El perro mexicano: delgado, oscuro y sin pelo.', 1000, BREED),
  I('d_vest', 'perro', 'Chaleco para el perro', 'Muerde más fuerte y no lo avientan.', 700, { once: true, need: 'dog' }),
  I('d_nose', 'perro', 'Olfato entrenado', 'Te marca en el minimapa los lugares sin revisar que están cerca.', 900, { once: true, need: 'dog' }),
  I('d_bags', 'perro', 'Alforjas', 'El perro carga cosas por ti: +20 de espacio en la mochila.', 600, { once: true, need: 'dog' }),
  // ---- base
  I('garden', 'base', 'Huerto', 'En la plaza crecen verduras: una comida cada 8 horas (hasta 4).', 900, ONCE),
  I('bigtank', 'base', 'Tinaco grande', 'Junta el doble de agua y guarda hasta 10 botellas. Si no tienes tinaco, lo trae.', 700, ONCE),
  I('flags', 'base', 'Banderas', 'Banderas de colores alrededor de la plaza.', 200, ONCE),
  I('sofas', 'base', 'Sala junto a la fogata', 'Sillones y una mesa para descansar.', 300, ONCE),
  I('strings', 'base', 'Luces de colores', 'Series de foquitos que se prenden de noche.', 350, ONCE),
  // ---- vehículos
  I('p_red', 'carros', 'Pintura roja', 'Pinta el carro en el que vas (o el último que manejaste).', 80),
  I('p_black', 'carros', 'Pintura negro mate', 'Pinta el carro en el que vas (o el último que manejaste).', 80),
  I('p_army', 'carros', 'Pintura verde militar', 'Pinta el carro en el que vas (o el último que manejaste).', 80),
  I('p_blue', 'carros', 'Pintura azul', 'Pinta el carro en el que vas (o el último que manejaste).', 80),
  I('fuel', 'carros', 'Bidón de gasolina', 'Llena la mitad del tanque del carro en el que vas (o el último que manejaste).', 60),
  I('engine', 'carros', 'Kit de motor', 'Deja el motor como nuevo.', 120),
  // ---- comodidad
  I('bag1', 'comodo', 'Mochila mediana', 'Más espacio: cargas 55 en vez de 30. También se fabrica en la mesa de trabajo.', 400, ONCE),
  I('bag2', 'comodo', 'Mochila grande', 'Cargas 85.', 900, ONCE),
  I('revive', 'comodo', 'Segunda oportunidad', 'Si mueres, te levantas ahí mismo sin perder tu mochila.', 300),
  I('kit', 'comodo', 'Kit de reparación', 'Deja un arma como nueva. También se fabrica en la mesa de trabajo.', 100),
  I('lamp', 'comodo', 'Linterna potente', 'Alumbra el doble de lejos y más ancho de noche.', 350, ONCE),
  I('xp2', 'comodo', 'Doble experiencia', 'Tus habilidades suben el doble de rápido durante un día del juego.', 250),
  I('treasure', 'comodo', 'Mapa del tesoro', 'Marca en el mapa un escondite lleno de cosas, lejos de aquí.', 200),
  // ---- suministros
  I('ammo', 'sumi', 'Caja de munición', 'Balas para todas las armas que tienes.', 150),
  I('meds', 'sumi', '3 botiquines', 'Para curarte cuando más lo necesitas.', 120),
  I('food', 'sumi', 'Despensa', '5 latas y 5 botellas de agua.', 100),
  I('mats', 'sumi', 'Materiales', 'Chatarra, tornillos, cinta, alambre, cobre y tela para construir.', 200),
];
const TABS = [['viales', 'Viales'], ['ropa', 'Ropa'], ['armas', 'Armas'], ['perro', 'Perro'], ['base', 'Base'], ['carros', 'Carros'], ['comodo', 'Comodidad'], ['sumi', 'Suministros']];
const EARN = [['Entrar cada día', '50, y +10 por cada día seguido (hasta 120)'], ['Rescatar a un sobreviviente', '40'], ['Aguantar una horda en la zona segura', '75'], ['Cada 25 zombies eliminados', '10']];
const NEED = { dog: 'Necesitas el perro', crossbow: 'Necesitas la ballesta' };
export const has = id => SHOP.own.has(id);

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
export function give(n, why) { add(n, why); } // recompensa de misiones
export function kills(k) { const n = Math.floor(k / 25); if (n > SHOP.k25) { const d = n - SHOP.k25; SHOP.k25 = n; add(10 * d, `${n * 25} zombies eliminados`); } }
export function serialize() { return { v: SHOP.v, own: [...SHOP.own], fit: SHOP.fit, skin: SHOP.skin, breed: SHOP.breed, acc: [...SHOP.acc], day: SHOP.day, st: SHOP.st, k25: SHOP.k25, dog: SHOP.dog, rev: SHOP.rev, xp2: SHOP.xp2, tm: SHOP.tm }; }
export function load(d, killsNow = 0) {
  const ok = k => ITEMS.some(i => i.id === k && i.once);
  SHOP.v = d?.v || 0; SHOP.own = new Set(['mateo', 'skin0', 'criollo', ...(d?.own || []).filter(ok)]);
  const pickSel = (k, def) => d?.[k] && SHOP.own.has(d[k]) ? d[k] : def;
  SHOP.fit = pickSel('fit', 'mateo'); SHOP.skin = pickSel('skin', 'skin0'); SHOP.breed = pickSel('breed', 'criollo');
  SHOP.acc = new Set((d?.acc || []).filter(k => SHOP.own.has(k)));
  SHOP.day = d?.day || 0; SHOP.st = d?.st || 0; SHOP.k25 = d ? d.k25 || 0 : Math.floor(killsNow / 25);
  SHOP.dog = SHOP.own.has('dog') ? d?.dog || { hp: 100 } : null; SHOP.rev = d?.rev || 0; SHOP.xp2 = d?.xp2 || 0; SHOP.tm = d?.tm || null;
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
  if (it.need && !SHOP.own.has(it.need)) return { txt: NEED[it.need] || 'Te falta algo', off: true };
  const own = SHOP.own.has(it.id);
  if (it.sel && own) return SHOP[it.sel] === it.id ? { txt: it.sel === 'breed' ? 'Elegida' : 'Puesta', off: true, on: true } : { txt: it.sel === 'breed' ? 'Elegir' : 'Ponerme', act: 'wear' };
  if (it.acc && own) return SHOP.acc.has(it.id) ? { txt: 'Quitarme', act: 'wear', on: true } : { txt: 'Ponerme', act: 'wear' };
  if (it.once && own) return { txt: 'Ya lo tienes', off: true, on: true };
  if (it.id === 'bag1' && SHOP.own.has('bag2')) return { txt: 'Ya tienes la grande', off: true, on: true };
  const extra = it.id === 'revive' && SHOP.rev ? ` · tienes ${SHOP.rev}` : '';
  if (SHOP.v < it.price) return { txt: `Te faltan ${fmt(it.price - SHOP.v)}${extra}`, off: true, short: true };
  return { txt: fmt(it.price) + extra, act: 'buy', price: true };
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
const sw = (a, b) => `<svg viewBox="0 0 48 48"><rect x="8" y="14" width="32" height="20" rx="4" style="fill:${a};stroke:none"/><rect x="8" y="26" width="32" height="8" rx="2" style="fill:${b};stroke:none"/><path d="M12 14l6-6h12l6 6"/></svg>`;
const car = c => `<svg viewBox="0 0 48 48"><path d="M6 30v-6l5-8h22l7 8h2v6z" style="fill:${c};stroke:#d9d2c4"/><circle cx="14" cy="32" r="4"/><circle cx="35" cy="32" r="4"/><path d="M14 16v8M26 16v8"/></svg>`;
const ICON = {
  skin0: sw('#2a2b2d', '#5a3a22'), skin1: sw('#3e4a2e', '#5a5a3a'), skin2: sw('#121214', '#1d1d1f'), skin3: sw('#b09a6a', '#8a7450'), skin4: sw('#c8ccd0', '#7a7e82'),
  p_red: car('#8a1a14'), p_black: car('#141416'), p_army: car('#4b5236'), p_blue: car('#1f3a66'),
  fuel: '<svg viewBox="0 0 48 48"><path d="M12 14h18l6 6v20H12z"/><path d="M18 14v-4h8v4M18 26h12M24 20v12"/></svg>',
  engine: '<svg viewBox="0 0 48 48"><rect x="10" y="16" width="26" height="18" rx="2"/><path d="M16 16v-5h8v5M36 21h4v8h-4M10 23H6v4h4M18 34v4M28 34v4"/></svg>',
  scope: '<svg viewBox="0 0 48 48"><rect x="8" y="19" width="32" height="10" rx="5"/><circle cx="40" cy="24" r="6"/><path d="M16 29v6M30 29v6"/></svg>',
  silencer: '<svg viewBox="0 0 48 48"><rect x="12" y="18" width="28" height="12" rx="4"/><path d="M6 22h6v4H6M20 18v12M28 18v12"/></svg>',
  d_vest: '<svg viewBox="0 0 48 48"><path d="M12 16h24l4 10-6 10H14L8 26z"/><path d="M18 16v20M30 16v20M12 26h24"/></svg>',
  d_nose: '<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="12"/><circle cx="24" cy="26" r="3"/><path d="M24 8v6M24 38v6M6 26h6M36 26h6"/></svg>',
  d_bags: '<svg viewBox="0 0 48 48"><rect x="8" y="18" width="14" height="16" rx="3"/><rect x="26" y="18" width="14" height="16" rx="3"/><path d="M22 22h4M12 18v-4h24v4"/></svg>',
  garden: '<svg viewBox="0 0 48 48"><path d="M6 38h36M12 38v-8M24 38v-12M36 38v-8"/><path d="M12 30c-4-2-4-6 0-8 4 2 4 6 0 8zM24 26c-5-3-5-8 0-10 5 2 5 7 0 10zM36 30c-4-2-4-6 0-8 4 2 4 6 0 8z"/></svg>',
  bigtank: '<svg viewBox="0 0 48 48"><path d="M14 12h20v22H14z"/><path d="M14 18h20M16 34l-3 8M32 34l3 8M24 6v6"/><path d="M19 26c0-3 5-7 5-7s5 4 5 7a5 5 0 0 1-10 0z"/></svg>',
  flags: '<svg viewBox="0 0 48 48"><path d="M10 42V8M10 10h22l-5 7 5 7H10"/></svg>',
  sofas: '<svg viewBox="0 0 48 48"><path d="M8 22h32v12H8zM8 22v-6h32v6M10 34v4M38 34v4M14 28h20"/></svg>',
  strings: '<svg viewBox="0 0 48 48"><path d="M4 12c8 10 32 10 40 0"/><circle cx="12" cy="20" r="3"/><circle cx="24" cy="23" r="3"/><circle cx="36" cy="20" r="3"/><path d="M12 17v-2M24 20v-2M36 17v-2"/></svg>',
  bag1: '<svg viewBox="0 0 48 48"><rect x="14" y="14" width="20" height="26" rx="5"/><path d="M19 14v-4h10v4M18 26h12v8H18z"/></svg>',
  bag2: '<svg viewBox="0 0 48 48"><rect x="10" y="12" width="28" height="30" rx="6"/><path d="M18 12V8h12v4M15 24h18v10H15zM10 20H6v12h4M38 20h4v12h-4"/></svg>',
  revive: '<svg viewBox="0 0 48 48"><path d="M24 40S8 30 8 19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z"/><path d="M14 24h6l3-5 3 9 3-4h5"/></svg>',
  kit: '<svg viewBox="0 0 48 48"><rect x="8" y="18" width="32" height="20" rx="3"/><path d="M18 18v-6h12v6M16 28l6-6 4 4 6-6"/></svg>',
  lamp: '<svg viewBox="0 0 48 48"><path d="M8 20h14l8-6v20l-8-6H8z"/><path d="M34 18l8-4M34 24h9M34 30l8 4"/></svg>',
  xp2: '<svg viewBox="0 0 48 48"><path d="M24 6l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/><path d="M19 27l3-6h4l3 6" style="display:none"/></svg>',
  treasure: '<svg viewBox="0 0 48 48"><path d="M6 10l12-4 12 4 12-4v32l-12 4-12-4-12 4z"/><path d="M18 6v32M30 10v32"/><path d="M33 20l6 6M39 20l-6 6"/></svg>',
  bolts: '<svg viewBox="0 0 48 48"><path d="M10 38L36 12M14 40L40 14M8 34L34 8"/><path d="M32 8h4v4M36 12h4v4M30 6l4-2"/><path d="M8 34l-2 6 6-2M10 38l-2 6 6-2"/></svg>',
  ammo: '<svg viewBox="0 0 48 48"><rect x="8" y="18" width="32" height="20" rx="3"/><path d="M8 24h32M20 18v-6h8v6"/><path d="M16 30h4M28 30h4"/></svg>',
  meds: '<svg viewBox="0 0 48 48"><rect x="8" y="14" width="32" height="24" rx="4"/><path d="M18 14v-4h12v4M24 20v12M18 26h12"/></svg>',
  food: '<svg viewBox="0 0 48 48"><rect x="9" y="20" width="14" height="18" rx="2"/><path d="M9 25h14M9 33h14"/><path d="M30 14h6v4l2 4v16h-10V22l2-4z"/></svg>',
  mats: '<svg viewBox="0 0 48 48"><circle cx="17" cy="30" r="7"/><circle cx="17" cy="30" r="2.5"/><path d="M28 12l8 8-12 12-8-8zM32 34h8M36 30v8"/></svg>',
};
function act(id, kind, btn) {
  const it = ITEMS.find(i => i.id === id); if (!it) return;
  if (kind === 'wear') {
    if (it.acc) { if (SHOP.acc.has(id)) SHOP.acc.delete(id); else SHOP.acc.add(id); } else SHOP[it.sel] = id;
    const m = H.apply(it, true); if (m) H.toast(m, 2.6); paint(); H.save(); return;
  }
  if (kind !== 'buy') return;
  // dos toques: el primero pide confirmar (así no se compra nada por accidente)
  if (armed !== id) { armed = id; armT = performance.now(); btn.classList.add('arm'); btn.querySelector('span').textContent = '¿Comprar?'; clearTimeout(act.t); act.t = setTimeout(() => { if (armed === id) { armed = null; paint(); } }, 3000); return; }
  armed = null; if (performance.now() - armT < 250 || SHOP.v < it.price) return;
  SHOP.v -= it.price; if (it.once) SHOP.own.add(id); if (it.sel) SHOP[it.sel] = id; if (it.acc) SHOP.acc.add(id);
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
