// Pantallas: iniciar sesión (con términos, privacidad y cookies), menú, ajustes, avisos y conversaciones.
import * as ACCT from './account.js';
const { ACC } = ACCT;
const $ = id => document.getElementById(id);
const show = (el, on) => el.classList.toggle('hide', !on);
let H = null; // ganchos del juego

const initial = n => (n || '?').trim().charAt(0).toUpperCase() || '?';
function paintWho(av, nameEl, subEl, sub) {
  const cloud = ACC.mode === 'cloud';
  av.textContent = cloud ? initial(ACC.name || 'J') : '?'; av.classList.toggle('guest', !cloud);
  nameEl.textContent = cloud ? (ACC.name || 'Jugador') : ACC.mode === 'loading' ? 'Abriendo sesión…' : 'Sin cuenta';
  if (subEl) subEl.textContent = sub;
}
function ago(ms) { const s = Math.round((Date.now() - ms) / 1000); if (s < 60) return 'hace un momento'; const m = Math.round(s / 60); if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); return `hace ${h} h`; }
export function syncText() {
  if (ACC.mode !== 'cloud') return 'Solo en este dispositivo';
  if (ACC.status === 'denied') return 'El servidor rechazó el guardado: guardado en el dispositivo';
  if (ACC.status === 'offline') return 'Sin conexión: guardado en el dispositivo';
  if (ACC.status === 'full') return 'La nube está llena: guardado en el dispositivo';
  return ACC.lastCloud ? `Guardado en tu cuenta · ${ago(ACC.lastCloud)}` : 'Guardado en tu cuenta';
}
export function paintChip() {
  paintWho($('chipAv'), $('chipName'), $('chipSub'), '');
  $('chipSub').innerHTML = ''; const d = document.createElement('i'); d.className = 'dot' + (ACC.mode === 'cloud' && !ACC.readonly ? '' : ' off'); $('chipSub').append(d, document.createTextNode(ACC.mode === 'cloud' ? 'Guardado en la nube' : 'Solo en este dispositivo'));
}

// ---------------------------------------------------------------- aviso (confirmar)
let dlgRes = null;
let dlgLock = false;
export function confirmDlg({ title, body, facts = [], note = '', yes = 'ACEPTAR', no = 'CANCELAR', danger = true, work = null, lock = false }) {
  dlgLock = lock;
  $('dlgT').textContent = title; $('dlgB').textContent = body; $('dlgN').textContent = note;
  const F = $('dlgF'); F.replaceChildren(...facts.map(f => { const s = document.createElement('span'); s.textContent = f; return s; })); F.style.display = facts.length ? '' : 'none';
  const Y = $('dlgYes'), N = $('dlgNo'); Y.textContent = yes; N.textContent = no || ''; N.classList.toggle('hide2', !no); Y.classList.toggle('danger', danger); Y.disabled = N.disabled = false;
  $('dlgI').style.display = danger ? '' : 'none';
  show($('dlg'), true); setTimeout(() => N.focus({ preventScroll: true }), 30); // lo seguro queda enfocado
  return new Promise(res => {
    dlgRes = async ok => {
      if (ok && work) { Y.disabled = N.disabled = true; Y.textContent = 'GUARDANDO…'; try { await work(); } catch (e) { } }
      dlgRes = null; show($('dlg'), false); res(ok);
    };
  });
}

