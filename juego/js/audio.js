// Sonidos sintetizados con Web Audio (sin archivos): disparos, pasos, zombies, ambiente.
let ctx = null, master, sfx, amb, verb, noiseBuf, enabled = true;
const rand = (a, b) => a + Math.random() * (b - a);

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = .9;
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
  startAmbient();
}
export function setSound(on) { enabled = on; if (master) master.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .05); }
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
export function gunshot() {
  if (!ctx || !enabled) return; const t = ctx.currentTime;
  const n = noiseSrc(); const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.setValueAtTime(7000, t); bp.frequency.exponentialRampToValueAtTime(600, t + .18);
  const g = ctx.createGain(); env(g, t, .002, 1.4, .22); n.connect(bp).connect(g); g.connect(sfx); g.connect(verb); n.start(t); n.stop(t + .5);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .15);
  const og = ctx.createGain(); env(og, t, .002, 1.1, .16); o.connect(og).connect(sfx); o.start(t); o.stop(t + .3);
  // casquillo al caer
  setTimeout(() => click(rand(3500, 5200), .05, .12), rand(260, 420));
}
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
export function groan(p) { if (ctx && enabled) voice(p, rand(70, 120), rand(1.1, 2.2), .55); }
export function zombieAttack(p) { if (ctx && enabled) voice(p, rand(140, 210), rand(.45, .7), .9, 1.8); }
export function zombieScream(p) { if (ctx && enabled) voice(p, rand(220, 320), rand(.8, 1.2), .8, 2.2); }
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
  const distant = () => {
    if (enabled) {
      const k = Math.random();
      if (k < .4) siren(); else if (k < .8) crow(); else { const a = Math.random() * 6.28; voice({ x: Math.cos(a) * 60, y: 1.6, z: Math.sin(a) * 60 }, rand(230, 300), 1.4, .5, 2); }
    }
    setTimeout(distant, rand(14000, 30000));
  };
  setTimeout(distant, 6000);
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
export function setIndoor(v) { if (windGain) windGain.gain.setTargetAtTime(v ? .06 : .22, ctx.currentTime, .5); }
