// Sonidos sintetizados con Web Audio (sin archivos): disparos, pasos, zombies, ambiente.
let ctx = null, master, sfx, amb, verb, noiseBuf, enabled = true, vol = .9;
const rand = (a, b) => a + Math.random() * (b - a);

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = enabled ? vol : 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  sfx = ctx.createGain(); sfx.connect(master);
  amb = ctx.createGain(); amb.gain.value = .55; amb.connect(master);
  // ruido blanco reutilizable
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // reverberación de calle (impulso generado)
  verb = ctx.createConvolver();
  const L = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const ch = ir.getChannelData(c); for (let i = 0; i < L; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
  verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = .32; verb.connect(vg).connect(master);
  startAmbient(); loadVoices();
}
export function setSound(on) { enabled = on; if (master) master.gain.setTargetAtTime(on ? vol : 0, ctx.currentTime, .05); }
// volumen general 0..1 (ajustes)
export function setVolume(v) { vol = Math.max(0, Math.min(1, v)) * .9; enabled = v > .001; if (master) master.gain.setTargetAtTime(enabled ? vol : 0, ctx.currentTime, .05); }
export const soundOn = () => enabled;
export function suspend(s) { if (!ctx) return; s ? ctx.suspend() : ctx.resume(); }

function noiseSrc() { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; }
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }

