// Lugares que se pueden revisar: cajones, roperos, refrigeradores, botiquines, escritorios,
// cajuelas, cuerpos, basura… Mantienes USAR unos segundos y encuentras cosas al azar según el lugar.
// No depende de three.js: world.js y terrain.js registran los lugares, main.js los revisa.

// materiales que se guardan en la mochila (para reparar, construir y, al final, la radio)
export const MAT = {
  metal: { name: 'chatarra', one: 'chatarra', icon: '⚙' },
  cobre: { name: 'cobre', one: 'cobre', icon: '🟠' },
  tornillos: { name: 'tornillos', one: 'tornillo', icon: '🔩' },
  cinta: { name: 'cinta', one: 'cinta', icon: '🎞' },
  alambre: { name: 'alambre', one: 'alambre', icon: '〰' },
  bateria: { name: 'baterías', one: 'batería', icon: '🔋' },
  electro: { name: 'piezas electrónicas', one: 'pieza electrónica', icon: '📟' },
  gasolina: { name: 'bidones de gasolina', one: 'bidón de gasolina', icon: '⛽' },
  herram: { name: 'herramientas', one: 'herramienta', icon: '🔧' },
  tela: { name: 'tela', one: 'tela', icon: '🧵' },
  piel: { name: 'pieles', one: 'piel', icon: '🟫' },
};
export const freshMat = () => Object.fromEntries(Object.keys(MAT).map(k => [k, 0]));
export function cleanMat(o) { const m = freshMat(); if (o && typeof o === 'object') for (const k in m) { const v = +o[k]; m[k] = Number.isFinite(v) ? Math.max(0, Math.min(9999, v | 0)) : 0; } return m; }

