// Service worker de Último Refugio: guarda el juego en el teléfono para jugar sin internet
// y deja que las actualizaciones lleguen solas.
// - Código (html, js, json): primero intenta la versión nueva de internet; si no hay conexión, usa la guardada.
// - Modelos, texturas y librerías (assets/, lib/, icons/): usa la copia guardada (son pesados y casi no cambian).
//   Si alguno cambia, cámbiale el nombre al archivo para que se descargue de nuevo.
// - Modelos realistas (real/): los baja y guarda descarga.js en su propio almacén (MODELOS); aquí no se tocan ni se borran.
const CACHE = 'ultimo-refugio-50', MODELOS = /^ultimo-refugio-modelos-/;
const CORE = [
  './', 'index.html', 'manifest.webmanifest',
  'js/main.js', 'js/al-dia.js', 'js/guard.js', 'js/lang.js', 'js/en.js', 'js/account.js', 'js/audio.js', 'js/colony.js', 'js/firebase-config.js', 'js/raiders.js', 'js/skills.js',
  'js/terrain.js', 'js/tex.js', 'js/ui.js', 'js/util.js', 'js/vehicles.js', 'js/search.js', 'js/rig.js', 'js/fauna.js', 'js/drive.js', 'js/base.js', 'js/rescue.js', 'js/cine.js', 'js/missions.js', 'js/side.js', 'js/actpose.js', 'js/human.js', 'js/shop.js', 'js/dog.js', 'js/version.js', 'js/world.js', 'js/zombies.js', 'js/metro.js', 'js/citizens.js', 'js/sewer.js', 'js/floor.js',
  'js/animales.js', 'js/armas.js', 'js/cajas.js', 'js/campo.js', 'js/cielo.js', 'js/cuerpo.js', 'js/descarga.js', 'js/gente.js', 'js/iconos.js', 'js/inventario.js', 'js/jugador.js', 'js/modelos.js', 'js/mundo.js', 'js/piel.js', 'js/real.js', 'js/ropa.js', 'js/suelo.js', 'js/vecinos.js',
  'lib/three.module.min.js', 'lib/firebase.js', 'lib/addons/loaders/GLTFLoader.js', 'lib/addons/loaders/RGBELoader.js',
  'lib/addons/objects/Sky.js', 'lib/addons/utils/BufferGeometryUtils.js', 'lib/addons/utils/SkeletonUtils.js',
  'lib/addons/libs/basis/basis_transcoder.js', 'lib/addons/libs/basis/basis_transcoder.wasm', 'lib/addons/libs/basis/hilo.js', 'lib/addons/libs/ktx-parse.module.js', 'lib/addons/libs/meshopt_decoder.module.js', 'lib/addons/libs/zstddec.module.js', 'lib/addons/loaders/KTX2Loader.js', 'lib/addons/math/ColorSpaces.js', 'lib/addons/utils/WorkerPool.js',
  'fotos/ambiente.jpg', 'fotos/aurora.jpg', 'fotos/cielo.jpg', 'fotos/pasto-alto.webp', 'fotos/pasto.webp', 'fotos/prota-f.webp', 'fotos/prota-m.webp',
  'assets/Soldier.glb', 'assets/Michelle.glb', 'assets/rpm.glb', 'assets/Horse.glb', 'assets/Fox.glb',
  'assets/Stork.glb', 'assets/Parrot.glb', 'assets/Flamingo.glb', 'assets/grass.jpg', 'assets/urban.hdr', 'assets/urban.png',
  'assets/sfx/z-growl0.mp3', 'assets/sfx/z-growl1.mp3', 'assets/sfx/z-growl2.mp3', 'assets/sfx/z-growl3.mp3', 'assets/sfx/z-growl4.mp3', 'assets/sfx/z-snarl0.mp3', 'assets/sfx/z-snarl1.mp3', 'assets/sfx/z-snarl2.mp3', 'assets/sfx/z-snarl3.mp3', 'assets/sfx/z-shriek0.mp3', 'assets/sfx/z-shriek1.mp3', 'assets/sfx/z-shriek2.mp3', 'assets/sfx/z-shriek3.mp3', 'assets/sfx/z-chatter0.mp3', 'assets/sfx/z-chatter1.mp3', 'assets/sfx/z-rasp0.mp3', 'assets/sfx/z-rasp1.mp3', 'assets/sfx/dog-bark0.mp3', 'assets/sfx/dog-bark1.mp3', 'assets/sfx/dog-bark2.mp3', 'assets/sfx/dog-bark3.mp3', 'assets/sfx/dog-growl0.mp3', 'assets/sfx/dog-growl1.mp3', 'assets/sfx/dog-snap0.mp3', 'assets/sfx/dog-snap1.mp3',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-64.png',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // uno por uno: si alguno falla, los demás se guardan igual
    await Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && !MODELOS.test(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

const heavy = p => /\/(assets|lib|icons|fotos)\//.test(p);
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return; // Firebase y demás: directo
  if (url.search.includes('b64') || /\/real\//.test(url.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (heavy(url.pathname)) {
      const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit;
      const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
    }
    try {
      const r = await Promise.race([fetch(req, { cache: 'no-cache' }), timeout(6000)]);
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('index.html') : null);
      if (hit) return hit; throw err;
    }
  })());
});
