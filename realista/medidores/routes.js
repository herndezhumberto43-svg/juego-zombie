const fs = require('fs'), path = require('path'); const PKG = __dirname + '/pkg/package/examples/jsm', GAME = '/home/user/juego-zombie/juego', RB = '/home/user/microsoft/microsoft-rocketbox/';
const T = { '.wasm': 'application/wasm', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.html': 'text/html' };
module.exports = async p => {
  const send = (r, f) => fs.existsSync(f) ? r.fulfill({ contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  const rel = (r, k) => decodeURIComponent(new URL(r.request().url()).pathname.split(k)[1]);
  await p.route('**/juego/lib/addons/**', r => { const x = rel(r, '/lib/addons/'), l = path.join(GAME, 'lib/addons', x); return fs.existsSync(l) ? r.fallback() : send(r, path.join(PKG, x)); });
  await p.route('**/juego/__g/**', r => send(r, path.join(__dirname, rel(r, '/__g/'))));
  await p.route('**/juego/__rb/**', r => send(r, path.join(RB, rel(r, '/__rb/'))));
};