// tipos de lugar: texto del botón, segundos, cuántas cosas (mín, máx) y qué puede salir (peso)
// 'nada' cuenta como un intento vacío. can/water/med/ammo van al inventario de siempre.
const K = (label, dur, n, loot, low = false) => ({ label, dur, n, loot, low });
export const KIND = {
  fridge: K('Revisar el refrigerador', 2, [1, 2], { can: 4, water: 5, cobre: 1, nada: 3 }),
  kitchen: K('Revisar los cajones de la cocina', 2.5, [1, 2], { can: 5, water: 2, cinta: 2, tornillos: 2, alambre: 1, bateria: 2, med: 1, nada: 2 }, true),
  night: K('Revisar el buró', 1.8, [0, 2], { med: 3, bateria: 3, cinta: 1, electro: 1, ammo: 1, nada: 2 }, true),
  wardrobe: K('Revisar el ropero', 2.5, [1, 2], { tela: 5, med: 1, ammo: 1, bateria: 1, nada: 2 }),
  tv: K('Desarmar la tele', 4, [1, 3], { electro: 5, cobre: 4, tornillos: 3, metal: 2 }),
  shelf: K('Revisar el librero', 2, [0, 2], { bateria: 2, cinta: 2, tornillos: 1, med: 1, nada: 3 }),
  medcab: K('Revisar el botiquín', 1.5, [1, 2], { med: 6, tela: 2, nada: 1 }),
  toolbox: K('Revisar la caja de herramientas', 2.5, [2, 3], { herram: 4, tornillos: 5, cinta: 4, alambre: 4, cobre: 1 }, true),
  register: K('Revisar la caja registradora', 2, [0, 2], { bateria: 2, electro: 2, ammo: 1, med: 1, nada: 2 }),
  shopShelf: K('Revisar los estantes', 3, [1, 3], { can: 5, water: 5, bateria: 2, cinta: 1, nada: 2 }, true),
  pharmacy: K('Revisar los estantes de la farmacia', 3, [1, 3], { med: 6, water: 2, tela: 1, nada: 1 }, true),
  hardware: K('Revisar los estantes de la ferretería', 3, [2, 4], { herram: 3, tornillos: 5, cinta: 4, alambre: 5, cobre: 3, bateria: 2 }, true),
  shopFridge: K('Revisar el refrigerador de bebidas', 2, [1, 2], { water: 6, can: 2, cobre: 1, nada: 1 }),
  desk: K('Revisar el escritorio', 2, [0, 2], { bateria: 3, electro: 3, cinta: 2, tornillos: 1, cobre: 1, med: 1, water: 1, nada: 3 }, true),
  computer: K('Desarmar la computadora', 4, [1, 3], { electro: 6, cobre: 3, tornillos: 3, metal: 1 }),
  filing: K('Revisar el archivero', 2, [0, 2], { metal: 2, tornillos: 2, cinta: 1, bateria: 1, nada: 4 }),
  boxes: K('Revisar las cajas', 2.5, [0, 2], { can: 2, tela: 2, cinta: 2, tornillos: 2, electro: 1, nada: 3 }, true),
  trunk: K('Revisar la cajuela', 3, [1, 3], { metal: 3, herram: 2, gasolina: 3, tela: 1, water: 1, can: 1, bateria: 2, cobre: 1, alambre: 1, nada: 2 }),
  police: K('Revisar la patrulla', 3, [1, 3], { ammo: 5, med: 2, bateria: 2, electro: 2, cobre: 1 }),
  amb: K('Revisar la ambulancia', 3, [2, 3], { med: 7, tela: 2, bateria: 1, electro: 1 }),
  army: K('Revisar el camión militar', 3.5, [2, 4], { ammo: 6, med: 2, can: 2, herram: 2, gasolina: 2, alambre: 1 }),
  wreck: K('Desarmar el carro quemado', 4, [1, 2], { metal: 5, cobre: 2, tornillos: 2, alambre: 1 }, true),
  body: K('Revisar el cuerpo', 2.5, [1, 2], { can: 2, water: 2, med: 2, ammo: 2, bateria: 1, tela: 1, nada: 3 }, true),
  soldier: K('Revisar al soldado', 2.5, [1, 3], { ammo: 6, med: 2, can: 1, bateria: 1 }, true),
  bin: K('Revisar el bote de basura', 1.8, [0, 2], { can: 2, metal: 2, tela: 1, bateria: 1, cobre: 1, nada: 4 }),
  dumpster: K('Revisar el contenedor de basura', 3, [1, 3], { metal: 4, cobre: 2, alambre: 2, tela: 2, can: 1, electro: 2, tornillos: 2, nada: 2 }),
  pile: K('Revisar la basura', 2.5, [0, 2], { metal: 3, cobre: 1, alambre: 2, tela: 2, can: 1, electro: 1, nada: 3 }, true),
  suitcase: K('Revisar la maleta', 2, [1, 2], { tela: 5, med: 2, bateria: 1, can: 1, water: 1, electro: 1 }, true),
  barrel: K('Revisar el tambo', 2, [0, 1], { gasolina: 3, metal: 1, nada: 3 }),
  locker: K('Revisar los casilleros', 2.5, [1, 3], { ammo: 4, med: 2, tela: 2, bateria: 1, can: 1 }),
  crate: K('Revisar las cajas militares', 3, [2, 3], { ammo: 6, med: 2, herram: 2, metal: 1, can: 1 }, true),
  radio: K('Desarmar los radios', 4, [2, 4], { electro: 6, cobre: 4, bateria: 4, alambre: 2 }),
  pump: K('Sacar gasolina de la bomba', 4, [1, 2], { gasolina: 6, nada: 1 }, true),
  tractor: K('Revisar el tractor', 3.5, [1, 3], { gasolina: 4, herram: 3, metal: 3, cobre: 1, tornillos: 2 }),
  cache: K('Abrir el escondite', 3, [5, 7], { ammo: 4, med: 3, can: 3, water: 3, herram: 2, electro: 2, bateria: 2, gasolina: 2, cobre: 2 }),
  counter: K('Revisar el mostrador', 2, [0, 2], { bateria: 2, electro: 2, water: 2, can: 1, nada: 2 }),
};
// cuánto da cada cosa
const QTY = { metal: [1, 3], cobre: [1, 2], tornillos: [3, 9], cinta: [1, 1], alambre: [1, 3], bateria: [1, 2], electro: [1, 2], gasolina: [2, 6], herram: [1, 1], tela: [1, 3], can: [1, 1], water: [1, 1], med: [1, 1], ammo: [1, 1] };

