// Estudio compartido: luz, papel de fondo, materiales y acabado de imagen.
// Cada escena lo usa igual, para que todas parezcan fotografiadas en el mismo lugar.
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

// Three trae 5 muestras por sombra; con 16 la penumbra se ve de estudio y no de videojuego.
const trozo = THREE.ShaderChunk.shadowmap_pars_fragment;
const suave = trozo.replace(/shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, `shadow = 0.0;
  for ( int i = 0; i < 16; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );
  shadow /= 16.0;`);
console.assert(suave !== trozo, 'El parche de sombras ya no aplica en esta versión de Three');
THREE.ShaderChunk.shadowmap_pars_fragment = suave;

export const mezcla = THREE.MathUtils.lerp;
export const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (x, a, b) => limitar((x - a) / (b - a));
export const suavizar = (x) => x * x * x * (x * (x * 6 - 15) + 10);
export const ir = (x, a, b) => suavizar(tramo(x, a, b));
// Azar repetible: la misma escena sale idéntica en cada visita y en cada captura.
export const azar = (semilla) => () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Curva de cámara por fotogramas clave: [[p, [x,y,z], [mirar x,y,z], lente], ...]
export function recorrido(claves) {
  const pos = new THREE.Vector3(), mira = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  return (p) => {
    let i = claves.findIndex((c) => c[0] > p);
    if (i === -1) i = claves.length;
    const c0 = claves[Math.max(0, i - 1)], c1 = claves[Math.min(claves.length - 1, i)];
    const k = c0 === c1 ? 0 : suavizar(tramo(p, c0[0], c1[0]));
    pos.lerpVectors(a.fromArray(c0[1]), b.fromArray(c1[1]), k);
    mira.lerpVectors(a.fromArray(c0[2]), b.fromArray(c1[2]), k);
    return { pos, mira, lente: mezcla(c0[3], c1[3], k) };
  };
}

// Paneles de luz alrededor del objeto: es lo que se refleja en el metal y el vidrio.
export function luzDeEstudio(renderer, { fondo = '#8d9296', paneles }) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ color: fondo, side: THREE.BackSide })));
  for (const { en, tam, fuerza = 4, color = '#ffffff' } of paneles) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...tam), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza), side: THREE.DoubleSide }));
    m.position.set(...en); m.lookAt(0, 0, 0); s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer);
  const t = g.fromScene(s, 0.02).texture;
  g.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return t;
}

// Varias luces con sombra repartidas en cúpula: juntas imitan una caja de luz enorme
// y oscurecen los rincones, sin una pasada extra de oclusión ambiental.
export function cupula(escena, { movil, fuerza = 3, radio = 12, area = 4, centro = [0, 0, 0], clave = 0.4, dir = [-4, 9, 5], borroso = 9, lejos = 30 }) {
  const grupo = new THREE.Group(), n = movil ? 2 : 5;
  const poner = (x, y, z, f, r, mapa) => {
    const l = new THREE.DirectionalLight('#ffffff', f);
    l.position.set(x, y, z).normalize().multiplyScalar(radio).add(new THREE.Vector3(...centro));
    l.target.position.set(...centro);
    l.castShadow = true;
    l.shadow.mapSize.set(mapa, mapa);
    Object.assign(l.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 0.5, far: lejos });
    l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.radius = r;
    grupo.add(l, l.target);
    return l;
  };
  const principal = poner(...dir, fuerza * clave, borroso * 0.55, movil ? 1024 : 2048);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.7;
    poner(Math.cos(a) * 0.9, 1.05, Math.sin(a) * 0.9, (fuerza * (1 - clave)) / n, borroso, 1024);
  }
  escena.add(grupo);
  return { grupo, principal };
}

// Papel continuo: piso y pared en una sola curva, como en un estudio de fotografía.
export function papel(color, { ancho = 400, piso = 60, curva = 9, alto = 34, atras = 9 } = {}) {
  const perfil = [[piso, 0]];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; perfil.push([-atras - Math.sin(a) * curva, curva - Math.cos(a) * curva]); }
  perfil.push([-atras - curva, alto]);
  const v = [], ind = [];
  perfil.forEach(([z, y]) => v.push(-ancho / 2, y, z, ancho / 2, y, z));
  for (let i = 0; i < perfil.length - 1; i++) { const k = i * 2; ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ind); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, envMapIntensity: 0.35, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