// --- oyente 3D ---
export function setListener(pos, fwd) {
  if (!ctx) return; const l = ctx.listener, t = ctx.currentTime;
  if (l.positionX) { l.positionX.setTargetAtTime(pos.x, t, .02); l.positionY.setTargetAtTime(pos.y, t, .02); l.positionZ.setTargetAtTime(pos.z, t, .02);
    l.forwardX.setTargetAtTime(fwd.x, t, .02); l.forwardY.setTargetAtTime(fwd.y, t, .02); l.forwardZ.setTargetAtTime(fwd.z, t, .02); l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
  else { l.setPosition(pos.x, pos.y, pos.z); l.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
}
function panner(p) {
  const pn = ctx.createPanner(); pn.panningModel = 'HRTF'; pn.distanceModel = 'inverse'; pn.refDistance = 2.5; pn.rolloffFactor = 1.3; pn.maxDistance = 80;
  if (pn.positionX) { pn.positionX.value = p.x; pn.positionY.value = p.y; pn.positionZ.value = p.z; } else pn.setPosition(p.x, p.y, p.z);
  pn.connect(sfx); return pn;
}

// --- armas ---
// kind: rifle (seco), pistol (más corto y agudo), shotgun (grave y largo)
export function gunshot(kind = 'rifle') {
  if (!ctx || !enabled) return; const t = ctx.currentTime;
  if (kind === 'crossbow') { // ballesta: chasquido seco de la cuerda y un zumbido corto, casi sin ruido
    click(900, .45, .05); const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(90, t + .18);
    const og = ctx.createGain(); env(og, t, .002, .35, .18); o.connect(og).connect(sfx); o.start(t); o.stop(t + .3); return;
  }
  const K = { rifle: [7000, 600, 1.4, .22, 140, 1.1], pistol: [9000, 900, 1.05, .14, 190, .7], shotgun: [5000, 300, 1.8, .38, 90, 1.5] }[kind] || [7000, 600, 1.4, .22, 140, 1.1];
  const n = noiseSrc(); const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.setValueAtTime(K[0], t); bp.frequency.exponentialRampToValueAtTime(K[1], t + K[3] * .8);
  const g = ctx.createGain(); env(g, t, .002, K[2], K[3]); n.connect(bp).connect(g); g.connect(sfx); g.connect(verb); n.start(t); n.stop(t + .7);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(K[4], t); o.frequency.exponentialRampToValueAtTime(35, t + .15);
  const og = ctx.createGain(); env(og, t, .002, K[5], K[3] * .75); o.connect(og).connect(sfx); o.start(t); o.stop(t + .4);
  // casquillo al caer; la escopeta además corre la corredera
  if (kind === 'shotgun') { setTimeout(() => click(1400, .25, .05), 330); setTimeout(() => click(1900, .25, .05), 470); }
  else setTimeout(() => click(rand(3500, 5200), .05, .12), rand(260, 420));
}
// machetazo: silbido corto
export function swish() {
  if (!ctx || !enabled) return; const t = ctx.currentTime; const n = noiseSrc(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2;
  bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3200, t + .16); const g = ctx.createGain(); env(g, t, .02, .35, .16); n.connect(bp).connect(g).connect(sfx); n.start(t); n.stop(t + .3);
}
export function slash(p) { click(700, .5, .07); setTimeout(() => click(320, .35, .09), 40); }
export function weaponSwap() { click(2400, .12, .03); setTimeout(() => click(1600, .14, .04), 90); }
function click(freq = 3000, vol = .2, dur = .03, dest) {
  if (!ctx) return; const t = ctx.currentTime; const n = noiseSrc(); const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = freq; hp.Q.value = 6;
  const g = ctx.createGain(); env(g, t, .001, vol, dur); n.connect(hp).connect(g).connect(dest || sfx); n.start(t); n.stop(t + dur + .05);
}
export function emptyClick() { if (enabled) click(2400, .35, .04); }
export function reloadSound() {
  if (!ctx || !enabled) return;
  click(1800, .4, .05); setTimeout(() => click(1200, .5, .07), 420); setTimeout(() => { click(2600, .5, .04); setTimeout(() => click(2200, .6, .05), 90); }, 1150);
}

// --- pasos ---
let stepAlt = 0;
export function step(run, indoor) {
  if (!ctx || !enabled) return; const t = ctx.currentTime; stepAlt ^= 1;
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = (indoor ? 520 : 900) + stepAlt * 120 + rand(-60, 60); f.Q.value = 1.4;
  const g = ctx.createGain(); env(g, t, .004, run ? .55 : .32, run ? .09 : .07); n.connect(f).connect(g).connect(sfx); n.start(t); n.stop(t + .2);
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(indoor ? 110 : 80, t); o.frequency.exponentialRampToValueAtTime(40, t + .06);
  const og = ctx.createGain(); env(og, t, .003, run ? .35 : .2, .06); o.connect(og).connect(sfx); o.start(t); o.stop(t + .12);
}

// --- zombies (3D) ---
function voice(p, f0, dur, vol, rough = 1) {
  const t = ctx.currentTime, out = panner(p);
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t);
  o.frequency.linearRampToValueAtTime(f0 * rand(.7, .9), t + dur * .6); o.frequency.linearRampToValueAtTime(f0 * rand(1.0, 1.25), t + dur);
  const lfo = ctx.createOscillator(); lfo.frequency.value = rand(5, 11); const lg = ctx.createGain(); lg.gain.value = f0 * .08 * rough; lfo.connect(lg).connect(o.frequency);
  const n = noiseSrc(); const ng = ctx.createGain(); ng.gain.value = .25 * rough;
  const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.setValueAtTime(rand(450, 700), t); f1.frequency.linearRampToValueAtTime(rand(300, 500), t + dur); f1.Q.value = 3;
  const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = rand(1000, 1400); f2.Q.value = 4;
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(f1); o.connect(f2); n.connect(ng).connect(f1); f1.connect(g); f2.connect(g); g.connect(out);
  [o, lfo, n].forEach(s => { s.start(t); s.stop(t + dur + .1); });
}
// voces de infectado (archivos en assets/sfx): gruñidos, rugidos, alaridos, castañeteo y jadeos.
// Si todavía no cargan (o fallan), se usa la voz sintetizada de respaldo.
const VOX = { growl: 5, snarl: 4, shriek: 4, chatter: 2, rasp: 2, 'dog-bark': 4, 'dog-growl': 2, 'dog-snap': 2 }, VB = {};
function loadVoices() {
  for (const [k, n] of Object.entries(VOX)) { VB[k] = []; for (let i = 0; i < n; i++) {
    fetch(`assets/sfx/${k.startsWith('dog-') ? k : 'z-' + k}${i}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(ab => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no))).then(b => VB[k].push(b)).catch(() => {});
  } }
}
let lastVox = {};
function vox(kind, p, vol, rate = [.9, 1.1], o = {}) {
  const L = VB[kind]; if (!L || !L.length) return false;
  let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === lastVox[kind]) i = (i + 1) % L.length; lastVox[kind] = i;
  const t = ctx.currentTime + (o.delay || 0), s = ctx.createBufferSource(); s.buffer = L[i]; s.playbackRate.value = rand(rate[0], rate[1]);
  const g = ctx.createGain(); g.gain.value = vol; let node = s;
  if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node.connect(f); node = f; }
  node.connect(g); g.connect(o.dest || panner(p)); if (o.verb) { const vg = ctx.createGain(); vg.gain.value = o.verb; g.connect(vg).connect(verb); }
  s.start(t); return true;
}
export function groan(p) { if (!ctx || !enabled) return; const r = Math.random(); if (!(r < .72 ? vox('growl', p, 1.0, [.85, 1.1], { verb: .25 }) : r < .9 ? vox('rasp', p, .9, [.9, 1.1]) : vox('chatter', p, .8, [.92, 1.08]))) voice(p, rand(70, 120), rand(1.1, 2.2), .55); }
export function zombieAttack(p) { if (!ctx || !enabled) return; if (!vox('snarl', p, 1.2, [.9, 1.12], { verb: .2 })) voice(p, rand(140, 210), rand(.45, .7), .9, 1.8); }
export function zombieScream(p) { if (!ctx || !enabled) return; if (!vox('shriek', p, 1.15, [.9, 1.08], { verb: .45 })) voice(p, rand(220, 320), rand(.8, 1.2), .8, 2.2); else if (Math.random() < .5) vox('chatter', p, .6, [.95, 1.05], { delay: rand(.9, 1.3) }); }
export function zombieHit(p, head) {
  if (!ctx || !enabled) return; const t = ctx.currentTime, out = panner(p);
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = head ? 1800 : 900;
  const g = ctx.createGain(); env(g, t, .002, head ? 1.2 : .8, head ? .18 : .12); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + .3);
}
export function bodyFall(p) {
  if (!ctx || !enabled) return; const t = ctx.currentTime + .45, out = panner(p);
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(35, t + .2);
  const g = ctx.createGain(); env(g, t, .005, .9, .25); o.connect(g).connect(out); o.start(t); o.stop(t + .35);
}

// --- jugador ---
export function hurt() {
  if (!ctx || !enabled) return; const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(rand(150, 190), t); o.frequency.linearRampToValueAtTime(110, t + .25);
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2;
  const g = ctx.createGain(); env(g, t, .01, .5, .28); o.connect(f).connect(g).connect(sfx); o.start(t); o.stop(t + .35);
  const n = noiseSrc(); const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 500; const ng = ctx.createGain(); env(ng, t, .002, .6, .12); n.connect(nf).connect(ng).connect(sfx); n.start(t); n.stop(t + .2);
}
let hbT = 0;
export function heartbeat(now, rate) {
  if (!ctx || !enabled || now < hbT) return; hbT = now + rate;
  const beat = dt => { const t = ctx.currentTime + dt; const o = ctx.createOscillator(); o.frequency.setValueAtTime(65, t); o.frequency.exponentialRampToValueAtTime(40, t + .1); const g = ctx.createGain(); env(g, t, .005, .7, .14); o.connect(g).connect(sfx); o.start(t); o.stop(t + .2); };
  beat(0); beat(.22);
}
export function pickup() {
  if (!ctx || !enabled) return; const t = ctx.currentTime;
  [660, 990].forEach((f, i) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = ctx.createGain(); env(g, t + i * .07, .005, .18, .16); o.connect(g).connect(sfx); o.start(t + i * .07); o.stop(t + i * .07 + .25); });
}
export function eat() { if (!ctx || !enabled) return; for (let i = 0; i < 5; i++) setTimeout(() => click(rand(900, 1600), .35, .06), i * 170 + rand(0, 40)); }
export function drink() {
  if (!ctx || !enabled) return;
  for (let i = 0; i < 4; i++) setTimeout(() => { const t = ctx.currentTime; const o = ctx.createOscillator(); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(320, t + .08); const g = ctx.createGain(); env(g, t, .01, .3, .1); o.connect(g).connect(sfx); o.start(t); o.stop(t + .15); }, i * 260);
}
export function bandage() { if (!ctx || !enabled) return; for (let i = 0; i < 3; i++) setTimeout(() => click(rand(4000, 6000), .25, .25), i * 300); }
export function door() {
  if (!ctx || !enabled) return; const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(260, t + .5);
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 8; const g = ctx.createGain(); env(g, t, .05, .12, .5); o.connect(f).connect(g).connect(sfx); o.start(t); o.stop(t + .6);
}
export function locked() { if (enabled) { click(900, .5, .06); setTimeout(() => click(800, .5, .06), 120); } }

// --- ambiente: viento, sirena lejana, cuervos, fogata ---
let fireGain = null, windGain = null;
function startAmbient() {
  const n = noiseSrc(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  const lfo = ctx.createOscillator(); lfo.frequency.value = .07; const lg = ctx.createGain(); lg.gain.value = 260; lfo.connect(lg).connect(lp.frequency);
  windGain = ctx.createGain(); windGain.gain.value = .22; n.connect(lp).connect(windGain).connect(amb); n.start(); lfo.start();
  // fogata (crepitar): ruido filtrado + chasquidos aleatorios
  const fn = noiseSrc(); const fh = ctx.createBiquadFilter(); fh.type = 'bandpass'; fh.frequency.value = 2400; fh.Q.value = .6;
  fireGain = ctx.createGain(); fireGain.gain.value = 0; fn.connect(fh).connect(fireGain).connect(amb); fn.start();
  setInterval(() => { if (fireGain && fireGain.gain.value > .02 && enabled) click(rand(1500, 4000), fireGain.gain.value * 2.2, .02, amb); }, 90);
  // grillos: un tono agudo que se prende y apaga a ritmo (de noche, en el campo)
  const co = ctx.createOscillator(); co.type = 'sine'; co.frequency.value = 4400;
  const cg = ctx.createGain(); cg.gain.value = 0; const pulse = ctx.createOscillator(); pulse.type = 'square'; pulse.frequency.value = 18;
  const pg = ctx.createGain(); pg.gain.value = .5; const pd = ctx.createConstantSource ? ctx.createConstantSource() : null;
  const chirp = ctx.createGain(); chirp.gain.value = 0; pulse.connect(pg).connect(chirp.gain); if (pd) { pd.offset.value = .5; pd.connect(chirp.gain); pd.start(); }
  co.connect(chirp).connect(cg).connect(amb); co.start(); pulse.start(); cricketGain = cg;
  // el canto de los grillos va en ráfagas
  setInterval(() => { if (!cricketGain) return; const t = ctx.currentTime; const v = AMB.crickets * .05; cricketGain.gain.cancelScheduledValues(t); cricketGain.gain.setTargetAtTime(v, t, .05); cricketGain.gain.setTargetAtTime(v * .15, t + rand(.4, .9), .08); }, 1300);
  const distant = () => {
    if (enabled) ambientEvent();
    setTimeout(distant, rand(5000, 11000));
  };
  setTimeout(distant, 4000);
}
// estado del ambiente que manda el juego: hora, lluvia, adentro, qué tan lejos de la ciudad, bosque
const AMB = { day: 1, night: 0, rain: 0, indoor: false, rural: 0, forest: 0, crickets: 0, water: 0 };
let cricketGain = null;
export function setAmbience(o) {
  Object.assign(AMB, o);
  const quiet = (AMB.indoor ? .25 : 1) * (1 - Math.min(1, AMB.rain) * .8);
  AMB.crickets = AMB.night * (.35 + .65 * AMB.rural) * quiet;
  if (windGain && ctx) windGain.gain.setTargetAtTime((AMB.indoor ? .06 : .14 + .1 * AMB.rural + .12 * Math.min(1, AMB.rain)), ctx.currentTime, .8);
}
function ambientEvent() {
  const out = AMB.indoor ? .35 : 1, rain = Math.min(1, AMB.rain);
  const k = Math.random(), rural = AMB.rural, city = 1 - rural;
  if (AMB.day > .5 && rain < .5) {
    // de día: pájaros (más en el campo y el bosque)
    if (k < (.35 + .45 * rural + .2 * AMB.forest) * out) { birdSong(rural > .5 ? 1 : .6); return; }
    if (k < .82 && city > .3 && Math.random() < .5) { cityNoise(); return; }
  } else if (AMB.night > .5) {
    if (rural > .4 && k < .22) { owl(); return; }
    if (AMB.water > .3 && k < .5) { frogs(); return; }
  }
  if (k < .9) { if (Math.random() < .35 + .4 * rural) farDog(); else if (city > .4 && Math.random() < .4) siren(); else crow(); }
  else if (city > .3) cityNoise();
}
// sonidos a lo lejos, sin dirección fija
function far() { const g = ctx.createGain(); g.gain.value = AMB.indoor ? .4 : 1; const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pn) { pn.pan.value = rand(-.9, .9); g.connect(pn).connect(amb); } else g.connect(amb); g.connect(verb); return g; }
function chirpAt(dest, t, f0, f1, dur, vol, type = 'sine') {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); env(g, t, Math.min(.015, dur * .3), vol, dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
}
function birdSong(v) {
  const dest = far(), t0 = ctx.currentTime, kind = Math.floor(rand(0, 4)), base = rand(2400, 4200);
  if (kind === 0) for (let i = 0; i < 4 + rand(0, 5); i++) chirpAt(dest, t0 + i * .11, base, base * 1.4, .07, .05 * v);
  else if (kind === 1) { chirpAt(dest, t0, base * 1.2, base * .8, .35, .05 * v); chirpAt(dest, t0 + .45, base * 1.1, base * .7, .3, .04 * v); }
  else if (kind === 2) for (let i = 0; i < 3; i++) { chirpAt(dest, t0 + i * .5, base, base * 1.6, .12, .045 * v); chirpAt(dest, t0 + i * .5 + .14, base * 1.6, base * .9, .15, .04 * v); }
  else { const f = rand(1400, 1900); chirpAt(dest, t0, f, f * .9, .5, .045 * v, 'triangle'); chirpAt(dest, t0 + .6, f * 1.1, f, .45, .04 * v, 'triangle'); }
  if (Math.random() < .5) setTimeout(() => enabled && birdSong(v * .7), rand(900, 2200));
}
function owl() { const dest = far(), t = ctx.currentTime, f = rand(330, 390); chirpAt(dest, t, f, f * .92, .35, .06); chirpAt(dest, t + .55, f, f * .9, .22, .05); chirpAt(dest, t + .85, f * 1.02, f * .88, .6, .06); }
function frogs() { const dest = far(); const t = ctx.currentTime; for (let i = 0; i < 6 + rand(0, 6); i++) chirpAt(dest, t + i * rand(.2, .4), rand(500, 700), rand(300, 400), .12, .05, 'square'); }
function farDog() {
  // ladridos lejanos: muestras de ladrido reales con filtro de distancia; respaldo sintetizado si no cargaron
  if (VB['dog-bark'] && VB['dog-bark'].length) { const dest = far(), n = 1 + Math.floor(rand(0, 4)), r = rand(.9, 1.1); let d = 0; for (let i = 0; i < n; i++) { vox('dog-bark', null, .09, [r * .97, r * 1.03], { dest, lp: rand(1400, 2200), delay: d }); d += rand(.38, .6); } return; }
  const dest = far(), t = ctx.currentTime, n = 2 + Math.floor(rand(0, 4)), f = rand(420, 600); for (let i = 0; i < n; i++) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t + i * .32); o.frequency.exponentialRampToValueAtTime(f * .6, t + i * .32 + .14); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 1.4; const g = ctx.createGain(); env(g, t + i * .32, .01, .035, .14); o.connect(bp).connect(g).connect(dest); o.start(t + i * .32); o.stop(t + i * .32 + .2); } }
// ciudad muerta: metal que cruje, una alarma de carro lejana o un vidrio
function cityNoise() {
  const dest = far(), t = ctx.currentTime, k = Math.random();
  if (k < .45) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(rand(90, 140), t); o.frequency.linearRampToValueAtTime(rand(60, 90), t + 1.4); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 6; const g = ctx.createGain(); env(g, t, .3, .03, 1.2); o.connect(bp).connect(g).connect(dest); o.start(t); o.stop(t + 1.6); }
  else if (k < .75) { for (let i = 0; i < 8; i++) { chirpAt(dest, t + i * .5, 1100, 1100, .22, .018, 'square'); chirpAt(dest, t + i * .5 + .25, 800, 800, .22, .018, 'square'); } }
  else { const n = noiseSrc(); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; const g = ctx.createGain(); env(g, t, .005, .03, .4); n.connect(hp).connect(g).connect(dest); n.start(t); n.stop(t + .5); }
}
function siren() {
  const t = ctx.currentTime, d = 6; const o = ctx.createOscillator(); o.type = 'triangle';
  for (let i = 0; i < 6; i++) { o.frequency.setValueAtTime(620, t + i); o.frequency.linearRampToValueAtTime(880, t + i + .5); o.frequency.linearRampToValueAtTime(620, t + i + 1); }
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200; const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + 1.5); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(f).connect(g); g.connect(amb); g.connect(verb); o.start(t); o.stop(t + d + .1);
}
function crow() {
  for (let i = 0; i < 3; i++) {
    const t = ctx.currentTime + i * .45; const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(rand(520, 640), t); o.frequency.linearRampToValueAtTime(rand(380, 450), t + .25);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3; const g = ctx.createGain(); env(g, t, .02, .07, .26); o.connect(f).connect(g); g.connect(amb); g.connect(verb); o.start(t); o.stop(t + .32);
  }
}
export function setFire(v) { if (fireGain) fireGain.gain.setTargetAtTime(v * .25, ctx.currentTime, .3); }
export function setIndoor(v) { setAmbience({ indoor: !!v }); }

// grito lejano de infectado: largo, desgarrado, con eco de calle
export function scream(p) {
  if (!ctx || !enabled) return; if (vox('shriek', p, 1.4, [.82, .98], { lp: rand(1800, 2800), verb: 1.1 })) return; const t = ctx.currentTime, out = panner(p); const d = rand(1.4, 2.3);
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9, t + .12); g.gain.setValueAtTime(.8, t + d * .55); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  const f0 = rand(330, 450);
  for (const det of [1, 1.013, .5]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * det * .8, t); o.frequency.linearRampToValueAtTime(f0 * det * 1.35, t + d * .3); o.frequency.linearRampToValueAtTime(f0 * det * .7, t + d);
    const lfo = ctx.createOscillator(); lfo.frequency.value = rand(14, 24); const lg = ctx.createGain(); lg.gain.value = f0 * .05; lfo.connect(lg).connect(o.frequency);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = det === .5 ? 700 : rand(1300, 1900); f.Q.value = 2.5;
    o.connect(f).connect(g); o.start(t); o.stop(t + d + .1); lfo.start(t); lfo.stop(t + d + .1);
  }
  const n = noiseSrc(); const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2500; nf.Q.value = 1; const ng = ctx.createGain(); ng.gain.value = .35;
  n.connect(nf).connect(ng).connect(g); n.start(t); n.stop(t + d + .1);
  g.connect(out); const vs = ctx.createGain(); vs.gain.value = .9; g.connect(vs).connect(verb);
}
// tiroteo lejano: ráfaga apagada por la distancia
export function distantShots(p) {
  if (!ctx || !enabled) return; const out = panner(p); const k = 2 + Math.floor(Math.random() * 5);
  for (let i = 0; i < k; i++) {
    const t = ctx.currentTime + i * rand(.12, .35);
    const n = noiseSrc(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = rand(700, 1100);
    const g = ctx.createGain(); env(g, t, .003, 1.2, .3); n.connect(lp).connect(g); g.connect(out); g.connect(verb); n.start(t); n.stop(t + .5);
  }
}
// salpicadura de sangre / impacto húmedo
export function splat(p) {
  if (!ctx || !enabled) return; const t = ctx.currentTime, out = panner(p);
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(200, t + .2);
  const g = ctx.createGain(); env(g, t, .003, .6, .22); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + .3);
}
// impacto de bala en pared
export function ricochet(p) {
  if (!ctx || !enabled) return; const t = ctx.currentTime, out = panner(p);
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = rand(1800, 3200); f.Q.value = 2;
  const g = ctx.createGain(); env(g, t, .001, .5, .08); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + .15);
  if (Math.random() < .25) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(rand(2500, 3500), t); o.frequency.exponentialRampToValueAtTime(rand(700, 1000), t + .35); const og = ctx.createGain(); env(og, t, .005, .08, .35); o.connect(og).connect(out); o.start(t); o.stop(t + .4); }
}
// vidrio que cruje al pisar / romper
export function glass(p) {
  if (!ctx || !enabled) return; for (let i = 0; i < 6; i++) setTimeout(() => click(rand(4000, 8000), .25, .05), i * rand(20, 60));
}

// --- trabajo: hacha, árbol cayendo, escombros, martillo, radio ---
export function chop(p) {
  if (!ctx || !enabled) return; const t = ctx.currentTime, out = p ? panner(p) : sfx;
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(rand(210, 260), t); o.frequency.exponentialRampToValueAtTime(90, t + .09);
  const g = ctx.createGain(); env(g, t, .002, .9, .12); o.connect(g).connect(out); o.start(t); o.stop(t + .2);
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = rand(1100, 1500); f.Q.value = 3;
  const ng = ctx.createGain(); env(ng, t, .001, .7, .07); n.connect(f).connect(ng).connect(out); if (!p) ng.connect(verb); n.start(t); n.stop(t + .15);
}
export function treeFall(p) {
  if (!ctx || !enabled) return; const t = ctx.currentTime, out = panner(p);
  // crujido de la madera
  for (let i = 0; i < 7; i++) { const tt = t + i * .09 + rand(0, .04); const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = rand(500, 900); f.Q.value = 9; const g = ctx.createGain(); env(g, tt, .005, .5, .08); n.connect(f).connect(g).connect(out); n.start(tt); n.stop(tt + .12); }
  // golpe contra el suelo y ramas
  const tt = t + 1.25; const o = ctx.createOscillator(); o.frequency.setValueAtTime(70, tt); o.frequency.exponentialRampToValueAtTime(28, tt + .45);
  const g = ctx.createGain(); env(g, tt, .01, 1.4, .6); o.connect(g).connect(out); o.start(tt); o.stop(tt + .7);
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; const ng = ctx.createGain(); env(ng, tt, .01, .8, .9); n.connect(f).connect(ng).connect(out); n.start(tt); n.stop(tt + 1);
}
export function scrape() {
  if (!ctx || !enabled) return; const t = ctx.currentTime;
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(rand(300, 500), t); f.frequency.linearRampToValueAtTime(rand(700, 1100), t + .35); f.Q.value = 2;
  const g = ctx.createGain(); env(g, t, .04, .45, .35); n.connect(f).connect(g).connect(sfx); n.start(t); n.stop(t + .5);
  setTimeout(() => click(rand(500, 800), .5, .08), rand(250, 380));
}
export function hammer(p) {
  if (!ctx || !enabled) return; const t = ctx.currentTime, out = p ? panner(p) : sfx;
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(rand(380, 460), t); o.frequency.exponentialRampToValueAtTime(160, t + .05);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; const g = ctx.createGain(); env(g, t, .001, .45, .07); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + .1);
}
export function radio() {
  if (!ctx || !enabled) return; const t = ctx.currentTime;
  // estática que sube y baja, con "voz" filtrada
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .05); g.gain.setValueAtTime(.25, t + 2.2); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6);
  n.connect(f).connect(g).connect(sfx); n.start(t); n.stop(t + 2.7);
  for (let i = 0; i < 9; i++) { const tt = t + .3 + i * .2 + rand(0, .06); const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(rand(140, 230), tt); o.frequency.linearRampToValueAtTime(rand(120, 200), tt + .16);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(900, 1500); bp.Q.value = 4; const og = ctx.createGain(); env(og, tt, .02, .12, .14); o.connect(bp).connect(og).connect(sfx); o.start(tt); o.stop(tt + .2); }
  click(2600, .4, .03);
}
export function fireStart() {
  if (!ctx || !enabled) return; const t = ctx.currentTime;
  const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3000, t + .6);
  const g = ctx.createGain(); env(g, t, .3, .5, .9); n.connect(f).connect(g).connect(sfx); n.start(t); n.stop(t + 1.4);
}

// disparo de otra persona (saqueador, guardia): seco, con eco y según la distancia
export function npcShot(p) {
  if (!ctx || !enabled) return; const t = ctx.currentTime, out = panner(p);
  const n = noiseSrc(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(500, t + .16);
  const g = ctx.createGain(); env(g, t, .002, 1.6, .2); n.connect(lp).connect(g); g.connect(out); g.connect(verb); n.start(t); n.stop(t + .4);
}
// bala que pasa cerca (zumbido corto)
export function whiz() {
  if (!ctx || !enabled) return; const t = ctx.currentTime; const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4;
  f.frequency.setValueAtTime(rand(3000, 4200), t); f.frequency.exponentialRampToValueAtTime(900, t + .12); const g = ctx.createGain(); env(g, t, .004, .25, .1); n.connect(f).connect(g).connect(sfx); n.start(t); n.stop(t + .2);
}
// lluvia: ruido continuo filtrado + gotas sueltas; v de 0 a 1 (bajo techo se oye apagada)
let rainGain = null, rainLP = null, rainV = 0, rainIn = false;
function ensureRain() {
  if (rainGain || !ctx) return;
  const n = noiseSrc(); rainLP = ctx.createBiquadFilter(); rainLP.type = 'lowpass'; rainLP.frequency.value = 5200;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380;
  rainGain = ctx.createGain(); rainGain.gain.value = 0; n.connect(hp).connect(rainLP).connect(rainGain).connect(amb); n.start();
  setInterval(() => { if (rainV > .05 && enabled) for (let i = 0; i < 3; i++) click(rand(2500, 7000), rainV * (rainIn ? .05 : .12), .015, amb); }, 70);
}
export function setRain(v, indoor) {
  if (!ctx) return; ensureRain(); rainV = v; rainIn = indoor; const t = ctx.currentTime;
  rainGain.gain.setTargetAtTime(v * (indoor ? .25 : .55), t, .8); rainLP.frequency.setTargetAtTime(indoor ? 900 : 5200, t, .4);
}
// trueno lejano: retumbo grave
export function thunder(near) {
  if (!ctx || !enabled) return; const t = ctx.currentTime + (near ? .1 : rand(.5, 2.2)); const d = rand(2.5, 4.5);
  const n = noiseSrc(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(near ? 900 : 320, t); lp.frequency.exponentialRampToValueAtTime(80, t + d);
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(near ? 1.2 : .7, t + .08); g.gain.exponentialRampToValueAtTime(.35, t + .6); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  n.connect(lp).connect(g); g.connect(amb); g.connect(verb); n.start(t); n.stop(t + d + .1);
}
// golpes contra la cerca de la zona segura
export function fenceHit(p) { if (!ctx || !enabled) return; const t = ctx.currentTime, out = panner(p); const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(rand(90, 140), t); o.frequency.exponentialRampToValueAtTime(50, t + .12); const g = ctx.createGain(); env(g, t, .003, .5, .14); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + .2); click(rand(1200, 2000), .3, .05); }

// ---- animales (sintetizados): ladrido, gruñido, mordida, graznido, mugido, cacareo, gruñido de cerdo
function tone(p, type, f0, f1, dur, vol, fc, q = 2, delay = 0, trem = 0) {
  const t = ctx.currentTime + delay, out = panner(p); const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.03, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  if (trem) { const l = ctx.createOscillator(); l.frequency.value = trem; const lg = ctx.createGain(); lg.gain.value = vol * .6; l.connect(lg).connect(g.gain); l.start(t); l.stop(t + dur + .05); }
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
}
export function animal(kind, p) {
  if (!ctx || !enabled || !p) return;
  // perro: muestras de ladrido/gruñido/mordida (voz de perro sintetizada fuera de línea); respaldo con tonos si no cargaron
  if (kind === 'bark' && VB['dog-bark'] && VB['dog-bark'].length) { const n = 1 + Math.floor(rand(0, 3)), r = rand(.92, 1.08); let d = 0; for (let i = 0; i < n; i++) { vox('dog-bark', p, 1.0, [r * .96, r * 1.04], { delay: d, verb: .12 }); d += rand(.3, .45); } return; }
  if (kind === 'growl' && vox('dog-growl', p, .9, [.9, 1.08], { verb: .1 })) return;
  if (kind === 'bite' && vox('dog-snap', p, 1.0, [.95, 1.08])) { click(2200, .5, .04); return; }
  if (kind === 'bark') { const n = 1 + Math.floor(rand(0, 3)), f = rand(380, 620); for (let i = 0; i < n; i++) { tone(p, 'sawtooth', f, f * .6, .13, .7, f * 1.6, 1.5, i * rand(.18, .26)); } }
  else if (kind === 'growl') tone(p, 'sawtooth', rand(85, 110), rand(70, 90), rand(.9, 1.4), .55, 380, 1.2, 0, rand(22, 30));
  else if (kind === 'bite') { tone(p, 'square', 900, 300, .06, .5, 1200, 2); click(2200, .5, .04); }
  else if (kind === 'caw') { const n = 2 + Math.floor(rand(0, 2)); for (let i = 0; i < n; i++) tone(p, 'sawtooth', rand(700, 900), rand(450, 600), .22, .45, 1300, 3, i * .32, 40); }
  else if (kind === 'moo') tone(p, 'sawtooth', rand(140, 170), rand(95, 115), rand(1.2, 1.8), .6, 500, 1.4);
  else if (kind === 'cluck') { const n = 2 + Math.floor(rand(0, 4)); for (let i = 0; i < n; i++) tone(p, 'triangle', rand(650, 900), rand(500, 600), .07, .35, 900, 2, i * rand(.1, .18)); }
  else if (kind === 'oink') tone(p, 'sawtooth', rand(220, 280), rand(160, 200), .25, .45, 700, 2, 0, 35);
  else if (kind === 'deer') tone(p, 'sawtooth', rand(500, 650), rand(300, 400), .35, .3, 900, 3);
}

// ---- vehículos: motor (sube de tono con la velocidad), arranque, choque, atropello y claxon
let eng = null;
export function engine(level) {
  if (!ctx) return;
  if (level < 0 || !enabled) { if (eng) { eng.g.gain.setTargetAtTime(0, ctx.currentTime, .15); } return; }
  if (!eng) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square';
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 2;
    const n = noiseSrc(), nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 160; nf.Q.value = 1; const ng = ctx.createGain(); ng.gain.value = .35;
    const g = ctx.createGain(); g.gain.value = 0; const m2 = ctx.createGain(); m2.gain.value = .5;
    o1.connect(lp); o2.connect(m2).connect(lp); n.connect(nf).connect(ng).connect(lp); lp.connect(g).connect(sfx);
    o1.start(); o2.start(); n.start(); eng = { o1, o2, lp, g };
  }
  const t = ctx.currentTime, f = 38 + level * 95;
  eng.o1.frequency.setTargetAtTime(f, t, .08); eng.o2.frequency.setTargetAtTime(f * .5, t, .08); eng.lp.frequency.setTargetAtTime(380 + level * 900, t, .1); eng.g.gain.setTargetAtTime(.09 + level * .07, t, .1);
}
export function vehicle(kind, p, imp = 0) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime;
  if (kind === 'start') { for (let i = 0; i < 4; i++) setTimeout(() => click(rand(120, 200), .4, .08), i * 110); }
  else if (kind === 'stop') click(300, .3, .05);
  else if (kind === 'crash' || kind === 'thud') {
    const out = panner(p), n = noiseSrc(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 'crash' ? 1800 : 500;
    const g = ctx.createGain(); const v = kind === 'crash' ? Math.min(1.2, .4 + imp * .04) : .7; env(g, t, .005, v, kind === 'crash' ? .5 : .18); n.connect(lp).connect(g).connect(out); n.start(t); n.stop(t + .7);
    if (kind === 'crash') { click(rand(700, 1100), .6, .12); setTimeout(() => glass(p), 60); }
  }
  else if (kind === 'horn') { for (const f of [392, 494]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .03); g.gain.setValueAtTime(.18, t + .55); g.gain.exponentialRampToValueAtTime(.0001, t + .65); o.connect(lp).connect(g); g.connect(sfx); g.connect(verb); o.start(t); o.stop(t + .7); } }
}
// helicóptero: golpeteo de las aspas (ruido modulado) que se oye más fuerte al acercarse
let heliN = null;
export function heli(level, dist) {
  if (!ctx) return;
  if (level < 0 || !enabled) { if (heliN) heliN.g.gain.setTargetAtTime(0, ctx.currentTime, .3); return; }
  if (!heliN) {
    const n = noiseSrc(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const chop = ctx.createGain(); chop.gain.value = .5; const lfo = ctx.createOscillator(); lfo.frequency.value = 17; const lg = ctx.createGain(); lg.gain.value = .5; lfo.connect(lg).connect(chop.gain);
    const g = ctx.createGain(); g.gain.value = 0; n.connect(lp).connect(chop).connect(g); g.connect(sfx); g.connect(verb); n.start(); lfo.start(); heliN = { g, lp };
  }
  const near = Math.max(0, 1 - dist / 700), t = ctx.currentTime;
  heliN.g.gain.setTargetAtTime(level * (.08 + near * .9), t, .2); heliN.lp.frequency.setTargetAtTime(300 + near * 700, t, .3);
}
// ---- música del final (archivos en assets/music): se carga antes y suena por encima de todo
const musicBufs = {}; let musicN = null, musicTok = 0;
export function loadMusic(name) {
  if (!ctx) return Promise.resolve(null);
  return musicBufs[name] ||= fetch(`assets/music/${name}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej))).catch(e => { console.warn('música', name, e); delete musicBufs[name]; return null; });
}
// offset: segundos desde donde empezar (o una función que lo da cuando ya cargó, para no perder el paso)
export async function playMusic(name, offset = 0, vol = 1) {
  if (!ctx) return false; const tok = ++musicTok; stopMusic(.3, true);
  const buf = await loadMusic(name); if (!buf || tok !== musicTok) return false;
  const off = Math.max(0, typeof offset === 'function' ? offset() : offset); if (off >= buf.duration - .1) return false;
  const s = ctx.createBufferSource(); s.buffer = buf; const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(master); s.start(0, off);
  musicN = { s, g, t0: ctx.currentTime - off, dur: buf.duration }; return true;
}
export function stopMusic(fade = 1, keepTok) {
  if (!keepTok) musicTok++; if (!musicN || !ctx) return; const { s, g } = musicN, t = ctx.currentTime; musicN = null;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); try { s.stop(t + fade + .05); } catch (e) { }
}
export function musicTime() { if (!musicN || !ctx) return -1; const k = ctx.currentTime - musicN.t0; return k > musicN.dur ? -1 : k; }
// baja el ambiente y los efectos (durante la escena final)
export function duck(k) { if (!ctx) return; const t = ctx.currentTime; amb.gain.setTargetAtTime(.55 * k, t, .4); sfx.gain.setTargetAtTime(k, t, .4); }