// ---- registro con una cuadrícula para buscar rápido el más cercano
const CELL = 8, grid = new Map();
const ck = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
const keyOf = (kind, x, y, z) => kind + ':' + Math.round(x * 2) + ',' + Math.round(z * 2) + ',' + Math.round(y);
export const searched = new Set();
export function addSpot(kind, x, y, z, r = 1.5) {
  if (!KIND[kind]) return null;
  const s = { kind, x, y, z, r, key: keyOf(kind, x, y, z) }; const k = ck(x, z);
  if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); return s;
}
export function removeSpot(s) { if (!s) return; const l = grid.get(ck(s.x, s.z)); if (!l) return; const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); }
export function spotCount() { let n = 0; for (const l of grid.values()) n += l.length; return n; }
// el lugar sin revisar más cercano (a tu altura)
export function nearSpot(p, extra = 0) {
  let best = null, bd = 9;
  const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const l = grid.get((cx + i) + ',' + (cz + j)); if (!l) continue;
    for (const s of l) {
      if (searched.has(s.key) || Math.abs(s.y - p.y) > 1.25) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < s.r + extra && d / s.r < bd) { bd = d / s.r; best = s; }
    }
  }
  return best;
}
export function allSpots() { const o = []; for (const l of grid.values()) o.push(...l); return o; }

// ---- sacar cosas al azar
export function roll(kind, rnd = Math.random) {
  const d = KIND[kind]; if (!d) return {};
  const out = {}; const n = d.n[0] + Math.floor(rnd() * (d.n[1] - d.n[0] + 1));
  const ents = Object.entries(d.loot); let tot = 0; for (const [, w] of ents) tot += w;
  for (let i = 0; i < n; i++) {
    let r = rnd() * tot, pick = 'nada'; for (const [k, w] of ents) if ((r -= w) <= 0) { pick = k; break; }
    if (pick === 'nada') continue; const [a, b] = QTY[pick] || [1, 1];
    out[pick] = (out[pick] || 0) + a + Math.floor(rnd() * (b - a + 1));
  }
  return out;
}
// texto de lo encontrado: "2 tornillos, cobre, 1 batería"
export function describe(found, itemName) {
  const parts = [];
  for (const [k, n] of Object.entries(found)) {
    if (MAT[k]) parts.push(k === 'cobre' || k === 'cinta' || k === 'tela' || k === 'metal' || k === 'alambre' ? (n > 1 ? `${n} de ${MAT[k].name}` : MAT[k].name) : `${n} ${n === 1 ? MAT[k].one : MAT[k].name}`);
    else parts.push(itemName(k, n));
  }
  return parts.join(', ');
}
// con los días, algunos lugares lejos de ti se vuelven a llenar (otros sobrevivientes dejan cosas, la gente esconde provisiones)
export function regen(px, pz, frac = .08, minD = 150, rnd = Math.random) {
  let n = 0;
  for (const k of [...searched]) {
    const m = /:(-?\d+),(-?\d+),/.exec(k); if (!m) continue;
    if (Math.hypot(m[1] / 2 - px, m[2] / 2 - pz) > minD && rnd() < frac) { searched.delete(k); n++; }
  }
  return n;
}
// guardado: claves de lo ya revisado
export function serialize() { return [...searched]; }
export function load(list) { searched.clear(); if (Array.isArray(list)) for (const k of list) if (typeof k === 'string' && k.length < 40) searched.add(k); }