export function contorno(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

// Placa de esquinas redondas con bisel, centrada, con la textura estirada sobre la cara.
export function placa(w, h, r, grosor, bisel = Math.min(grosor * 0.35, 0.02), pasos = 4, recorte) {
  const forma = contorno(w, h, r);
  let g = new THREE.ExtrudeGeometry(forma, { depth: Math.max(grosor - bisel * 2, 1e-4), bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: pasos, curveSegments: 14 });
  g.translate(0, 0, -(grosor / 2 - bisel));
  g = toCreasedNormals(g, 0.6);
  const p = g.attributes.position, uv = g.attributes.uv, [u0, v0, u1, v1] = recorte ?? [0, 0, 1, 1];
  for (let i = 0; i < p.count; i++) uv.setXY(i, mezcla(u0, u1, p.getX(i) / w + 0.5), mezcla(v0, v1, p.getY(i) / h + 0.5));
  return g;
}
export { mergeVertices };

export function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibujar(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Grano fino para que metal y plástico no se vean perfectos.
let grano;
export function texturaGrano() {
  if (grano) return grano;
  const r = azar(7), n = 256, d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const v = 150 + r() * 105; d.set([v, v, v, 255], i * 4); }
  grano = new THREE.DataTexture(d, n, n); grano.wrapS = grano.wrapT = THREE.RepeatWrapping;
  grano.magFilter = THREE.LinearFilter; grano.minFilter = THREE.LinearMipmapLinearFilter; grano.generateMipmaps = true;
  grano.repeat.set(9, 9); grano.needsUpdate = true;
  return grano;
}
export const aluminio = (color = '#d3d6d9', extra = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.42, roughnessMap: texturaGrano(), ...extra });