// ---------------------------------------------------------------- ajustes
const DEV_KEY = 'ultimo-refugio:pruebas';
function paintDev() {
  const on = localStorage.getItem(DEV_KEY) === '1', box = $('devBtns'); $('devSec').classList.toggle('hide2', !on); $('verTxt').textContent = `Versión ${H.version()}` + (on ? ' · pruebas activadas' : '');
  if (!on) return; box.textContent = '';
  for (const [title, list] of H.devActions()) {
    const h = document.createElement('h4'); h.textContent = title; const g = document.createElement('div'); g.className = 'dg';
    for (const [label, fn] of list) { const b = document.createElement('button'); b.className = 'line'; b.textContent = label; b.addEventListener('click', () => { closeSettings(); fn(); }); g.appendChild(b); }
    box.append(h, g);
  }
}
export function openSettings() {
  const p = H.prefs(); paintDev();
  $('rVol').value = Math.round(p.vol * 100); $('rSens').value = Math.round(p.sens * 100);
  document.querySelectorAll('#segQ [data-q]').forEach(b => b.classList.toggle('on', +b.dataset.q === H.quality()));
  $('tVib').classList.toggle('on', p.vib); $('tVib').setAttribute('aria-checked', p.vib);
  paintWho($('setAv'), $('setName'), $('setSync'), syncText());
  const cloud = ACC.mode === 'cloud'; $('bLogin').classList.toggle('hide2', cloud || !ACC.server); $('bLogout').classList.toggle('hide2', !cloud); $('bDelAcc').classList.toggle('hide2', !cloud);
  if (cloud && ACC.email) $('setSync').textContent = ACC.email + ' · ' + syncText();
  $('bSaveNow').classList.toggle('hide2', !H.inGame());
  const b = H.backup(); $('bRestore').classList.toggle('hide2', !b);
  if (b) $('bkInfo').textContent = factsOf(b.body).join(' · ');
  show($('sSet'), true);
}
export const factsOf = bd => { if (!bd) return []; const day = Math.floor((bd.gameMin || 0) / 1440) + 1; const sv = Array.isArray(bd.col?.S) ? bd.col.S.filter(s => s && s.state === 'home').length : 0; return [`Día ${day}`, `${sv} ${sv === 1 ? 'sobreviviente' : 'sobrevivientes'}`, `${bd.p?.kills || 0} eliminados`]; };
function closeSettings() { show($('sSet'), false); }

// ---------------------------------------------------------------- conversación con un sobreviviente
let talkS = null;
export function openTalk(menu, onClose) {
  talkS = { menu, onClose };
  const m = menu(); $('tkAv').textContent = initial(m.name); $('tkName').textContent = m.name; $('tkRole').textContent = m.role;
  $('tkLine').textContent = m.line; paintTalk(m); show($('talk'), true);
}
function paintTalk(m) {
  const box = $('tkOpts'); box.replaceChildren();
  for (const o of m.opts) {
    const b = document.createElement('button'); b.className = 'line'; b.textContent = o.label; b.disabled = !!o.disabled;
    if (o.sub) { const s = document.createElement('small'); s.textContent = o.sub; b.append(s); }
    b.addEventListener('click', () => { const r = o.act?.(); if (o.close) return closeTalk(); const nm = talkS.menu(); if (r) $('tkLine').textContent = r; paintTalk(nm); });
    box.append(b);
  }
  const bye = document.createElement('button'); bye.className = 'line'; bye.textContent = m.bye || 'Adiós'; bye.addEventListener('click', closeTalk); box.append(bye);
}
export function closeTalk() { if (!talkS) return; const f = talkS.onClose; talkS = null; show($('talk'), false); f?.(); }
export const talkOpen = () => !!talkS;

// ---------------------------------------------------------------- indicador de guardado
let savedT = 0;
export function savedFlash() {
  const el = $('saved'); const cloud = ACC.mode === 'cloud' && ACC.status === 'ok';
  el.textContent = cloud ? '☁ GUARDADO' : '● GUARDADO EN EL DISPOSITIVO'; el.classList.toggle('off', !cloud); el.classList.add('show');
  clearTimeout(savedT); savedT = setTimeout(() => el.classList.remove('show'), 1600);
}

