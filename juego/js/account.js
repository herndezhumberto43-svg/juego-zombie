// Cuenta y guardado.
// Cada jugador se registra con correo, contraseña y nombre de jugador (Firebase Authentication).
// Su partida se guarda en su espacio privado (Firestore: users/<id>/data/…), que las reglas de
// seguridad solo dejan leer y escribir a él, y además en este dispositivo.
// Cada guardado lleva un número de revisión y una suma de verificación: si llega dañado se usa la
// copia de respaldo. Sin cuenta se puede jugar, pero solo se guarda en el dispositivo.
import { FIREBASE } from './firebase-config.js';

export const TERMS_V = 3;
const GAME = 'valle-silencio'; // nombre interno de los guardados (no cambia aunque el juego cambie de nombre)
export const ACC = { mode: 'loading', uid: null, name: '', email: '', cloudRead: false, lastCloud: 0, status: '', readonly: false, server: !!FIREBASE };
let F = null, auth = null, fs = null, user = null;
const subs = new Set();
export const onAccount = f => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach(f => { try { f(ACC); } catch (e) { } });
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);

// ---------------------------------------------------------------- conexión y sesión guardada
async function boot() {
  if (F || !FIREBASE) return !!F;
  F = await import('../lib/firebase.js');
  const app = F.initializeApp(FIREBASE);
  auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
  auth.languageCode = 'es';
  fs = F.getFirestore(app);
  return true;
}
// recupera la sesión de este dispositivo (si el jugador ya había entrado)
export async function initAccount() {
  ACC.mode = 'loading'; emit();
  if (window.PORTAL_API?.ready) await Promise.race([window.PORTAL_API.ready, new Promise(r => setTimeout(r, 8000))]);
  try {
    if (!(await timeout(boot(), 15000))) throw 0;
    const u = await timeout(new Promise(res => { const off = F.onAuthStateChanged(auth, x => { off(); res(x); }); }), 15000);
    if (u) await useUser(u); else toGuest();
  } catch (e) { toGuest(); }
  emit(); return ACC;
}
function toGuest() { user = null; ACC.uid = null; ACC.name = ''; ACC.email = ''; ACC.mode = 'guest'; ACC.cloudRead = false; ACC.status = ''; }
async function useUser(u) {
  user = u; ACC.uid = u.uid; ACC.email = u.email || ''; ACC.name = u.displayName || '';
  if (!ACC.name) { try { const d = await timeout(F.getDoc(F.doc(fs, 'users', u.uid)), 8000); if (d.exists()) ACC.name = String(d.data().name || '').slice(0, 16); } catch (e) { } }
  ACC.mode = 'cloud'; ACC.cloudRead = false; ACC.readonly = false; rev = 0;
}

// mensajes claros para cada error de la cuenta
const ERR = {
  'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Toca "Entrar".',
  'auth/invalid-email': 'Ese correo no es válido.',
  'auth/weak-password': 'Usa al menos 8 caracteres, con letras y números.',
  'auth/password-does-not-meet-requirements': 'Usa al menos 8 caracteres, con letras y números.',
  'auth/missing-password': 'Escribe tu contraseña.',
  'auth/invalid-credential': 'El correo o la contraseña no coinciden.',
  'auth/wrong-password': 'El correo o la contraseña no coinciden.',
  'auth/user-not-found': 'No hay ninguna cuenta con ese correo.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  'auth/network-request-failed': 'Sin conexión a internet. Revisa tu red.',
  'auth/requires-recent-login': 'Por seguridad, vuelve a entrar con tu contraseña y repite esto.',
  'auth/user-disabled': 'Esta cuenta está desactivada.',
  timeout: 'El servidor no responde. Revisa tu conexión.',
  'name-taken': 'Ese nombre de jugador ya está en uso. Elige otro.',
  'name-bad': 'El nombre debe tener de 3 a 16 letras, números o guion bajo (_), sin espacios.',
  'no-server': 'Las cuentas todavía no están activadas en este juego.',
};
export const errText = e => ERR[e?.code] || ERR[e]
  || (/api-key|configuration-not-found|operation-not-allowed|unauthorized-domain|permission-denied/.test(e?.code || '') ? 'El servidor de cuentas no está bien configurado. Juega sin cuenta mientras lo arreglamos.' : '')
  || 'Algo salió mal. Intenta otra vez.';
