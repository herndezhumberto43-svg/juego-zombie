// Cuenta y guardado.
// La cuenta de Claude identifica al jugador. Cada partida se guarda en el espacio privado de esa
// cuenta (data/users/<id>/…: nadie más puede leerlo ni escribirlo) y, además, en este dispositivo.
// Cada guardado lleva un número de revisión y una suma de verificación: si llega dañado se usa la
// copia de respaldo. Sin cuenta se puede jugar, pero solo se guarda en el dispositivo.

export const TERMS_V = 1;
const GAME = 'valle-silencio';
export const ACC = { mode: 'loading', uid: null, name: '', cloudRead: false, lastCloud: 0, status: '', readonly: false };
let db = null;
const subs = new Set();
export const onAccount = f => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach(f => { try { f(ACC); } catch (e) { } });
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);

// ---------------------------------------------------------------- iniciar sesión
export async function initAccount() {
  ACC.mode = 'loading'; emit();
  try {
    const cl = window.claude;
    if (!cl || typeof cl.use !== 'function') throw 0;
    const [u, d] = await timeout(Promise.all([cl.use('user'), cl.use('db')]), 15000);
    if (!u || !d) throw 0;
    const id = await timeout(u.id(), 8000);
    if (typeof id !== 'string' || !id) throw 0;
    db = d; ACC.uid = id;
    try { const me = await timeout(u.me(), 5000); ACC.name = (me && typeof me.name === 'string') ? me.name.slice(0, 40) : ''; } catch (e) { }
    ACC.mode = 'cloud';
  } catch (e) { db = null; ACC.uid = null; ACC.mode = 'guest'; }
  emit(); return ACC;
}

