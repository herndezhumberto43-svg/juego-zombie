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
  nameEl.textContent = cloud ? (ACC.name || 'Tu cuenta') : ACC.mode === 'loading' ? 'Iniciando sesión…' : 'Sin sesión';
  if (subEl) subEl.textContent = sub;
}
function ago(ms) { const s = Math.round((Date.now() - ms) / 1000); if (s < 60) return 'hace un momento'; const m = Math.round(s / 60); if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); return `hace ${h} h`; }
export function syncText() {
  if (ACC.mode !== 'cloud') return 'Solo en este dispositivo';
  if (ACC.readonly) return 'Tu cuenta no permite guardar aquí: solo en el dispositivo';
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
export function confirmDlg({ title, body, facts = [], note = '', yes = 'ACEPTAR', no = 'CANCELAR', danger = true, work = null }) {
  $('dlgT').textContent = title; $('dlgB').textContent = body; $('dlgN').textContent = note;
  const F = $('dlgF'); F.replaceChildren(...facts.map(f => { const s = document.createElement('span'); s.textContent = f; return s; })); F.style.display = facts.length ? '' : 'none';
  const Y = $('dlgYes'), N = $('dlgNo'); Y.textContent = yes; N.textContent = no; Y.classList.toggle('danger', danger); Y.disabled = N.disabled = false;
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
export function openSettings() {
  const p = H.prefs();
  $('rVol').value = Math.round(p.vol * 100); $('rSens').value = Math.round(p.sens * 100);
  document.querySelectorAll('#segQ [data-q]').forEach(b => b.classList.toggle('on', +b.dataset.q === H.quality()));
  $('tVib').classList.toggle('on', p.vib); $('tVib').setAttribute('aria-checked', p.vib);
  paintWho($('setAv'), $('setName'), $('setSync'), syncText());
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
  const bye = document.createElement('button'); bye.className = 'line'; bye.textContent = 'Adiós'; bye.addEventListener('click', closeTalk); box.append(bye);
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

// ---------------------------------------------------------------- iniciar sesión
// muestra la pantalla de cuenta hasta que haya sesión (o el jugador elija jugar sin cuenta)
// y haya aceptado los términos. Devuelve los ajustes de esa cuenta.
export async function signIn(accP) {
  const scr = $('sAcc'); show(scr, true);
  const legal = scr.querySelector('.legal'), chk = $('accChk'), ok = $('accOk'), go = $('bAccGo'), gRow = $('accGuestRow'), spin = $('accSpin');
  const set = (name, sub) => { paintWho($('accAv'), $('accName'), $('accSub'), sub); if (name) $('accName').textContent = name; };
  for (;;) {
    set(null, 'Conectando con tu cuenta…'); spin.style.display = ''; legal.style.display = chk.style.display = 'none'; go.parentElement.classList.add('hide2'); gRow.classList.add('hide2');
    await accP; spin.style.display = 'none';
    const prefs = await ACCT.loadPrefs();
    const needTerms = prefs.terms < ACCT.TERMS_V;
    if (ACC.mode === 'cloud') {
      set(null, 'Sesión iniciada · tu progreso se guarda en tu cuenta');
      if (!needTerms) { await new Promise(r => setTimeout(r, 450)); show(scr, false); return prefs; }
      legal.style.display = chk.style.display = ''; go.parentElement.classList.remove('hide2'); ok.checked = false; go.disabled = true; go.textContent = 'ENTRAR';
      await new Promise(r => { ok.onchange = () => { go.disabled = !ok.checked; }; go.onclick = () => ok.checked && r(); });
      prefs.terms = ACCT.TERMS_V; ACCT.savePrefs(prefs); show(scr, false); return prefs;
    }
    // sin sesión: reintentar o jugar solo en este dispositivo
    set(null, 'No se pudo abrir tu cuenta. Ábrelo desde la app de Claude con tu sesión para guardar en la nube; sin cuenta, la partida solo queda en este dispositivo.');
    gRow.classList.remove('hide2'); legal.style.display = chk.style.display = needTerms ? '' : 'none'; ok.checked = !needTerms;
    const gBtn = $('bAccGuest'); gBtn.disabled = needTerms; ok.onchange = () => { gBtn.disabled = !ok.checked; };
    const choice = await new Promise(r => { $('bAccRetry').onclick = () => r('retry'); gBtn.onclick = () => ok.checked && r('guest'); });
    if (choice === 'guest') { if (needTerms) { prefs.terms = ACCT.TERMS_V; ACCT.savePrefs(prefs); } show(scr, false); return prefs; }
    accP = ACCT.initAccount();
  }
}

// ---------------------------------------------------------------- arranque de la interfaz
export function initUI(hooks) {
  H = hooks;
  $('dlgYes').addEventListener('click', () => dlgRes?.(true)); $('dlgNo').addEventListener('click', () => dlgRes?.(false));
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg') && !$('dlgNo').disabled) dlgRes?.(false); });
  $('bSetClose').addEventListener('click', closeSettings);
  $('sSet').addEventListener('click', e => { if (e.target === $('sSet')) closeSettings(); });
  addEventListener('keydown', e => { if (e.code !== 'Escape') return; if (dlgRes) { e.stopImmediatePropagation(); dlgRes(false); } else if (!$('sSet').classList.contains('hide')) { e.stopImmediatePropagation(); closeSettings(); } else if (talkS) { e.stopImmediatePropagation(); closeTalk(); } }, true);
  const upd = f => { const p = H.prefs(); f(p); H.setPrefs(p); };
  $('rVol').addEventListener('input', e => upd(p => p.vol = e.target.value / 100));
  $('rSens').addEventListener('input', e => upd(p => p.sens = e.target.value / 100));
  document.querySelectorAll('#segQ [data-q]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('#segQ [data-q]').forEach(x => x.classList.toggle('on', x === b)); upd(p => p.quality = +b.dataset.q); }));
  $('tVib').addEventListener('click', () => upd(p => { p.vib = !p.vib; $('tVib').classList.toggle('on', p.vib); $('tVib').setAttribute('aria-checked', p.vib); if (p.vib) navigator.vibrate?.(30); }));
  $('bSaveNow').addEventListener('click', async () => { $('bSaveNow').disabled = true; $('bSaveNow').textContent = 'Guardando…'; await H.saveNow(); $('bSaveNow').disabled = false; $('bSaveNow').textContent = 'Guardar ahora'; $('setSync').textContent = syncText(); });
  $('bNew').addEventListener('click', () => H.askNewGame());
  $('bRestore').addEventListener('click', () => H.askRestore());
  $('bDelete').addEventListener('click', () => H.askDelete());
  ACCT.onAccount(() => { paintChip(); if (!$('sSet').classList.contains('hide')) $('setSync').textContent = syncText(); });
}