const NAME_RE = /^[A-Za-z0-9_ÁÉÍÓÚÜÑáéíóúüñ]{3,16}$/;
const nameKey = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const validName = n => NAME_RE.test(n || '');
// contraseña para cuentas nuevas: 8 o más, con letras y números (Firebase la guarda cifrada con hash; el juego nunca la guarda)
export const strongPass = p => typeof p === 'string' && p.length >= 8 && p.length <= 128 && /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(p) && /[0-9]/.test(p);
// pausa tras varios intentos fallidos de entrar (además del bloqueo propio de Firebase)
let fails = 0, lockUntil = 0;
export const loginWait = () => Math.max(0, Math.ceil((lockUntil - Date.now()) / 1000));

// crear cuenta: el nombre de jugador es único (se reserva en usernames/<nombre>)
export async function register(email, pass, name) {
  if (!(await boot())) throw { code: 'no-server' };
  name = (name || '').trim(); if (!validName(name)) throw { code: 'name-bad' };
  const key = nameKey(name), nref = F.doc(fs, 'usernames', key);
  const pre = await timeout(F.getDoc(nref), 10000); if (pre.exists()) throw { code: 'name-taken' };
  const cred = await timeout(F.createUserWithEmailAndPassword(auth, email.trim(), pass), 20000);
  // perfil con la clave del nombre (reglas nuevas); si el servidor aún tiene las reglas viejas, sin ella
  const reserve = withKey => timeout(F.runTransaction(fs, async tx => {
    const s = await tx.get(nref); if (s.exists()) throw { code: 'name-taken' };
    tx.set(nref, { uid: cred.user.uid });
    tx.set(F.doc(fs, 'users', cred.user.uid), withKey ? { name, key, created: F.serverTimestamp() } : { name, created: F.serverTimestamp() });
  }), 15000);
  try { try { await reserve(true); } catch (e) { if (e?.code !== 'permission-denied') throw e; await reserve(false); } }
  catch (e) { try { await F.deleteUser(cred.user); } catch (x) { } throw e; } // sin nombre no queda la cuenta a medias
  try { await F.updateProfile(cred.user, { displayName: name }); } catch (e) { }
  F.sendEmailVerification(cred.user).catch(() => { });
  await useUser(cred.user); ACC.name = name; emit(); return ACC;
}
export async function login(email, pass) {
  if (!(await boot())) throw { code: 'no-server' };
  let cred;
  try { cred = await timeout(F.signInWithEmailAndPassword(auth, email.trim(), pass), 20000); }
  catch (e) { if (/credential|password|user-not-found/.test(e?.code || '')) { fails++; if (fails >= 5) { lockUntil = Date.now() + Math.min(300, 30 * 2 ** (fails - 5)) * 1000; } } throw e; }
  fails = 0; lockUntil = 0;
  await useUser(cred.user); emit(); return ACC;
}
export async function resetPass(email) {
  if (!(await boot())) throw { code: 'no-server' };
  await timeout(F.sendPasswordResetEmail(auth, email.trim()), 15000);
}
export async function logout() { if (auth) { try { await F.signOut(auth); } catch (e) { } } toGuest(); rev = 0; sessionBackup = null; emit(); }
// borrar la cuenta por completo: partidas, nombre de jugador y la cuenta misma
export async function deleteAccount() {
  if (!user) return;
  await deleteAll();
  const key = ACC.name ? nameKey(ACC.name) : null;
  try { if (key) await F.deleteDoc(F.doc(fs, 'usernames', key)); await F.deleteDoc(F.doc(fs, 'users', user.uid)); } catch (e) { }
  await F.deleteUser(user); // puede pedir volver a entrar (auth/requires-recent-login)
  toGuest(); emit();
}

