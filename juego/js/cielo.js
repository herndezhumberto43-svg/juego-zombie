// Aspecto de película: cielo nublado de fotografía, neblina, luz y el filtro de color (contraste, tonos fríos en sombras y cálidos en luces, grano).
// El filtro va dentro del propio dibujo de cada material: no agrega pasadas, así la tableta casi no lo nota.
import * as THREE from 'three';
const LL = 'ultimo-refugio:cine';
export const CI = { filtro: (() => { try { return localStorage.getItem(LL) !== '0'; } catch { return true; } })() }; let S = null, V = null, f = 0;
const X = THREE.ShaderChunk;
// ---- filtro: exposición con signo menos = sin filtro (se prende y apaga sin volver a compilar nada)
X.tonemapping_pars_fragment = X.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
	float e = abs( toneMappingExposure ); color *= e / .6;
	color = mat3( .59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777 ) * color;
	color = ( color * ( color + .0245786 ) - .000090537 ) / ( color * ( .983729 * color + .432951 ) + .238081 );
	color = clamp( mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) * color, 0., 1. );
	if ( toneMappingExposure > 0. ) {
		vec3 c = sqrt( color ); float l = dot( c, vec3( .299, .587, .114 ) );
		c = mix( vec3( l ), c, .9 ) + mix( vec3( -.010, .002, .016 ), vec3( .020, .009, -.016 ), smoothstep( .15, .75, l ) );
		c = clamp( c, 0., 1. ); c = mix( c, c * c * ( 3. - 2. * c ), .30 );
		c += ( fract( sin( dot( gl_FragCoord.xy + fract( e * 4096. ) * 97., vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5 ) * .026;
		color = clamp( c, 0., 1. ); color *= color;
	}
	return color;
}`);
// ---- neblina: empieza cerca como en una mañana húmeda y se cierra a la misma distancia que antes
X.fog_fragment = X.fog_fragment.replace('1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth )', '1.0 - exp( - max( 0., vFogDepth - 3. ) * fogDensity * ( .55 + .75 * fogDensity * vFogDepth ) )');

// ---- luz de ambiente: los materiales finos la toman de la foto del cielo; los sencillos (campo, pasto, árboles) no pueden, y la reciben como luz de cielo y suelo
X.lights_fragment_begin = X.lights_fragment_begin.replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', `#ifdef STANDARD
			irradiance += .04 * getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		#else
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		#endif`);

const U = { tS: { value: null }, tono: { value: new THREE.Color(1, 1, 1) }, bruma: { value: new THREE.Color(.315, .32, .325) }, giro: { value: .35 }, sol: { value: new THREE.Vector3(0, 1, 0) }, brillo: { value: new THREE.Color(0, 0, 0) }, sunPosition: { value: new THREE.Vector3() }, turbidity: { value: 0 }, rayleigh: { value: 0 }, mieCoefficient: { value: 0 }, mieDirectionalG: { value: 0 } };
// una sola cúpula en lugar del cielo azul y las nubes dibujadas
export function cupula() {
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform sampler2D tS; uniform vec3 tono,bruma,sol,brillo; uniform float giro; varying vec3 d;
      void main(){ vec3 n=normalize(d); float h=max(n.y,.001); vec2 u=vec2(fract(atan(n.z,n.x)*.1591549+giro),1.-acos(h)*.6366198); vec3 c=texture2D(tS,u).rgb*tono; float s=max(0.,dot(n,sol)); c+=brillo*(pow(s,7.)*.35+pow(s,60.)*.5);
      gl_FragColor=vec4(mix(bruma,c,smoothstep(.0,.24,h)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const g = new THREE.SphereGeometry(1, 32, 16); S = new THREE.Mesh(g, m); S.frustumCulled = false; S.renderOrder = 4; S.name = 'cielo';
  new THREE.TextureLoader().load('./fotos/cielo.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; U.tS.value = t; });
  return S;
}
// orilla oscura del lente: una capa fija sobre el juego, debajo de los botones
function orilla() { if (V) return; V = document.createElement('div'); V.id = 'lente'; document.getElementById('game')?.after(V); }
// cambia al instante: el color va por la exposición y la orilla por CSS
export function filtro(si) { CI.filtro = si; orilla(); V.classList.toggle('no', !si); }
// renglón de Ajustes
export function ajuste() { const s = document.getElementById('segCine'); if (!s) return; const B = [...s.children], marca = () => B.forEach(b => b.classList.toggle('on', (b.dataset.ci === '1') === CI.filtro)); marca(); s.addEventListener('click', e => { const b = e.target.closest('[data-ci]'); if (!b) return; filtro(b.dataset.ci === '1'); marca(); try { localStorage.setItem(LL, b.dataset.ci); } catch { /* sin guardado */ } }); }

const c1 = new THREE.Color(), _t = new THREE.Color(), DIA = new THREE.Color(.315, .32, .325), NOCHE = new THREE.Color(.0150, .0185, .0245), TARDE = new THREE.Color(.30, .205, .15), LLUVIA = new THREE.Color(.135, .15, .165);
const mix = (a, b, k) => a + (b - a) * k;
// L: { dt, dia (0 noche, 1 día), dir (hacia el sol), lluvia, rayo, sun, hemi, scene, renderer }
export function luz(L) {
  if (!V) filtro(CI.filtro); const { dia: d, dir, lluvia: r, rayo, sun, hemi, scene, renderer } = L, tarde = Math.min(1, Math.max(0, 1 - Math.abs(dir.y - .16) * 3.6)) * Math.min(1, d * 2.6) * (1 - r);
  sun.intensity = mix(.62, 2.35, d) * (1 - .78 * r); sun.color.setRGB(mix(.5, 1, d), mix(.64, mix(.86, .60, tarde), d), mix(1, mix(.70, .34, tarde), d));
  const am = mix(.27, 1.6, d) * (1 - .38 * r) + rayo * .9; scene.environmentIntensity = am; hemi.intensity = am * 1.75; hemi.color.setRGB(mix(.72, 1, d), mix(.85, 1, d), 1.04); hemi.groundColor.setRGB(.44, .42, .40);
  c1.copy(NOCHE).lerp(DIA, d).lerp(_t.copy(TARDE).multiplyScalar(.35 + .65 * d), tarde * .62).lerp(LLUVIA, r * .6 * d); scene.fog.color.copy(c1); scene.background.copy(c1); U.bruma.value.copy(c1);
  U.tono.value.setRGB(mix(.058, 1.05, d), mix(.064, mix(1.05, .80, tarde), d), mix(.076, mix(1.05, .66, tarde), d)).multiplyScalar(1 - .55 * r).addScalar(rayo * .5);
  U.sol.value.copy(dir); U.brillo.value.setRGB(.95, .50, .20).multiplyScalar(tarde * (1 - r)); U.giro.value = (U.giro.value + L.dt * .00035) % 1;
  f = (f + 1) % 97; const e = mix(1.12, 1, d) + f / 97 / 4096; renderer.toneMappingExposure = CI.filtro ? e : -e; S.visible = true;
}