// ---------------------------------------------------------------- utilidades
const who = () => ACC.mode === 'cloud' ? ACC.uid : 'guest';
const lkey = name => `${GAME}:${name}:${who()}`;
const docOf = name => db.doc(`data/users/${ACC.uid}/${name}`);
function lget(k) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function ldel(k) { try { localStorage.removeItem(k); } catch (e) { } }
// JSON con llaves ordenadas: la suma no depende del orden en que la base devuelva los campos
function stable(v) { if (v === null || typeof v !== 'object') return JSON.stringify(v); if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'; return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'; }
function checksum(rec) { const s = stable([rec.rev, rec.body]); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
const num = (v, lo, hi, def = lo) => (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : def;

// armas: solo nombres conocidos y cantidades dentro de rango (partidas viejas no traen esto)
const WK = ['pistol', 'rifle', 'shotgun', 'machete'];
function weapons(p) {
  if (!p.owned || typeof p.owned !== 'object') return {};
  const o = p.owned, m = p.mags || {}, a = p.ammo || {};
  const owned = { pistol: !!o.pistol, rifle: !!o.rifle, shotgun: !!o.shotgun, machete: !!o.machete };
  return { weapon: WK.includes(p.weapon) ? p.weapon : 'pistol', owned,
    mags: { pistol: num(m.pistol, 0, 12, 12) | 0, rifle: num(m.rifle, 0, 24, 24) | 0, shotgun: num(m.shotgun, 0, 6, 6) | 0 },
    ammo: { pistol: num(a.pistol, 0, 9999, 0) | 0, rifle: num(a.rifle, 0, 9999, 0) | 0, shells: num(a.shells, 0, 9999, 0) | 0 } };
}
// revisa que el guardado esté completo y con valores razonables (nunca se ejecuta nada de él)
export function validRec(rec) {
  if (!rec || typeof rec !== 'object' || rec.game !== GAME || rec.v !== 2 || typeof rec.rev !== 'number') return null;
  if (rec.sum !== checksum(rec)) return null;
  const b = rec.body; if (!b || typeof b !== 'object' || !b.p || !b.col || typeof b.col !== 'object') return null;
  const p = b.p, inv = p.inv || {};
  return { rev: rec.rev, at: num(rec.at, 0, 1e14, 0), body: {
    gameMin: num(b.gameMin, 0, 1e7, 480),
    p: { x: num(p.x, -3000, 3000, 0), z: num(p.z, -3000, 3000, 0), hp: num(p.hp, 1, 100, 100), food: num(p.food, 0, 100, 80), water: num(p.water, 0, 100, 80), energy: num(p.energy, 0, 100, 100),
      mag: num(p.mag, 0, 24, 24) | 0, reserve: num(p.reserve, 0, 9999, 48) | 0, kills: num(p.kills, 0, 1e7, 0) | 0,
      inv: { can: num(inv.can, 0, 999, 0) | 0, water: num(inv.water, 0, 999, 0) | 0, med: num(inv.med, 0, 999, 0) | 0 },
      ...weapons(p) },
    col: b.col, taken: Array.isArray(b.taken) ? b.taken.filter(n => Number.isInteger(n) && n >= 0).slice(0, 5000) : [] } };
}
const wrap = (body, rev) => { const r = { game: GAME, v: 2, rev, at: Date.now(), body }; r.sum = checksum(r); return r; };

// ---------------------------------------------------------------- leer la partida
let rev = 0, sessionBackup = null, backupDone = false, lastTry = 0, readTry = 0;
async function cloudGet(name) { const snap = await timeout(docOf(name).get(), 10000); return snap && snap.exists ? snap.data() : null; }

// devuelve { save, backup, guest } — save/backup: {rev, at, body} ya revisados; guest: partida sin cuenta en este dispositivo
export async function loadGame() {
  let local = validRec(lget(lkey('save')));
  let backup = validRec(lget(lkey('backup')));
  // partida antigua (versión 1, solo en el dispositivo): pasa a ser la partida sin cuenta
  const v1 = lget('valle-silencio-v1');
  if (v1 && v1.v === 1 && !lget(`${GAME}:save:guest`)) { lset(`${GAME}:save:guest`, wrap({ gameMin: v1.gameMin, p: v1.p, col: v1.col }, 1)); ldel('valle-silencio-v1'); if (ACC.mode !== 'cloud') local = validRec(lget(lkey('save'))); }
  let cloud = null;
  if (ACC.mode === 'cloud') {
    try {
      const raw = await cloudGet('save'); cloud = validRec(raw); ACC.cloudRead = true;
      if (raw && !cloud) ACC.status = 'damaged';
      try { const b = validRec(await cloudGet('backup')); if (b && (!backup || b.rev > backup.rev)) backup = b; } catch (e) { }
    } catch (e) { ACC.cloudRead = false; ACC.status = 'offline'; }
  }
  // la más reciente gana (la nube, si empatan)
  let save = cloud && (!local || cloud.rev >= local.rev) ? cloud : local || cloud;
  if (!save && backup && ACC.status === 'damaged') save = backup; // la principal llegó dañada: respaldo
  rev = save ? save.rev : 0; sessionBackup = save; backupDone = false;
  const guest = ACC.mode === 'cloud' && !save ? validRec(lget(`${GAME}:save:guest`)) : null;
  emit();
  return { save, backup, guest };
}
// pasar la partida sin cuenta de este dispositivo a la cuenta (solo si el jugador lo pide)
export function adoptGuest(g) { ldel(`${GAME}:save:guest`); rev = g.rev; sessionBackup = g; return g; }

// ---------------------------------------------------------------- guardar
const inflight = {}, queued = {};
async function cloudSet(name, data) {
  if (!db || ACC.readonly) return false;
  if (inflight[name]) { queued[name] = data; return inflight[name]; }
  const run = (async () => {
    let ok = false;
    try { await timeout(docOf(name).set(data), 15000); ok = true; ACC.lastCloud = Date.now(); ACC.status = 'ok'; }
    catch (e) {
      const c = e && e.code; ACC.status = c === 'quota_exceeded' ? 'full' : c === 'invalid_argument' || c === 'revoked' || c === 'not_granted' ? 'readonly' : 'offline';
      if (ACC.status === 'readonly') ACC.readonly = true;
    }
    emit(); return ok;
  })();
  inflight[name] = run; const ok = await run; inflight[name] = null;
  if (queued[name]) { const q = queued[name]; queued[name] = null; cloudSet(name, q); }
  return ok;
}
async function cloudDel(name) { if (!db || ACC.readonly) return; try { await timeout(docOf(name).delete(), 10000); } catch (e) { } }
// si la nube no respondió al empezar, se vuelve a leer antes de escribir encima
async function ensureCloudRead() {
  if (ACC.cloudRead || ACC.mode !== 'cloud' || Date.now() - readTry < 60000) return ACC.cloudRead;
  readTry = Date.now();
  try {
    const c = validRec(await cloudGet('save')); ACC.cloudRead = true;
    if (c && c.rev > rev) { await cloudSet('backup', wrap(c.body, c.rev)); rev = c.rev; } // otra copia más nueva: se conserva como respaldo
  } catch (e) { }
  return ACC.cloudRead;
}
export async function saveGame(body, force = false) {
  const rec = wrap(body, ++rev);
  const okLocal = lset(lkey('save'), rec);
  if (ACC.mode !== 'cloud') { ACC.status = okLocal ? 'local' : 'nolocal'; emit(); return okLocal; }
  if (!force && Date.now() - lastTry < 40000) return okLocal;
  lastTry = Date.now();
  if (!(await ensureCloudRead())) { ACC.status = 'offline'; emit(); return okLocal; }
  // respaldo: la partida tal como estaba al abrir el juego (una vez por sesión)
  if (!backupDone && sessionBackup) { backupDone = true; lset(lkey('backup'), wrap(sessionBackup.body, sessionBackup.rev)); cloudSet('backup', wrap(sessionBackup.body, sessionBackup.rev)); }
  return cloudSet('save', rec);
}
// partida nueva: la actual pasa a ser el respaldo y se borra la principal
export async function newGameReset(currentBody) {
  const src = currentBody ? { body: currentBody, rev } : sessionBackup;
  if (src) { const b = wrap(src.body, src.rev); lset(lkey('backup'), b); if (ACC.mode === 'cloud') await cloudSet('backup', b); }
  ldel(lkey('save'));
  if (ACC.mode === 'cloud') await cloudDel('save');
}
// recuperar el respaldo como partida principal
export async function restoreBackup(b) {
  const rec = wrap(b.body, Math.max(rev, b.rev) + 1); lset(lkey('save'), rec);
  if (ACC.mode === 'cloud') await cloudSet('save', rec);
}
// borrar todos mis datos (nube y dispositivo)
export async function deleteAll() {
  for (const n of ['save', 'backup', 'prefs']) { ldel(lkey(n)); if (ACC.mode === 'cloud') await cloudDel(n); }
  rev = 0; sessionBackup = null;
}

// ---------------------------------------------------------------- ajustes y aceptación de términos
export const PREFS_DEF = { terms: 0, vol: .8, sens: 1, quality: -1, vib: true };
function cleanPrefs(p) { p = p && typeof p === 'object' ? p : {}; return { terms: num(p.terms, 0, 99, 0) | 0, vol: num(p.vol, 0, 1, .8), sens: num(p.sens, .4, 2, 1), quality: num(p.quality, -1, 2, -1) | 0, vib: p.vib !== false }; }
export async function loadPrefs() {
  let p = cleanPrefs(lget(lkey('prefs')));
  if (ACC.mode === 'cloud') { try { const c = await cloudGet('prefs'); if (c) p = cleanPrefs(c); } catch (e) { } }
  return p;
}
let prefT = 0;
export function savePrefs(p) {
  const c = cleanPrefs(p); lset(lkey('prefs'), c);
  if (ACC.mode === 'cloud') { clearTimeout(prefT); prefT = setTimeout(() => cloudSet('prefs', c), 1200); } // una escritura por pausa
}