// ---------------------------------------------------------------- utilidades
const who = () => ACC.mode === 'cloud' ? ACC.uid : 'guest';
const lkey = name => `${GAME}:${name}:${who()}`;
const docOf = name => F.doc(fs, 'users', ACC.uid, 'data', name);
// en CrazyGames la partida va al módulo de datos de su SDK (se liga a la cuenta de CrazyGames del jugador); si no, al navegador
const store = () => { try { return window.PORTAL_API?.store?.() || localStorage; } catch (e) { return localStorage; } };
function lget(k) { try { const s = store().getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function lset(k, v) { try { store().setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function ldel(k) { try { store().removeItem(k); } catch (e) { } }
// JSON con llaves ordenadas: la suma no depende del orden en que la base devuelva los campos
function stable(v) { if (v === null || typeof v !== 'object') return JSON.stringify(v); if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'; return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'; }
function checksum(rec) { const s = stable([rec.rev, rec.body]); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
const num = (v, lo, hi, def = lo) => (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : def;

// armas: solo nombres conocidos y cantidades dentro de rango (partidas viejas no traen esto)
const WK = ['pistol', 'revolver', 'rifle', 'sniper', 'shotgun', 'crossbow', 'bow', 'machete', 'axe', 'bat'];
function weapons(p) {
  if (!p.owned || typeof p.owned !== 'object') return {};
  const o = p.owned, m = p.mags || {}, a = p.ammo || {};
  const owned = {}; for (const k of WK) owned[k] = !!o[k];
  const du = p.dur && typeof p.dur === 'object' ? p.dur : {}, dur = {}; for (const k of WK) dur[k] = num(du[k], 0, 100, 100);
  return { weapon: WK.includes(p.weapon) || p.weapon === 'mano' ? p.weapon : 'pistol', owned, ...(Array.isArray(p.guarda) ? { guarda: [...new Set(p.guarda.filter(k => WK.includes(k)))] } : {}),
    mags: { pistol: num(m.pistol, 0, 12, 12) | 0, rifle: num(m.rifle, 0, 24, 24) | 0, shotgun: num(m.shotgun, 0, 6, 6) | 0, crossbow: num(m.crossbow, 0, 1, 1) | 0, revolver: num(m.revolver, 0, 6, 6) | 0, sniper: num(m.sniper, 0, 5, 5) | 0, bow: num(m.bow, 0, 1, 1) | 0 },
    ammo: { pistol: num(a.pistol, 0, 9999, 0) | 0, rifle: num(a.rifle, 0, 9999, 0) | 0, shells: num(a.shells, 0, 9999, 0) | 0, bolts: num(a.bolts, 0, 9999, 0) | 0 }, dur };
}
// revisa que el guardado esté completo y con valores razonables (nunca se ejecuta nada de él)
// partes del guardado que cada módulo vuelve a revisar al cargar: aquí solo se acota su forma y tamaño
const counts = o => { const r = {}; let n = 0; for (const [k, v] of Object.entries(o)) { if (n++ > 30 || typeof k !== 'string' || k.length > 12) continue; const x = num(v, 0, 9999, 0) | 0; if (x) r[k] = x; } return r; };
const str = v => typeof v === 'string' ? v.slice(0, 24) : '';
const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : null;
const RPH = ['off', 'wait', 'hold', 'landed', 'done'];
function extra(b) {
  const out = {};
  if (Array.isArray(b.srch)) out.srch = b.srch.filter(k => typeof k === 'string' && k.length < 40).slice(0, 20000);
  const v = obj(b.veh); if (v) { const o = {}; let n = 0; for (const [k, a] of Object.entries(v)) { if (n++ > 400 || typeof k !== 'string' || k.length > 40 || !Array.isArray(a) || a.length !== 7) continue; const [t, col, ...r] = a; if (typeof t !== 'string' || r.some(x => !Number.isFinite(x))) continue; o[k] = [t.slice(0, 20), typeof col === 'number' ? col : 0, num(r[0], -3000, 3000, 0), num(r[1], -3000, 3000, 0), num(r[2], -1e4, 1e4, 0), num(r[3], 0, 1, .5), num(r[4], 0, 100, 100)]; } out.veh = o; }
  const ba = obj(b.base); if (ba) out.base = { b: Array.isArray(ba.b) ? ba.b.filter(k => typeof k === 'string' && k.length < 30).slice(0, 50) : [], w: num(ba.w, 0, 1e4, 0), r: num(ba.r, 0, 10, 0), f: num(ba.f, 0, 10, 0) };
  const re = obj(b.rescue); if (re) out.rescue = { p: RPH.includes(re.p) ? re.p : 'off', a: num(re.a, 0, 1e8, 0), t: num(re.t, 0, 100, 0) | 0 };
  const dr = obj(b.drop); if (dr && obj(dr.it)) out.drop = { x: num(dr.x, -3000, 3000, 0), y: num(dr.y, -50, 400, 0), z: num(dr.z, -3000, 3000, 0), it: counts(dr.it) };
  // montones que dejaste en el suelo
  if (Array.isArray(b.suelo)) out.suelo = b.suelo.slice(0, 24).filter(obj).map(o => ({ x: num(o.x, -3000, 3000, 0), y: num(o.y, -50, 400, 0), z: num(o.z, -3000, 3000, 0), it: obj(o.it) ? counts(o.it) : {}, w: (Array.isArray(o.w) ? o.w : []).filter(a => obj(a) && WK.includes(a.k)).slice(0, 10).map(a => ({ k: a.k, d: num(a.d, 0, 100, 100) })) }));
  const sh = obj(b.shop); if (sh) out.shop = { v: num(sh.v, 0, 1e7, 0) | 0, own: Array.isArray(sh.own) ? sh.own.filter(k => typeof k === 'string' && k.length < 24).slice(0, 100) : [], fit: typeof sh.fit === 'string' ? sh.fit.slice(0, 24) : '', day: num(sh.day, 0, 1e6, 0) | 0, st: num(sh.st, 0, 1e4, 0) | 0, k25: num(sh.k25, 0, 1e6, 0) | 0, dog: obj(sh.dog) ? { hp: num(sh.dog.hp, 0, 100, 100) } : null, skin: str(sh.skin), breed: str(sh.breed), acc: Array.isArray(sh.acc) ? sh.acc.filter(k => typeof k === 'string' && k.length < 24).slice(0, 20) : [], rev: num(sh.rev, 0, 999, 0) | 0, xp2: num(sh.xp2, 0, 1e7, 0), tm: obj(sh.tm) ? { x: num(sh.tm.x, -3000, 3000, 0), y: num(sh.tm.y, -50, 400, 0), z: num(sh.tm.z, -3000, 3000, 0) } : null };
  return out;
}
const cleanSk = o => { const r = {}; for (const k of ['res', 'fue', 'pun', 'sig']) { const v = +(o && o[k]); r[k] = Number.isFinite(v) ? Math.min(Math.max(v, 0), 3300) : 0; } return r; };
export function validRec(rec) {
  if (!rec || typeof rec !== 'object' || rec.game !== GAME || rec.v !== 2 || typeof rec.rev !== 'number') return null;
  if (rec.sum !== checksum(rec)) return null;
  const b = rec.body; if (!b || typeof b !== 'object' || !b.p || !b.col || typeof b.col !== 'object') return null;
  const p = b.p, inv = p.inv || {};
  return { rev: rec.rev, at: num(rec.at, 0, 1e14, 0), body: {
    gameMin: num(b.gameMin, 0, 1e7, 480),
    p: { x: num(p.x, -3000, 3000, 0), y: num(p.y, -50, 400, 0), z: num(p.z, -3000, 3000, 0), hp: num(p.hp, 1, 100, 100), food: num(p.food, 0, 100, 80), water: num(p.water, 0, 100, 80), energy: num(p.energy, 0, 100, 100),
      mag: num(p.mag, 0, 24, 24) | 0, reserve: num(p.reserve, 0, 9999, 48) | 0, kills: num(p.kills, 0, 1e7, 0) | 0,
      inv: { can: num(inv.can, 0, 999, 0) | 0, water: num(inv.water, 0, 999, 0) | 0, med: num(inv.med, 0, 999, 0) | 0, meat: num(inv.meat, 0, 999, 0) | 0, cooked: num(inv.cooked, 0, 999, 0) | 0, kit: num(inv.kit, 0, 999, 0) | 0 },
      pack: obj(p.pack) ? counts(p.pack) : {},
      mat: obj(p.mat) || {}, ...weapons(p), sk: cleanSk(p.sk) },
    col: b.col, taken: Array.isArray(b.taken) ? b.taken.filter(n => Number.isInteger(n) && n >= 0).slice(0, 5000) : [], ...extra(b) } };
}
const wrap = (body, rev) => { const r = { game: GAME, v: 2, rev, at: Date.now(), body }; r.sum = checksum(r); return r; };

// ---------------------------------------------------------------- leer la partida
let rev = 0, sessionBackup = null, backupDone = false, lastTry = 0, readTry = 0;
async function cloudGet(name) { const snap = await timeout(F.getDoc(docOf(name)), 10000); if (!snap.exists()) return null; try { return JSON.parse(snap.data().rec); } catch (e) { return { broken: true }; } }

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
const inflight = {}, queued = {}, lastWrite = {}; let legacyRules = false;
async function cloudSet(name, data) {
  if (!user || ACC.readonly) return false;
  if (inflight[name]) { queued[name] = data; return inflight[name]; }
  const run = (async () => {
    let ok = false;
    const wait = 1200 - (Date.now() - (lastWrite[name] || 0)); if (wait > 0) await new Promise(r => setTimeout(r, wait)); // las reglas piden 1 s entre escrituras
    const rec = { rec: JSON.stringify(data), at: Date.now() }; if (!legacyRules) rec.t = F.serverTimestamp();
    try {
      try { await timeout(F.setDoc(docOf(name), rec), 15000); }
      catch (e) { if (e?.code !== 'permission-denied' || legacyRules) throw e; legacyRules = true; delete rec.t; try { await timeout(F.setDoc(docOf(name), rec), 15000); } catch (e2) { legacyRules = false; throw e2; } } // servidor con reglas viejas
      lastWrite[name] = Date.now(); ok = true; ACC.lastCloud = Date.now(); ACC.status = 'ok';
    }
    catch (e) {
      const c = e && e.code; ACC.status = c === 'resource-exhausted' ? 'full' : c === 'permission-denied' || c === 'unauthenticated' ? 'denied' : 'offline';
    }
    emit(); return ok;
  })();
  inflight[name] = run; const ok = await run; inflight[name] = null;
  if (queued[name]) { const q = queued[name]; queued[name] = null; cloudSet(name, q); }
  return ok;
}
async function cloudDel(name) { if (!user) return; try { await timeout(F.deleteDoc(docOf(name)), 10000); } catch (e) { } }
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
  // en el dispositivo se guarda siempre; en la nube cada 3 minutos (para no pasar el límite gratis de Firebase).
  // Al pausar, dormir, etc. ('force') como máximo cada 20 s; al cerrar o salir del juego ('exit') casi siempre.
  const gap = force === 'exit' ? 5000 : force ? 20000 : 180000;
  if (Date.now() - lastTry < gap) return okLocal;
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
export const PREFS_DEF = { terms: 0, vol: .8, sens: 1, quality: -1, vib: true, guest: false };
function cleanPrefs(p) { p = p && typeof p === 'object' ? p : {}; return { terms: num(p.terms, 0, 99, 0) | 0, vol: num(p.vol, 0, 1, .8), sens: num(p.sens, .4, 2, 1), quality: num(p.quality, -1, 2, -1) | 0, vib: p.vib !== false, guest: p.guest === true }; }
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
