// Superficies con fotografías reales (asfalto, tierra, hojas, yeso, concreto, teja, madera y fachadas).
// Se aplican por posición en el mundo, así ninguna pared se ve estirada; si no se pudieran cargar, queda la textura de antes.
import * as THREE from 'three';
import { gltf, alivia, sube, CAL } from './modelos.js';
const blanco = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blanco.needsUpdate = true;
const FT = {}, si = { value: 0 }, MED = { asfalto: [.112, .11, .098], tierra: [.286, .234, .138], hojas: [.139, .101, .037], yeso: [.407, .366, .351], yeso2: [.273, .248, .2], concreto: [.093, .095, .089], teja: [.11, .107, .098], tabla: [.082, .058, .044], fa1: [.12, .136, .131], fa2: [.451, .325, .222], fa3: [.428, .267, .152], fa4: [.214, .118, .078], fa5: [.226, .206, .163] };
const foto = n => (FT[n] ||= { c: { value: blanco }, n: { value: blanco } });
// ruido repetible de 256 × 256 en cuatro capas (manchas grandes, medianas y finas): evita que se note el mosaico
const ruido = { value: (() => { const N = 256, d = new Uint8Array(N * N * 4), h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h(i % p, j % p, s), b = h((i + 1) % p, j % p, s), c = h(i % p, (j + 1) % p, s), e = h((i + 1) % p, (j + 1) % p, s); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 4; k++) { let t = 0, a = .5, p = 8; for (let o = 0; o < 5; o++) { t += a * vn(x / N * p, y / N * p, p, k * 9 + o); a *= .55; p *= 2; } d[(y * N + x) * 4 + k] = Math.min(255, Math.max(0, t / 1.07 * 255)); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })() };
export async function prepara(renderer) {
  const an = [1, 4, 8][CAL], max = [512, 1024, 2048][CAL];
  await Promise.all(['t_suelo', 't_muros', 't_fachadas'].map(async a => { const g = await gltf(a); g.scene.traverse(o => { if (!o.isMesh) return; const m = o.material, F = foto(m.name); for (const [k, t] of [['c', m.map], ['n', m.normalMap]]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = k === 'c' ? an : CAL; alivia(t, max); F[k].value = t; } }); }));
  await sube(renderer); si.value = 1;
}
const f = (x, d = 3) => Number(x).toFixed(d), v3 = a => `vec3(${a.map(x => f(x, 4)).join()})`;
// viste un material. o: { t foto, m metros que mide, k fuerza (0…1), modo 'foto' (la foto manda) o 'detalle' (se queda el color y dibujo de antes y la foto le da grano),
//   mez/mezM segunda foto mezclada a manchas, mojado charcos, suelo cambia el giro a manchas, bump relieve, techo sigue la inclinación, tinte cuánto pesa el color por vértice, malla usa las coordenadas de la malla }
export function viste(mat, o) {
  if (mat.userData.piel) return mat; mat.userData.piel = 1; // std() reutiliza materiales del mismo color
  const sola = o.modo === 'foto' && !o.malla && !o.marca; if (sola || o.limpio) { mat.map = mat.normalMap = mat.roughnessMap = null; } // la foto cubre todo: no se lee la textura de antes
  const F = foto(o.t), F2 = o.mez && foto(o.mez), previo = mat.onBeforeCompile, llave = mat.customProgramCacheKey.call(mat), std = mat.isMeshStandardMaterial, k = o.k ?? 1, det = o.modo !== 'foto', bump = o.bump ?? 1;
  mat.onBeforeCompile = function (sh, r) {
    previo.call(this, sh, r); Object.assign(sh.uniforms, { pC: F.c, pN: F.n, pR: ruido, pSi: si }); if (F2) sh.uniforms.pC2 = F2.c;
    sh.vertexShader = 'varying vec3 pW, pG;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vec4 pQ = vec4( transformed, 1. ); vec3 pL = objectNormal;
#ifdef USE_INSTANCING
pQ = instanceMatrix * pQ; pL = mat3( instanceMatrix ) * pL;
#endif
pW = ( modelMatrix * pQ ).xyz; pG = mat3( modelMatrix ) * pL;`);
    const uv = o.malla ? 'pU = vMapUv; if ( aN.x > aN.z ) { pT = vec3( 0., 0., - sign( gN.x ) ); } else { pT = vec3( sign( gN.z ), 0., 0. ); } pB = vec3( 0., 1., 0. );'
      : o.plano ? 'pU = pW.xz; pT = vec3( 1., 0., 0. ); pB = vec3( 0., 0., -1. );'
        : `if ( aN.y > ${o.techo ? '.985' : '.6'} ) { pU = pW.xz; pT = vec3( 1., 0., 0. ); pB = vec3( 0., 0., -1. ); } else { float iy = - pW.y${o.techo ? ' / max( .3, sqrt( 1. - gN.y * gN.y ) )' : ''}; if ( aN.x > aN.z ) { pU = vec2( pW.z * - sign( gN.x ), iy ); pT = vec3( 0., 0., - sign( gN.x ) ); } else { pU = vec2( pW.x * sign( gN.z ), iy ); pT = vec3( sign( gN.z ), 0., 0. ); } pB = ${o.techo ? 'normalize( cross( gN, pT ) )' : 'vec3( 0., 1., 0. )'}; }${o.acostada ? ' pU = pU.yx;' : ''} pU /= ${f(o.m || 2)};`;
    let cuerpo = `vec3 gN = normalize( pG ) * ( gl_FrontFacing ? 1. : -1. ), aN = abs( gN ), pT, pB; vec2 pU; ${uv}${o.plano ? ` pU /= ${f(o.m || 2)};` : ''}
vec4 pZ = texture2D( pR, ${o.malla ? '( pU * .37 )' : '( pW.xz + pW.y * vec2( .7, .43 ) ) * .011'} ); float pV = 0.; vec3 pA = texture2D( pC, pU ).rgb;`;
    if (o.suelo && CAL > 1) cuerpo += ` { float g = smoothstep( .40, .60, texture2D( pR, pW.xz * .037 + .31 ).g ); pA = mix( pA, texture2D( pC, mat2( .8, .6, -.6, .8 ) * pU * .73 + vec2( .37, .11 ) ).rgb, g ); }`;
    if (F2) cuerpo += ` float pX = smoothstep( ${o.mezA || '.46, .60'}, texture2D( pR, pW.xz * .021 + .17 ).b * .72 + pZ.a * .28 ); pA = mix( pA, texture2D( pC2, pU * ${f((o.m || 2) / (o.mezM || o.m || 2))} ).rgb${o.mezK ? ' * ' + v3(o.mezK) : ''}, pX );`;
    cuerpo += ` vec4 pK = texture2D( pN, pU${CAL < 2 ? ', .4' : ''} );`;
    if (det) cuerpo += `${o.gris ? ` diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .3, .59, .11 ) ) ), ${f(o.gris)} * pSi );` : ''} diffuseColor.rgb *= mix( vec3( 1. ), mix( vec3( 1. ), pA / ${v3(MED[o.t])}, ${f(k)} )${o.osc ? ' * ' + v3(o.osc) : ''} * mix( .74, 1.22, pZ.r ) * mix( 1., pK.a, .7 )${o.sucio ? ' * mix( vec3( .50, .46, .40 ), vec3( 1. ), smoothstep( .05, 1.3, pW.y + ( pZ.a - .5 ) * 1.4 ) ) * mix( .70, 1.08, smoothstep( .30, .62, texture2D( pR, vec2( pU.x * .43, pW.y * .035 ) ).g ) )' : ''}, pSi );`;
    else cuerpo += ` pA *= ${v3(o.color || [1, 1, 1])} * mix( ${o.contraste || '.70, 1.20'}, pZ.r ) * mix( 1., pK.a, .8 );${o.mojado ? ` { float pn = pZ.g * .75 + pZ.b * .25; pV = smoothstep( .54, .64, pn ) * .75; pA *= mix( 1., .52, smoothstep( .40, .58, pn ) ) * mix( 1., .75, pV ); }` : ''}
${o.tinte ? `#ifdef USE_COLOR
 { vec3 q = vColor / max( .04, dot( vColor, vec3( .3, .59, .11 ) ) ); float w = dot( vColor, vec3( .3, .59, .11 ) ); pA *= mix( vec3( 1. ), q, ${f(o.tinte)} ) * clamp( w / ${f(o.claro || .2)}, .55, 1.5 ); }
#endif` : ''}
${o.marca ? `{ vec3 d = diffuseColor.rgb; float w = smoothstep( ${o.marca}, dot( d, vec3( .3, .59, .11 ) ) ) * smoothstep( .28, .52, pZ.a * .6 + dot( pA, vec3( 2. ) ) * .5 ); pA = mix( pA, d * .72, w ); }` : ''} ${o.malla ? ' pA *= vColor;' : ''} diffuseColor.rgb = mix( ${sola ? v3(MED[o.t]) : 'diffuseColor.rgb'}, pA, pSi );`;
    let fs = 'varying vec3 pW, pG; uniform sampler2D pC, pN, pR; uniform float pSi;' + (F2 ? ' uniform sampler2D pC2;' : '') + '\n' + sh.fragmentShader.replace('#include <color_fragment>', (o.marca || det || !o.tinte ? '#include <color_fragment>\n' : '') + cuerpo)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec2 q = ( pK.xy * 2. - 1. ) * ${f(bump)} * pSi * ( 1. - pV * .96 ); normal = normalize( normal + mat3( viewMatrix ) * ( pT * q.x + pB * q.y ) ); }`);
    if (std) fs = fs.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.malla ? 'roughnessFactor = mix( roughnessFactor, clamp( pK.b + .16, 0., 1. ), pSi );' : `roughnessFactor = mix( roughnessFactor, clamp( mix( ${det ? 'roughnessFactor * mix( .8, 1.1, pK.b )' : o.rug ? `max( pK.b, ${f(o.rug)} )` : 'pK.b'}, .16, pV ), .05, 1. ), pSi );`}`);
    if (o.copa) fs = fs.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 h = texture2D( pR, pU * .42 ).ba; float b = abs( dot( normalize( gN ), normalize( cameraPosition - pW ) ) ); if ( b < .62 && h.x * .6 + h.y * .4 > .30 + b * .62 ) discard; diffuseColor.rgb *= mix( .55, 1.25, h.y ); }').replace('#include <common>', '#include <common>\n');
    if (o.cielo || o.brillo) fs = fs.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\niblIrradiance *= ${f(o.cielo ?? 1)}; irradiance *= ${f(o.cielo ?? 1)};\n#endif\n#if defined( RE_IndirectSpecular )\nradiance *= ${f(o.brillo ?? o.cielo)};\n#endif`);
    sh.fragmentShader = fs;
  };
  const id = 'piel' + JSON.stringify(o) + llave; mat.customProgramCacheKey = () => id; return mat;
}
// ---- materiales por oficio (los usan la ciudad, el campo y Nueva Aurora)
const D = (t, m, k = .8, x = {}) => mat => viste(mat, { t, m, k, ...x });
export const calle = mat => viste(mat, { t: 'asfalto', m: 3.2, modo: 'foto', suelo: 1, mojado: 1, bump: 1.1 }), calleCampo = mat => viste(mat, { t: 'asfalto', m: 3.2, modo: 'foto', plano: 1, suelo: 1, bump: 1, marca: '.17, .30' });
export const terreno = mat => viste(mat, { t: 'tierra', m: 2.6, modo: 'foto', plano: 1, suelo: 1, mez: 'hojas', mezM: 2.4, mezA: '.57, .74', mezK: [.92, .92, .95], bump: 1.1, tinte: .3, claro: .24, color: [.64, .63, .62] });
export const parque = mat => viste(mat, { t: 'tierra', m: 2.6, modo: 'foto', plano: 1, suelo: 1, mez: 'hojas', mezM: 2.4, mezA: '.57, .74', mezK: [.92, .92, .95], bump: 1.1, color: [.64, .64, .62] });
// paredes y techos de adentro: les llega menos cielo que a la calle
export const adentro = (mat, cielo = .5) => viste(mat, { t: 'yeso', m: 2.8, k: .7, bump: .7, cielo }), pisoAdentro = (mat, t = 'concreto', cielo = .55) => viste(mat, { t, m: 2.2, k: t === 'tabla' ? .3 : .55, bump: .35, cielo, brillo: .5 });
export const banqueta = D('concreto', 2.2, .85, { suelo: 1, bump: .7, osc: [.56, .55, .52] }), raya = mat => viste(mat, { t: 'asfalto', m: 3.2, modo: 'foto', plano: 1, suelo: 1, marca: '.04, .08' }), hoja = mat => viste(mat, { t: 'hojas', m: 1.1, k: .9, bump: 2.4, copa: 1, osc: [1.25, .95, .72] }), muro = D('yeso', 2.8, .9, { bump: 1.1 }), muro2 = D('yeso2', 2.4, .9, { bump: 1.1 }), teja = D('teja', 2.6, .95, { techo: 1, bump: 1.3 }), azotea = mat => viste(mat, { t: 'concreto', m: 2.6, modo: 'foto', suelo: 1, rug: .85, contraste: '.55, 1.25', color: [1.3, 1.24, 1.14] }), madera = D('tabla', 1.5, .8, { bump: .9 }), concreto = D('concreto', 2.2, .75, { bump: .7 }), tierra = D('tierra', 2.4, .8, { plano: 1, suelo: 1 });
// foto de pasto alto para las matas del campo
export function pastoAlto(mat, k) { mat.map = new THREE.TextureLoader().load('./fotos/pasto-alto.webp'); mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 2; mat.color.setRGB(...k); mat.alphaTest = .42; return mat; }
// Nueva Aurora: banquetas, pasto, techos planos y fachadas con foto (doce celdas del mapa de fachadas; los locales de la planta baja siguen dibujados)
export const paredPB = mat => viste(mat, { t: 'yeso2', m: 2.4, k: .95, bump: 1.1, limpio: 1, sucio: 1, osc: [.92, .89, .84] }), paredNA = mat => viste(mat, { t: 'yeso2', m: 2.4, k: .95, bump: 1.1, limpio: 1, osc: [.56, .55, .53] }), casaNA = mat => viste(mat, { t: 'yeso', m: 2.8, k: 1, bump: 1.2, limpio: 1, gris: .45, osc: [.50, .475, .43] }), tejaNA = mat => viste(mat, { t: 'teja', m: 2.6, k: 1, bump: 1.4, techo: 1, limpio: 1, gris: .5, osc: [.78, .76, .74] }), cuarto = (mat, cielo = .42) => viste(mat, { t: 'yeso', m: 2.8, k: .7, bump: .7, cielo });
export const banqueta2 = mat => viste(mat, { t: 'concreto', m: 2.2, k: .85, suelo: 1, bump: .7, osc: [.66, .65, .62] }), pasto2 = mat => viste(mat, { t: 'tierra', m: 2.6, modo: 'foto', plano: 1, suelo: 1, mez: 'hojas', mezM: 2.4, mezA: '.57, .74', mezK: [.92, .92, .95], bump: 1.1, color: [.64, .64, .62] }), techo2 = mat => viste(mat, { t: 'concreto', m: 2.6, modo: 'foto', suelo: 1, tinte: 1, claro: .55, color: [1.5, 1.44, 1.34] });
export const LADO = [256, 384, 512][CAL];
export function aurora(tex) { const i = new Image(); i.onload = () => { const c = tex.image; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height * .75); tex.needsUpdate = true; }; i.src = './fotos/aurora.jpg'; return tex; }
// ---- fachadas de los edificios a los que se entra: [foto, metros de alto de un piso, pisos por foto, ventanas (tramos) por foto, metros ideales por tramo]
const FA = { fa1: [3.7, 6, 3, 5.1], fa2: [3.05, 10, 1, 24], fa3: [3.05, 9, 1, 11.6], fa4: [4.1, 2, 3, 2.45], fa5: [3.35, 6, 14, 1.35] };
const CUAL = { office0: 'fa1', office1: 'fa5', apt0: 'fa2', apt1: 'fa3', brick0: 'fa4', brick1: 'fa4' }, TINTE = { fa1: [[1.5, 1.42, 1.32], [1.15, 1.18, 1.2], [1.75, 1.5, 1.25], [1.3, 1.35, 1.25]], fa2: [[.62, .68, .74], [.85, .8, .74], [.55, .66, .62], [.72, .66, .6]], fa3: [[.55, .7, .92], [.8, .78, .76], [.5, .62, .66], [.68, .66, .64]], fa4: [[1, .95, .9], [.62, .66, .7], [.8, .7, .62], [1.15, 1.2, 1.2]], fa5: [[.95, .92, .88], [.72, .74, .76], [1.05, .95, .82], [.8, .85, .84]] };
export const fachada = clave => CUAL[clave] || null, tinteDe = (n, h) => TINTE[n][Math.floor(h * 3.999)], media = n => MED[n];
const _c = new THREE.Color();
// color de la planta baja: el promedio de la fachada de arriba, un poco más oscuro
export function colorPB(B, si0) { if (!B.ft) return si0; const m = MED[B.ft], t = tinteDe(B.ft, B.ha), k = B.ft === 'fa1' ? 2.1 : 1.35; return _c.setRGB(Math.min(.62, m[0] * t[0] * k), Math.min(.62, m[1] * t[1] * k), Math.min(.62, m[2] * t[2] * k)).getHex(); }
export function matFachada(n) { return viste(new THREE.MeshStandardMaterial({ map: blanco, vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: 1.1 }), { t: n, malla: 1, cielo: 1, brillo: .42, modo: 'foto', bump: 1.15, contraste: '.86, 1.10', color: n === 'fa1' || n === 'fa5' ? [1.45, 1.4, 1.34] : [1.15, 1.12, 1.08] }); }
// coordenadas de una caja (sin tapa ni fondo repetidos): ventanas completas de esquina a esquina y pisos completos de abajo a arriba
export function mapea(g, n, w, h, d, az, tinte) {
  const [ph, pn, tn, tm] = FA[n], uv = g.attributes.uv, pisos = Math.max(1, Math.round(h / ph)) / pn, fase = Math.floor(az * 7.9) / pn, col = new Float32Array(uv.count * 3);
  for (let c = 0; c < 6; c++) { const L = c < 2 ? d : w, tr = Math.max(1, Math.round(L / tm)) / tn, fu = Math.floor((az * 13.7 + c * 2.3) % tn) / tn; for (let v = 0; v < 4; v++) { const i = c * 4 + v; uv.setXY(i, uv.getX(i) * tr + fu, -(uv.getY(i) * pisos + fase)); col.set(tinte, i * 3); } }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