// ---------------------------------------------------------------- crear cuenta / entrar
// Muestra la pantalla de cuenta hasta que el jugador entre, cree su cuenta o elija jugar sin cuenta.
// Si ya había una sesión en este dispositivo (o ya eligió jugar sin cuenta), no la vuelve a mostrar.
// force: mostrarla siempre (desde Ajustes). Devuelve los ajustes del jugador.
export async function signIn(accP, force = false) {
  const scr = $('sAcc'), load = $('accLoad'), form = $('accForm');
  load.classList.remove('hide2'); form.classList.add('hide2');
  await accP;
  let prefs = await ACCT.loadPrefs();
  if (!force && prefs.terms >= ACCT.TERMS_V && (ACC.mode === 'cloud' || prefs.guest)) return prefs;
  // en portales de juegos (CrazyGames) no hay cuentas propias ni pantalla de registro: se juega directo y se guarda en el navegador
  if (window.PORTAL) { prefs.guest = true; prefs.terms = ACCT.TERMS_V; ACCT.savePrefs(prefs); return prefs; }
  show(scr, true); load.classList.add('hide2'); form.classList.remove('hide2');
  const name = $('inName'), mail = $('inMail'), pass = $('inPass'), err = $('accErr'), go = $('bAccGo'), ok = $('accOk');
  const tabs = form.querySelectorAll('.tabs [data-m]');
  // con sesión pero sin aceptar los términos nuevos: solo eso
  const termsOnly = ACC.mode === 'cloud';
  let mode = 'new';
  const say = (t, good) => { err.textContent = t || ''; err.classList.toggle('ok', !!good); };
  const paint = () => {
    tabs.forEach(b => { const on = b.dataset.m === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    form.querySelector('.tabs').classList.toggle('hide2', termsOnly || !ACC.server);
    $('fName').classList.toggle('hide2', mode !== 'new' || termsOnly || !ACC.server);
    mail.parentElement.classList.toggle('hide2', termsOnly || !ACC.server); pass.parentElement.classList.toggle('hide2', termsOnly || !ACC.server);
    $('accLegal').classList.toggle('hide2', mode !== 'new' && !termsOnly); $('accChk').classList.toggle('hide2', mode !== 'new' && !termsOnly);
    pass.autocomplete = mode === 'new' ? 'new-password' : 'current-password'; pass.placeholder = mode === 'new' ? '8 o más, con letras y números' : 'Tu contraseña';
    go.textContent = termsOnly ? 'CONTINUAR' : !ACC.server ? 'JUGAR' : mode === 'new' ? 'CREAR CUENTA' : 'ENTRAR';
    $('bForgot').classList.toggle('hide2', mode !== 'in' || termsOnly); $('bAccGuest').classList.toggle('hide2', termsOnly || !ACC.server);
    if (!ACC.server) say('Las cuentas todavía no están activadas: por ahora tu partida se guarda solo en este dispositivo.');
    if (termsOnly) say(`Hola, ${ACC.name || 'jugador'}. Actualizamos los términos y la privacidad: léelos y acepta para seguir.`, true);
  };
  tabs.forEach(b => b.onclick = () => { mode = b.dataset.m; say(''); paint(); (mode === 'new' ? name : mail).focus({ preventScroll: true }); });
  $('bEye').onclick = () => { const v = pass.type === 'password'; pass.type = v ? 'text' : 'password'; $('bEye').textContent = v ? 'OCULTAR' : 'VER'; $('bEye').setAttribute('aria-label', v ? 'Ocultar contraseña' : 'Mostrar contraseña'); };
  [name, mail, pass].forEach(i => i.oninput = () => { i.removeAttribute('aria-invalid'); });
  paint();
  const bad = (el, t) => { el.setAttribute('aria-invalid', 'true'); el.focus({ preventScroll: true }); say(t); return null; };
  const busy = (on, t) => { go.disabled = on; [...form.querySelectorAll('input,button')].forEach(x => { if (x !== go) x.disabled = on; }); if (t) go.textContent = t; };
  const accept = () => { prefs.terms = ACCT.TERMS_V; ACCT.savePrefs(prefs); };
  return new Promise(resolve => {
    const done = async (p) => { show(scr, false); resolve(p); };
    form.onsubmit = async e => {
      e.preventDefault(); say('');
      if (termsOnly || !ACC.server) { if (!ok.checked) return say('Para jugar, acepta los términos y la privacidad.'); if (!ACC.server) prefs.guest = true; accept(); return done(prefs); }
      const em = mail.value.trim(), pw = pass.value;
      if (mode === 'new' && !ACCT.validName(name.value.trim())) return bad(name, ACCT.errText('name-bad'));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return bad(mail, 'Escribe un correo válido.');
      if (mode === 'new' && !ACCT.strongPass(pw)) return bad(pass, 'Usa al menos 8 caracteres, con letras y números.');
      if (pw.length < 6) return bad(pass, 'La contraseña debe tener al menos 6 caracteres.');
      const wait = ACCT.loginWait(); if (mode !== 'new' && wait > 0) return say(`Demasiados intentos fallidos. Espera ${wait} segundos y vuelve a probar.`);
      if (mode === 'new' && !ok.checked) return say('Para crear tu cuenta, acepta los términos y la privacidad.');
      busy(true, mode === 'new' ? 'CREANDO…' : 'ENTRANDO…');
      try {
        if (mode === 'new') await ACCT.register(em, pw, name.value.trim()); else await ACCT.login(em, pw);
        prefs = await ACCT.loadPrefs();
        if (mode === 'new') accept();
        busy(false); pass.value = '';
        if (prefs.terms < ACCT.TERMS_V) { mode = 'terms'; resolve(await signIn(Promise.resolve(), true)); show(scr, false); return; }
        done(prefs);
      } catch (x) { busy(false); paint(); say(ACCT.errText(x)); }
    };
    $('bForgot').onclick = async () => {
      const em = mail.value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return bad(mail, 'Escribe tu correo arriba y vuelve a tocar "¿Olvidaste tu contraseña?".');
      busy(true); try { await ACCT.resetPass(em); say(`Si ${em} tiene una cuenta, te llegará un correo para cambiar la contraseña. Revisa también la carpeta de spam.`, true); } catch (x) { say(ACCT.errText(x)); } busy(false); paint();
    };
    $('bAccGuest').onclick = () => {
      if (!ok.checked) { mode = 'new'; paint(); return say('Para jugar sin cuenta, acepta los términos y la privacidad. Tu partida solo quedará en este dispositivo.'); }
      prefs.guest = true; accept(); done(prefs);
    };
  });
}

// ---------------------------------------------------------------- arranque de la interfaz
export function initUI(hooks) {
  H = hooks;
  $('dlgYes').addEventListener('click', () => dlgRes?.(true)); $('dlgNo').addEventListener('click', () => dlgRes?.(false));
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg') && !$('dlgNo').disabled && !dlgLock) dlgRes?.(false); });
  $('bSetClose').addEventListener('click', closeSettings);
  $('sSet').addEventListener('click', e => { if (e.target === $('sSet')) closeSettings(); });
  addEventListener('keydown', e => { if (e.code !== 'Escape') return; if (dlgRes) { e.stopImmediatePropagation(); if (!dlgLock) dlgRes(false); } else if (!$('sSet').classList.contains('hide')) { e.stopImmediatePropagation(); closeSettings(); } else if (talkS) { e.stopImmediatePropagation(); closeTalk(); } }, true);
  const upd = f => { const p = H.prefs(); f(p); H.setPrefs(p); };
  $('rVol').addEventListener('input', e => upd(p => p.vol = e.target.value / 100));
  $('rSens').addEventListener('input', e => upd(p => p.sens = e.target.value / 100));
  document.querySelectorAll('#segQ [data-q]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('#segQ [data-q]').forEach(x => x.classList.toggle('on', x === b)); upd(p => p.quality = +b.dataset.q); $('qNote').classList.remove('hide2'); }));
  $('tVib').addEventListener('click', () => upd(p => { p.vib = !p.vib; $('tVib').classList.toggle('on', p.vib); $('tVib').setAttribute('aria-checked', p.vib); if (p.vib) navigator.vibrate?.(30); }));
  $('bSaveNow').addEventListener('click', async () => { $('bSaveNow').disabled = true; $('bSaveNow').textContent = 'Guardando…'; await H.saveNow(); $('bSaveNow').disabled = false; $('bSaveNow').textContent = 'Guardar ahora'; $('setSync').textContent = syncText(); });
  $('bNew').addEventListener('click', () => H.askNewGame());
  $('bRestore').addEventListener('click', () => H.askRestore());
  $('bDelete').addEventListener('click', () => H.askDelete());
  $('bLogin').addEventListener('click', () => H.askLogin());
  $('bLogout').addEventListener('click', () => H.askLogout());
  $('bDelAcc').addEventListener('click', () => H.askDelAcc());
  // menú de pruebas: tocar 5 veces la versión (se queda activado en este dispositivo)
  let taps = 0, tapT = 0;
  $('verTxt').addEventListener('click', () => { const now = performance.now(); taps = now - tapT < 1500 ? taps + 1 : 1; tapT = now;
    if (taps >= 5) { taps = 0; const on = localStorage.getItem(DEV_KEY) !== '1'; try { localStorage.setItem(DEV_KEY, on ? '1' : '0'); } catch (e) { } paintDev(); $('devSec').scrollIntoView?.({ behavior: 'smooth', block: 'start' }); } });
  ACCT.onAccount(() => { paintChip(); if (!$('sSet').classList.contains('hide')) $('setSync').textContent = syncText(); });
}