// Ruido compartido por los sombreadores.
export const RUIDO = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = mat2(1.6,1.2,-1.2,1.6) * p; a *= .5; } return s; }`;

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';
const PROF = `uniform sampler2D prof; uniform float cerca, lejos, enfoque, apertura;
  float metros(vec2 u){ float d = texture2D(prof, u).r; return cerca * lejos / (lejos - d * (lejos - cerca)); }
  float circulo(float z){ return clamp(apertura * (z - enfoque) / max(z, .001), -1., 1.); }`; // desenfoque de lente real: crece con la distancia al plano enfocado

// La cámara: exposición en alto rango, desenfoque óptico, halo, rayos de sol y revelado de película.
export function camaraOscura(renderer, movil) {
  const media = { type: THREE.HalfFloatType, depthBuffer: false };
  const A = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: movil ? 2 : 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  const B = new THREE.WebGLRenderTarget(1, 1, media), C = new THREE.WebGLRenderTarget(1, 1, media);
  const D = new THREE.WebGLRenderTarget(1, 1, { ...media, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const u = {
    nitida: { value: A.texture }, prof: { value: A.depthTexture }, mitad: { value: B.texture }, suave: { value: C.texture }, halo: { value: D.texture },
    cerca: { value: 0.1 }, lejos: { value: 400 }, enfoque: { value: 8 }, apertura: { value: 0 }, radio: { value: 10 }, tam: { value: new THREE.Vector2(1, 1) },
    tiempo: { value: 0 }, vineta: { value: 0.3 }, granoF: { value: 0.03 }, brillo: { value: 0.06 }, expone: { value: 1 }, pelicula: { value: 1 }, fundido: { value: 0 },
    sol: { value: new THREE.Vector3(0.5, 0.5, 0) }, toneMappingExposure: { value: 1 },
  };
  const paso = (fragmentShader, defines = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }));
  const reducir = paso(`varying vec2 vUv; uniform sampler2D nitida; ${PROF} void main(){ vec3 c = min(texture2D(nitida, vUv).rgb, vec3(24.)); gl_FragColor = vec4(c, circulo(metros(vUv))); }`);
  // Un solo recorrido en espiral (Gustafsson): lo cercano desborda sobre lo nítido y lo nítido no mancha el fondo.
  const desenfocar = paso(`varying vec2 vUv; uniform sampler2D mitad; uniform vec2 tam; uniform float radio;
    void main(){
      vec4 c = texture2D(mitad, vUv); float mio = abs(c.a) * radio, r = SALTO, cerca = 0., n = 1., a = 0.; vec3 s = c.rgb; vec2 px = 2. / tam;
      for (int i = 0; i < 160; i++) {
        if (r >= radio) break; a += 2.39996323; vec4 q = texture2D(mitad, vUv + vec2(cos(a), sin(a)) * px * r); float t = abs(q.a) * radio;
        if (q.a > c.a) t = min(t, mio * 2.); float m = smoothstep(r - .7, r + .7, t);
        s += mix(s / n, q.rgb, m); cerca += m * step(q.a, c.a - .03) * step(q.a, 0.); n += 1.; r += SALTO / r;
      }
      gl_FragColor = vec4(s / n, max(smoothstep(.35, 1.5, mio), clamp(cerca / n * 2.4, 0., 1.)));
    }`, { SALTO: movil ? '2.2' : '1.25' });
  const rayos = paso(`varying vec2 vUv; uniform sampler2D suave, prof; uniform vec3 sol; void main(){
      vec3 c = texture2D(suave, vUv).rgb; vec3 g = vec3(0.);
      if (sol.z > .001) { vec2 d = (sol.xy - vUv) / 28. * .9; vec2 q = vUv + d * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453); float f = 1.; for (int i = 0; i < 28; i++) { float cielo = step(.99999, texture2D(prof, q).r); g += min(texture2D(suave, q).rgb, vec3(6.)) * cielo * f; f *= .955; q += d; } g *= sol.z / 28.; }
      gl_FragColor = vec4(c + g * 6., 1.); }`);
  const revelar = paso(`varying vec2 vUv; uniform sampler2D nitida, suave, halo; uniform vec2 tam; uniform vec3 sol; uniform float tiempo, vineta, granoF, brillo, expone, pelicula, apertura, fundido;
    #include <tonemapping_pars_fragment>
    float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + tiempo) * 43758.5453); }
    vec3 toma(vec2 u){ vec3 c = texture2D(nitida, u).rgb; if (apertura > .0001) { vec4 b = texture2D(suave, u); c = mix(c, b.rgb, b.a); } return c; }
    void main(){
      vec2 e = vUv - .5; vec3 c = toma(vUv); float borde = dot(e, e) * .0032; c.r = toma(vUv + e * borde).r; c.b = toma(vUv - e * borde).b;
      vec3 h = vec3(0.); float giro = azar(vUv) * 6.283; for (int i = 0; i < 5; i++) { float l = 1.5 + float(i); vec2 r = vec2(cos(giro + l * 2.4), sin(giro + l * 2.4)) * exp2(l) * 2. / tam; h += textureLod(halo, vUv + r, l).rgb + textureLod(halo, vUv - r, l).rgb; }
      c = mix(c, h * .1, brillo + sol.z * .22);
      vec2 q = e * vec2(min(tam.x / tam.y, 1.7), 1.); c *= (1. - vineta * smoothstep(.2, 1.05, length(q))) * expone;
      c = pelicula > .5 ? ACESFilmicToneMapping(c) : NeutralToneMapping(c); c = linearToOutputTexel(vec4(c, 1.)).rgb;
      c += (azar(vUv * 1.7) + azar(vUv * 2.3 + .7) - 1.) * granoF * (1. - .6 * dot(c, vec3(.333))); gl_FragColor = vec4(c * (1. - fundido), 1.);
    }`);
  const S = new THREE.Vector3(); let esc, cam;
  const pintar = (q, a) => { renderer.setRenderTarget(a); q.render(renderer); };
  return {
    acabado: u, blanco: A,
    usar(escena, camara) { esc = escena; cam = camara; },
    medir(w, h, dpr) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr); A.setSize(W, H); B.setSize(W >> 1, H >> 1); C.setSize(W >> 1, H >> 1); D.setSize(W >> 1, H >> 1);
      u.tam.value.set(W, H); u.radio.value = Math.max(3, H * 0.5 * (movil ? 0.013 : 0.017));
    },
    disparar(t) {
      u.tiempo.value = t % 10; u.cerca.value = cam.near; u.lejos.value = cam.far;
      const s = esc.userData.sol; u.sol.value.z = 0;
      if (s) { S.copy(s.dir).multiplyScalar(100).add(cam.position).project(cam); const fuera = Math.max(Math.abs(S.x), Math.abs(S.y)); u.sol.value.set(S.x * 0.5 + 0.5, S.y * 0.5 + 0.5, S.z < 1 ? s.fuerza * (1 - tramo(fuera, 0.9, 1.7)) : 0); }
      renderer.setRenderTarget(A); renderer.render(esc, cam);
      pintar(reducir, B); if (u.apertura.value > 0.0001) pintar(desenfocar, C); else { u.mitad.value = B.texture; renderer.setRenderTarget(C); reducir.render(renderer); }
      pintar(rayos, D); pintar(revelar, null);
    },
  };
}

// Piso oscuro pulido: refleja la escena, más borroso donde el ruido dice que está gastado.
export function pisoEspejo({ ancho = 80, fondo = 60, y = 0, tam = 1024, color = '#0a0b0c', fuerza = 0.5, borroso = 1, muestras = 14, caida = 30, luz = [0, 0], charco = '#1a1b1d', radio = 9 }) {
  const e = new Reflector(new THREE.PlaneGeometry(ancho, fondo), { textureWidth: tam, textureHeight: Math.round(tam * 0.7), clipBias: 0.003, multisample: 0, shader: {
    name: 'piso', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, base: { value: new THREE.Color(color) }, charco: { value: new THREE.Color(charco) }, fuerza: { value: fuerza }, borroso: { value: borroso }, caida: { value: caida }, luz: { value: new THREE.Vector2(...luz) }, radio: { value: radio } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 w; void main(){ vUv = textureMatrix * vec4(position, 1.); w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 base, charco; uniform float fuerza, borroso, caida, radio; uniform vec2 luz; varying vec4 vUv; varying vec3 w; ${RUIDO}
      void main(){
        vec2 u = vUv.xy / vUv.w; float n = fbm(w.xz * .55), f = fbm(w.xz * 9.), a = h21(gl_FragCoord.xy * .013) * 6.283; vec3 v = normalize(cameraPosition - w);
        float gasto = smoothstep(.3, .72, n), r = (.004 + .016 * gasto) * borroso; u += (f - .5) * .006 * borroso; vec3 s = vec3(0.); float t = 0.;
        for (int i = 0; i < ${muestras}; i++) { float k = sqrt((float(i) + .5) / ${muestras.toFixed(1)}); a += 2.39996; float p = 1. - k * .6; s += min(texture2D(tDiffuse, u + vec2(cos(a) * .55, sin(a) * 1.9) * k * r).rgb, vec3(3.)) * p; t += p; }
        float fres = .05 + .95 * pow(1. - max(v.y, 0.), 4.); vec3 c = mix(base, charco, exp(-dot(w.xz - luz, w.xz - luz) / (radio * radio))) * (.7 + .6 * n) * (.86 + .28 * f);
        c += s / t * fuerza * mix(.28, 1., fres) * (1. - .55 * gasto); c *= exp(-length(w.xz - luz) / caida * .8); gl_FragColor = vec4(c, 1.);
      }` } });
  e.rotation.x = -Math.PI / 2; e.position.y = y; return e;
}

export function soltar(escena) {
  escena.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture && v !== grano) v.dispose(); m.dispose(); }
    if (o.isLight) o.shadow?.map?.dispose();
    if (o.isInstancedMesh || o.isReflector) o.dispose();
  });
  escena.environment?.dispose();
}
