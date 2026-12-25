// Huella Verde: cada paso sobre la tierra seca hace crecer pasto y flores, hasta cubrir el campo al amanecer.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { azar, recorrido, ir, limitar, mezcla, tramo, RUIDO } from '../estudio.js';

const PASOS = 6, X0 = -1.6, Z0 = -8.4, AN = 3.2, LA = 10.8, ESC = 190; // zona de las huellas y píxeles por unidad
const huella = (i) => ({ x: (i % 2 ? -1 : 1) * 0.42, z: 1.1 - i * 1.45, giro: (i % 2 ? 1 : -1) * 0.12, izq: i % 2 === 1, p: i ? 0.03 + i * 0.075 : -0.3 });
const SOL = new THREE.Vector3(-0.3, 0.2, -1).normalize(), PIE = 1.4;

function dibujarPie(c, largo) {
  const e = largo; c.beginPath();
  c.ellipse(0.0, -0.15 * e, 0.155 * e, 0.155 * e, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(-0.15 * e, -0.17 * e); c.bezierCurveTo(-0.13 * e, -0.34 * e, -0.02 * e, -0.4 * e, -0.2 * e, -0.6 * e); c.lineTo(0.235 * e, -0.6 * e); c.bezierCurveTo(0.24 * e, -0.42 * e, 0.17 * e, -0.3 * e, 0.155 * e, -0.15 * e); c.fill();
  c.beginPath(); c.ellipse(0.01 * e, -0.63 * e, 0.235 * e, 0.135 * e, 0.16, 0, 7); c.fill();
  for (const [x, y, a, b] of [[-0.155, 0.9, 0.08, 0.096], [0.005, 0.925, 0.048, 0.06], [0.108, 0.892, 0.043, 0.053], [0.198, 0.838, 0.04, 0.048], [0.275, 0.765, 0.036, 0.042]]) { c.beginPath(); c.ellipse(x * e, -y * e, a * e, b * e, 0.1, 0, 7); c.fill(); }
}

// Profundidad de cada pisada: el pie hundido, con el borde de tierra que se levanta alrededor.
function pisadas() {
  const w = Math.round(AN * ESC), h = Math.round(LA * ESC), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
  for (let i = 0; i < PASOS; i++) { const f = huella(i); g.save(); g.translate((f.x - X0) * ESC, (f.z + 0.65 - Z0) * ESC); g.rotate(f.giro); if (f.izq) g.scale(-1, 1); dibujarPie(g, PIE * ESC); g.restore(); }
  const px = g.getImageData(0, 0, w, h).data, nitida = new Float32Array(w * h); for (let i = 0; i < nitida.length; i++) nitida[i] = px[i * 4] / 255;
  const promediar = (de, R) => { const a = de.slice(), b = new Float32Array(w * h), W = R * 2 + 1; for (let v = 0; v < 2; v++) {
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -R; x < w; x++) { s += x + R < w ? a[y * w + x + R] : 0; if (x - R - 1 >= 0) s -= a[y * w + x - R - 1]; if (x >= 0) b[y * w + x] = s / W; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -R; y < h; y++) { s += y + R < h ? b[(y + R) * w + x] : 0; if (y - R - 1 >= 0) s -= b[(y - R - 1) * w + x]; if (y >= 0) a[y * w + x] = s / W; } } } return a; };
  const borde = promediar(nitida, 4), hondo = promediar(nitida, 15), d = new Uint16Array(w * h), H = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < d.length; i++) d[i] = H(-borde[i] * (0.03 + 0.055 * hondo[i]) + Math.max(0, hondo[i] - borde[i]) * 0.05);
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { t, dentro: (x, z) => nitida[Math.floor((z - Z0) * ESC) * w + Math.floor((x - X0) * ESC)] > 0.5 };
}

const BX = -4.5, BZ = -11.5, BA = 9, BL = 16.5; // pedazo de suelo que se esculpe una vez y se repite en espejo
const ESCULPIR = `varying vec2 vUv; uniform sampler2D pies; ${RUIDO}
  vec3 placas(vec2 q, float e, float s){ vec2 c = q * e + (fbm(q * 1.7 + s) - .5) * .9 + (ruido(q * 9. + s) - .5) * .09, i = floor(c), f = fract(c); float a = 9., b = 9.; vec2 id = vec2(0.), va = vec2(0.), vb = vec2(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), v = o + vec2(h21(i + o + s), h21(i + o + 7.7 + s)) - f; float d = dot(v, v); if (d < a) { b = a; vb = va; a = d; id = i + o; va = v; } else if (d < b) { b = d; vb = v; } } return vec3((b - a) / max(length(vb - va), .12), h21(id + 3.1), dot(va, vec2(h21(id + 5.) - .5, h21(id + 9.) - .5))); }
  // Piedras: bultos sueltos con forma propia.
  vec2 piedras(vec2 q, float e, float cuanto){ vec2 c = q * e, i = floor(c), f = fract(c); float h = 0., m = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), k = i + o; if (h21(k + 2.3) > cuanto) continue; vec2 v = o + vec2(h21(k), h21(k + 4.4)) - f; float g = h21(k + 1.7) * 6.28, r = .16 + .26 * h21(k + 6.1); v = mat2(cos(g), -sin(g), sin(g), cos(g)) * v; v.x *= 1.35; v += (ruido(q * e * 5. + k) - .5) * .12; float d = 1. - dot(v, v) / (r * r); if (d > 0.) { float z = sqrt(d) * r * .75; if (z > h) { h = z; m = .35 + .65 * h21(k + 8.8); } } } return vec2(h / e, m); }
  void main(){
    vec2 q = vec2(${BX.toFixed(1)}, ${BZ.toFixed(1)}) + vUv * vec2(${BA.toFixed(1)}, ${BL.toFixed(1)});
    vec2 v = (q - vec2(${X0.toFixed(2)}, ${Z0.toFixed(2)})) / vec2(${AN.toFixed(2)}, ${LA.toFixed(2)}); float pie = v.x > 0. && v.x < 1. && v.y > 0. && v.y < 1. ? texture2D(pies, v).r : 0.;
    vec3 A = placas(q, 1.05, 0.), B = placas(q, 3.1, 11.); float ancho = .02 + .05 * ruido(q * 1.3 + 4.), g1 = 1. - smoothstep(ancho * .25, ancho, A.x), g2 = (1. - smoothstep(.0, .06, B.x)) * smoothstep(.45, .7, ruido(q * .8 + 9.));
    float h = (fbm(q * 1.1) - .5) * .12 + A.z * .11 + B.z * .018 + smoothstep(.22, .05, A.x) * .016;
    h += (fbm(q * 7.) - .5) * .035 + (ruido(q * 38.) - .5) * .006 + (ruido(q * 74.) - .5) * .0045;
    h -= g1 * (.075 + .03 * ruido(q * 3.)) + g2 * .02;
    vec2 p1 = piedras(q, 5.5, .16), p2 = piedras(q + 3., 15., .3), p3 = piedras(q + 7., 34., .42); vec2 p = p1.x > p2.x ? p1 : p2; if (p3.x > p.x) p = p3; p *= (1. - g1 * .8) * (1. - smoothstep(-.004, -.03, pie));
    gl_FragColor = vec4(h + p.x, pie, max(g1, g2 * .7), p.x > .004 ? 1. + p.y : A.y * .9);
  }`;

const AIRE = `
  uniform vec3 sol; uniform float dia, bruma;
  const vec3 LUZ = vec3(1.,.60,.31);
  vec3 base(vec3 d){
    float y = max(d.y, 0.), s = max(dot(d, sol), 0.), cerca = pow(s, 13.);
    vec3 hor = mix(vec3(.115,.150,.185), vec3(.62,.33,.16), cerca * .8 + .1 * dia), c = mix(hor, mix(vec3(.060,.100,.160), vec3(.17,.17,.21), cerca), smoothstep(0., .17, y)); c = mix(c, vec3(.022,.042,.09), smoothstep(.08, .75, y));
    return c * mix(.38, 1., dia);
  }
  vec3 cielo(vec3 d){ float s = max(dot(d, sol), 0.); return base(d) + LUZ * (pow(s, 20.) * .16 + pow(s, 220.) * .7) * mix(.3, 1., dia); }
  // Aire con humedad: poca niebla arriba, más pegada al suelo, dorada hacia el sol.
  vec3 neblina(vec3 c, vec3 w){
    vec3 d = w - cameraPosition; float l = length(d); d /= l; float lejos = max(l - 3., 0.), k = .42, y = abs(d.y) < .001 ? .001 : d.y;
    float baja = exp(-max(cameraPosition.y, 0.) * k) * (1. - exp(-lejos * y * k)) / (y * k), f = 1. - exp(-(lejos * .0075 + baja * .034 * bruma));
    vec3 a = base(normalize(vec3(d.x, max(d.y, .03), d.z))) + LUZ * pow(max(dot(d, sol), 0.), 12.) * .07 * dia; return mix(c, a * vec3(.66,.74,.78), clamp(f, 0., 1.));
  }`;
const VIENTO = `vec2 viento(vec2 q, float r){ float o = ruido(q * .38 + vec2(t * .5, t * .24)), f = ruido(q * 1.7 + vec2(t * 1.1, -t * .4)); return vec2(.8, .34) * ((o - .36) * 1.05 + (f - .5) * .3) + sin(t * 2.3 + r * 40.) * .035; }`;

// Relieve de montaña con crestas, para que el fondo tenga laderas y no una silueta plana.
function relieve() {
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, su = (t) => t * t * (3 - 2 * t);
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = su(x - i), b = su(y - j); return mezcla(mezcla(h2(i, j), h2(i + 1, j), a), mezcla(h2(i, j + 1), h2(i + 1, j + 1), a), b); };
  return { n, cresta: (x, y) => { let s = 0, a = 0.5, p = 1; for (let o = 0; o < 6; o++) { let v = 1 - Math.abs(n(x, y) * 2 - 1); v *= v * p; p = limitar(v * 1.8, 0, 1); s += v * a; a *= 0.5; [x, y] = [x * 1.62 + y * 1.17, y * 1.62 - x * 1.17]; } return s; } };
}

export default {
  id: 'huella',
  async montar({ escena, renderer, movil, vertical, quieto, acabado }) {
    const r = azar(21), u = { t: { value: 0 }, p: { value: 0 }, sol: { value: SOL }, dia: { value: 0 }, bruma: { value: 1 }, piso: { value: new Float32Array(PASOS) } }, { n: ru, cresta } = relieve();
    const { t: pies, dentro } = pisadas(); escena.userData.sol = { dir: SOL, fuerza: 0 };
    // El suelo se esculpe una sola vez en la tarjeta gráfica: altura, pisada, grieta y tono.
    const W = movil ? 896 : 1536, suelo = new THREE.WebGLRenderTarget(W, Math.round((W * BL) / BA), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, anisotropy: 8 });
    const q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { pies: { value: pies } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: ESCULPIR }));
    renderer.setRenderTarget(suelo); q.render(renderer); renderer.setRenderTarget(null); q.material.dispose(); q.dispose(); pies.dispose();
    escena.userData.soltar = () => suelo.dispose();
    const mat = (vertexShader, fragmentShader, extra) => new THREE.ShaderMaterial({ uniforms: { ...u, suelo: { value: suelo.texture }, ...extra?.uniforms }, vertexShader, fragmentShader, side: extra?.side ?? THREE.FrontSide, ...(extra?.otros ?? {}) });

    escena.add(new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), mat('varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      `varying vec3 d; uniform float t; ${RUIDO} ${AIRE} void main(){ vec3 n = normalize(d); vec3 c = cielo(n); vec2 q = n.xz / (n.y + .12); float s = pow(max(dot(n, sol), 0.), 4.);
        float alta = smoothstep(.46, .86, fbm(q * vec2(.55, 1.5) + vec2(t * .004, 3.))) * smoothstep(.03, .2, n.y), banco = smoothstep(.5, .78, fbm(q * vec2(.22, .9) + 11.)) * smoothstep(.015, .06, n.y) * smoothstep(.34, .1, n.y);
        c = mix(c, mix(vec3(.11,.12,.17), vec3(.95,.50,.30), s) * mix(.35, 1., dia), alta * .42); c = mix(c, mix(vec3(.05,.06,.09), vec3(.75,.33,.18), s) * mix(.35, 1., dia), banco * .65);
        c += LUZ * smoothstep(.99986, .99993, dot(n, sol)) * 26. * dia; gl_FragColor = vec4(c, 1.); }`, { side: THREE.BackSide, otros: { depthWrite: false } })));

    { const g = new THREE.PlaneGeometry(330, 150, movil ? 200 : 380, movil ? 70 : 150).rotateX(-Math.PI / 2).translate(0, 0, -112), a = g.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), l = tramo(-z, 34, 150), hueco = 1 - 0.5 * Math.exp(-(((x + 0.3 * -z) / 26) ** 2)); a.setY(i, -1.5 + tramo(-z, 36, 60) * (cresta(x * 0.021 + 3.7, z * 0.021) * (9 + l * 26) * hueco + ru(x * 0.05, z * 0.05) * 3 + l * 5)); }
      g.computeVertexNormals();
      escena.add(new THREE.Mesh(g, mat('varying vec3 w, n; void main(){ w = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        `varying vec3 w, n; ${RUIDO} ${AIRE} void main(){ vec3 m = normalize(n + (vec3(ruido(w.xz * 1.1), ruido(w.xz * 1.1 + 9.), ruido(w.xz * 1.1 + 5.)) - .5) * .7); float bosque = fbm(w.xz * .5);
          vec3 c = mix(vec3(.010,.028,.017), vec3(.055,.085,.032), bosque * m.y); vec3 k = c * (LUZ * 6. * max(dot(m, sol) + .12, 0.) * dia + vec3(.24,.32,.45) * (.5 + .5 * m.y));
          vec3 d = w - cameraPosition; float l = length(d); d /= l; vec3 a = base(normalize(vec3(d.x, .035, d.z))); float f = 1. - exp(-(l - 20.) * .0072); f = max(f, (1. - smoothstep(-1.5, 6.5, w.y + (fbm(w.xz * .06) - .5) * 6.)) * .9); gl_FragColor = vec4(mix(k, a * vec3(.72,.82,.88), f), 1.); }`))); }

    const PISO = `uniform sampler2D suelo; uniform float piso[${PASOS}], p;
      float hundido(vec2 q){ int i = q.x > 0. ? int(floor((1.1 - q.y) / 2.9 + .5)) * 2 : int(floor((-.35 - q.y) / 2.9 + .5)) * 2 + 1; return i == 0 ? piso[0] : i == 1 ? piso[1] : i == 2 ? piso[2] : i == 3 ? piso[3] : i == 4 ? piso[4] : i == 5 ? piso[5] : 0.; }
      vec2 donde(vec2 q){ return (q - vec2(${BX.toFixed(1)}, ${BZ.toFixed(1)})) / vec2(${BA.toFixed(1)}, ${BL.toFixed(1)}); }
      float pisada(vec2 q, vec4 s){ return abs(q.x) < 1.6 && q.y > -8.4 && q.y < 2.4 ? s.g * hundido(q) : 0.; }
      float alto(vec2 q, vec4 s){ float m = pisada(q, s); return s.r * mix(1., .3, smoothstep(-.01, -.06, m)) + m; }`;
    { const g = new THREE.PlaneGeometry(2, 1, movil ? 150 : 300, movil ? 230 : 440), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const s = a.getX(i), v = a.getY(i) + 0.5; a.setXYZ(i, 4.2 * s + 70 * Math.pow(s, 5), 0, 5.5 - 16 * v - 60 * Math.pow(v, 6)); }
      const m = new THREE.Mesh(g, mat(`varying vec3 w; ${PISO} void main(){ w = position; w.y = alto(w.xz, textureLod(suelo, donde(w.xz), 3.6)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
        `varying vec3 w; ${PISO} ${RUIDO} ${AIRE}
        float al(vec2 q){ return alto(q, texture2D(suelo, donde(q))); }
        void main(){
          vec2 q = w.xz; float l = length(w - cameraPosition), e = .007 * (1. + l * .16), cerca = 1. - smoothstep(3., 9., l); vec4 s = texture2D(suelo, donde(q)); float m = pisada(q, s), h = alto(q, s);
          float micro = (ruido(q * 210.) - .5) * .0022 * cerca;
          vec3 n = normalize(vec3(al(q - vec2(e, 0.)) - al(q + vec2(e, 0.)), 2. * e, al(q - vec2(0., e)) - al(q + vec2(0., e)))); n = normalize(n + vec3(ruido(q * 160.) - .5, 0., ruido(q * 160. + 7.) - .5) * .35 * cerca);
          float sombra = 1., paso = h21(gl_FragCoord.xy * .37); vec2 dir = normalize(sol.xz); float sube = sol.y / length(sol.xz); // sombra propia del relieve: camina hacia el sol
          if (l < 14.) for (int i = 0; i < 18; i++) { float k = (float(i) + paso) / 18., d = .006 + k * k * .75; sombra = min(sombra, 1. - smoothstep(0., .012 + d * .045, al(q + dir * d) - (h + d * sube + .001))); }
          float hoyo = textureLod(suelo, donde(q), 5.).r - s.r - min(m, 0.) * .8, oc = clamp(1. - hoyo * 7., .16, 1.15);
          float verde = smoothstep(.40, .58, p - length(q - vec2(0., -2.5)) * .009), mojado = smoothstep(-.008, -.035, m), piedra = step(1., s.a), tono = piedra > .5 ? s.a - 1. : s.a / .9, man = fbm(q * 2.3 + 4.);
          vec3 c = mix(vec3(.20,.125,.078), vec3(.47,.335,.225), smoothstep(.2, .8, man * .6 + tono * .5)) * (.8 + .4 * ruido(q * 55.)); c = mix(c, vec3(.55,.42,.30), smoothstep(.0, .05, h) * .25);
          c = mix(c, mix(vec3(.16,.14,.12), vec3(.46,.41,.35), tono) * (.75 + .5 * ruido(q * 70.)), piedra); c = mix(c, vec3(.045,.028,.018), s.b * .75); c = mix(c, c * vec3(.34,.29,.26), mojado * .85); c = mix(c, vec3(.020,.032,.009) * (.7 + .8 * ruido(q * 30.)), verde * .95);
          vec3 v = normalize(cameraPosition - w); float d = max(dot(n, sol), 0.) * sombra; vec3 luz = LUZ * mix(2.2, 5.2, dia) * d + mix(vec3(.23,.30,.42), vec3(.36,.38,.44), dia) * .85 * oc * (.55 + .45 * n.y) + LUZ * .05 * oc;
          float hum = mojado * (.05 + .95 * pow(1. - max(dot(n, v), 0.), 4.)) * (1. - verde); vec3 k = c * luz + hum * (cielo(reflect(-v, n)) * .5 * oc + LUZ * pow(max(dot(n, normalize(v + sol)), 0.), 90.) * 2.5 * sombra);
          gl_FragColor = vec4(neblina(k, w), 1.);
        }`)); m.frustumCulled = false; escena.add(m); }

    // Pasto por matas: cada hoja sabe cuándo nace, a qué mata pertenece y si ya se secó.
    const adentro = movil ? 18000 : 30000, afuera = movil ? 46000 : 210000, n = adentro + afuera, hoja = new THREE.PlaneGeometry(1, 1, 1, movil ? 3 : 5).translate(0, 0.5, 0), geo = new THREE.InstancedBufferGeometry();
    geo.index = hoja.index; geo.setAttribute('position', hoja.attributes.position); const sitio = new Float32Array(n * 4), dato = new Float32Array(n * 4);
    const abre = (x, z, a) => 0.47 + Math.hypot(x, (z + 2.5) * 0.7) * 0.0085 + a * 0.07;
    let cx = 0, cz = 0, ct = 0;
    for (let i = 0; i < n; i++) {
      let x, z, nace, tam, adn = 0;
      if (i < adentro) { const f = huella(i % PASOS); let v = 0; do { x = f.x + (r() - 0.5) * 0.9; z = f.z - 0.05 + (r() - 0.5) * 1.6; } while (!dentro(x, z) && ++v < 60); nace = huella(i % PASOS).p + 0.02 + r() * 0.07; tam = 0.05 + r() * r() * 0.12; adn = 1; }
      else {
        if (i % 14 === 0) { const l = Math.pow(r(), 1.7); cz = 4.4 - l * 30; cx = (r() - 0.5) * (vertical ? 5 + l * 22 : 13 + l * 42); ct = (0.55 + ru(cx * 0.55 + 9, cz * 0.55) * 0.95) * (0.85 + r() * 0.3) + l * 0.25; }
        const a = r() * 6.283, d = Math.sqrt(r()) * (0.1 + ct * 0.12); x = cx + Math.cos(a) * d; z = cz + Math.sin(a) * d; nace = abre(x, z, r()); tam = (0.16 + r() * r() * 0.32) * ct;
        if (Math.abs(x) < 1.55 && z > Z0 + 0.1 && z < Z0 + LA - 0.1 && dentro(x, z)) tam *= 0.3;
      }
      sitio.set([x, z, r() * 6.283, tam], i * 4); dato.set([nace, r(), adn, 0.5 + r() * 0.9], i * 4);
    }
    geo.setAttribute('sitio', new THREE.InstancedBufferAttribute(sitio, 4)); geo.setAttribute('dato', new THREE.InstancedBufferAttribute(dato, 4)); geo.instanceCount = n;
    const pasto = new THREE.Mesh(geo, mat(`attribute vec4 sitio, dato; uniform float t; varying float alt, adn, var, crece; varying vec3 w, nor; ${PISO} ${RUIDO} ${VIENTO}
        void main(){
          float g = smoothstep(dato.x, dato.x + .09, p); crece = g; g *= 1. + .16 * sin(g * 3.1416); alt = position.y; adn = dato.z; var = dato.y; vec2 s = sitio.xy; float l = distance(cameraPosition.xz, s), largo = sitio.w * g;
          float ancho = (.005 + sitio.w * .0135) * (1. - pow(alt, 2.2) * .96) * step(.001, g) * (1. + l * .075); vec2 lado = vec2(cos(sitio.z), sin(sitio.z)), dir = vec2(-lado.y, lado.x);
          float curva = (.16 + dato.w * .62) * (1. - adn * .4); vec2 dobla = (dir * curva + viento(s, dato.y) * (1.1 - adn * .75)) * alt * alt; float baja = dot(dobla, dobla);
          vec3 q = vec3(s.x, alto(s, textureLod(suelo, donde(s), 2.)) - .012, s.y); q.xz += lado * position.x * ancho + dobla * largo; q.y += largo * alt * (1. - .42 * min(baja, 1.4));
          vec3 tang = normalize(vec3(dobla.x * 2., 1., dobla.y * 2.)); nor = normalize(cross(vec3(lado.x, 0., lado.y), tang) + vec3(lado.x, 0., lado.y) * position.x * 1.1); w = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
        }`,
      `varying float alt, adn, var, crece; varying vec3 w, nor; uniform float t; ${RUIDO} ${AIRE}
        void main(){
          float al = clamp(alt, 0., 1.), mata = fbm(w.xz * .75), seca = step(.90, var) * (1. - adn); vec3 v = normalize(cameraPosition - w), n = normalize(nor); if (dot(n, v) < 0.) n = -n;
          vec3 c = mix(vec3(.050,.082,.016), vec3(.105,.150,.030), smoothstep(.25, .75, mata + (var - .5) * .5)); c = mix(c, vec3(.085,.135,.026), adn * .8); c = mix(c * .5, c * 1.25 + vec3(.018,.016,0.) , pow(al, .7)); c = mix(c, vec3(.27,.205,.095) * (.5 + .6 * al), seca);
          float hondo = mix(mix(.6, .10, crece), 1., pow(al, mix(1.15, .6, adn))), soleado = smoothstep(.18 * crece, .95, al + (var - .5) * .45 + adn * .15), nube = .55 + .6 * smoothstep(.28, .66, ruido(w.xz * .14 + t * .045));
          float d = max(dot(n, sol) * .7 + .3, 0.), contra = pow(max(dot(-v, sol), 0.), 3.); vec3 sun = LUZ * mix(1.6, 5., dia) * nube * soleado;
          vec3 k = c * (sun * d * .8 + mix(vec3(.20,.27,.38), vec3(.30,.36,.40), dia) * hondo * (.6 + .4 * n.y)); k += c * vec3(1.35,1.2,.38) * sun * (.16 + 1.15 * contra * (1. - adn * .55)) * al; // luz que atraviesa la hoja
          k += LUZ * pow(max(dot(n, normalize(v + sol)), 0.), 34.) * .35 * soleado * dia * hondo; gl_FragColor = vec4(neblina(k, w), 1.);
        }`, { side: THREE.DoubleSide })); pasto.frustumCulled = false; escena.add(pasto);

    // Espigas y flores: tallos altos que atrapan el contraluz.
    const brotes = (cuantos, base, sitioDe, vert, frag) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(base.v, 3)); g.setAttribute('extra', new THREE.Float32BufferAttribute(base.e, 2)); g.setIndex(base.i); const a = new Float32Array(cuantos * 4), b = new Float32Array(cuantos * 4); for (let i = 0; i < cuantos; i++) { const [s, d] = sitioDe(i); a.set(s, i * 4); b.set(d, i * 4); } g.setAttribute('sitio', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('dato', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = cuantos; const m = new THREE.Mesh(g, mat(vert, frag, { side: THREE.DoubleSide })); m.frustumCulled = false; escena.add(m); };
    const cinta = (o, pts, an, e) => { pts.forEach(([x, y, z], i) => { const k = o.v.length / 3, w = an * (1 - 0.6 * (i / pts.length)); for (const l of [-1, 1]) { o.v.push(x + l * w, y, z); o.e.push(e, i / (pts.length - 1)); } if (i) o.i.push(k - 2, k - 1, k, k - 1, k + 1, k); }); };
    const espiga = { v: [], e: [], i: [] }; cinta(espiga, Array.from({ length: 6 }, (_, i) => [0, (i / 5) * 0.86, 0]), 0.0042, 0);
    for (let k = 0; k < 30; k++) { const y = 0.7 + (k / 30) * 0.3, a = k * 2.4, l = 0.026 * Math.sin(Math.PI * (0.12 + (k / 30) * 0.86)) + 0.012, dx = Math.cos(a), dz = Math.sin(a), b = espiga.v.length / 3; espiga.v.push(0, y, 0, dx * l * 0.4 - dz * 0.0032, y + l * 0.8, dz * l * 0.4 + dx * 0.0032, dx * l * 0.4 + dz * 0.0032, y + l * 0.8, dz * l * 0.4 - dx * 0.0032, dx * l, y + l * 1.9, dz * l); espiga.e.push(1, 0, 1, 0.5, 1, 0.5, 1, 1); espiga.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const afueraDe = (l, an) => { const z = 0.9 - l * 17; return [(r() - 0.5) * (an + l * 24), z]; };
    brotes(movil ? 260 : 800, espiga, () => { const [x, z] = afueraDe(Math.pow(r(), 1.3), 7); return [[x, z, r() * 6.283, (0.42 + r() * 0.34) * (0.7 + ru(x * 0.4, z * 0.4 + 5) * 0.7)], [abre(x, z, r()) + 0.05, r(), r(), r()]]; },
      `attribute vec4 sitio, dato; attribute vec2 extra; uniform float t; varying float c, al, var; varying vec3 w; ${PISO} ${RUIDO} ${VIENTO} void main(){ float g = smoothstep(dato.x, dato.x + .12, p); c = extra.x; al = position.y; var = dato.y; vec2 s = sitio.xy; float a = sitio.z; vec3 q = position; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz; q *= sitio.w * g; vec2 b = (viento(s, dato.y) * 1.25 + vec2(cos(a * 3.), sin(a * 3.)) * .16) * al * al; q.xz += b * sitio.w * g; q.y -= dot(b, b) * .4 * sitio.w; w = q + vec3(s.x, alto(s, textureLod(suelo, donde(s), 2.)), s.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      `varying float c, al, var; varying vec3 w; ${AIRE} void main(){ vec3 v = normalize(cameraPosition - w); float contra = pow(max(dot(-v, sol), 0.), 4.); vec3 k = mix(mix(vec3(.10,.13,.03), vec3(.20,.17,.07), al), mix(vec3(.23,.19,.09), vec3(.30,.20,.13), var), c); k *= LUZ * mix(.7, 2., dia) * (.4 + 1.25 * contra * mix(.4, 1., c)) + vec3(.26,.32,.40) * mix(.25, .8, al); gl_FragColor = vec4(neblina(k, w), 1.); }`);
    const flor = { v: [], e: [], i: [] }; cinta(flor, Array.from({ length: 5 }, (_, i) => [0, (i / 4) * 0.97, 0]), 0.006, 0);
    for (let k = 0; k < 13; k++) { const a = (k / 13) * 6.283, b = 0.2, o = flor.v.length / 3; for (const [ra, da, y] of [[0.022, 0, 0.975], [0.085, -b, 0.995], [0.115, 0, 0.982], [0.085, b, 0.995]]) { flor.v.push(Math.cos(a + da) * ra, y, Math.sin(a + da) * ra); flor.e.push(1, ra / 0.115); } flor.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    { const o = flor.v.length / 3; flor.v.push(0, 1.012, 0); flor.e.push(2, 0); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; flor.v.push(Math.cos(a) * 0.034, 0.985, Math.sin(a) * 0.034); flor.e.push(2, 1); flor.i.push(o, o + 1 + ((k + 1) % 10), o + 1 + k); } }
    const nf = movil ? 220 : 620; brotes(nf, flor, (i) => { if (i < nf * 0.16) { const f = huella(i % PASOS); let x, z, v = 0; do { x = f.x + (r() - 0.5) * 0.8; z = f.z - 0.05 + (r() - 0.5) * 1.5; } while (!dentro(x, z) && ++v < 60); return [[x, z, r() * 6.283, 0.14 + r() * 0.1], [f.p + 0.06 + r() * 0.06, r(), r(), 0.5]]; } const [x, z] = afueraDe(Math.pow(r(), 1.2), 6); return [[x, z, r() * 6.283, 0.24 + r() * 0.2], [abre(x, z, r()) + 0.08, r(), r(), r()]]; },
      `attribute vec4 sitio, dato; attribute vec2 extra; uniform float t; varying vec2 e; varying float al; varying vec3 w; ${PISO} ${RUIDO} ${VIENTO} void main(){ float g = smoothstep(dato.x, dato.x + .1, p); e = extra; al = position.y; vec2 s = sitio.xy; float a = sitio.z, k = e.x > .5 ? 1. : 0.; vec3 q = position; q.xz *= .75 + dato.z * .5; q.y += k * (q.x * (dato.y - .5) + q.z * (dato.z + .2)) * .9; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz; q *= sitio.w * g; q.xz += (viento(s, dato.y) * .8 + (dato.zw - .5) * .3) * al * al * sitio.w * g; w = q + vec3(s.x, alto(s, textureLod(suelo, donde(s), 2.)), s.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      `varying vec2 e; varying float al; varying vec3 w; ${AIRE} void main(){ vec3 v = normalize(cameraPosition - w); vec3 k = e.x < .5 ? vec3(.08,.12,.03) * (.4 + al) : e.x < 1.5 ? vec3(.80,.78,.72) * (.45 + .55 * e.y) : mix(vec3(.75,.42,.04), vec3(.38,.18,.02), e.y); float contra = pow(max(dot(-v, sol), 0.), 3.); k *= LUZ * mix(.35, 1.1, dia) * (.5 + .8 * contra) + vec3(.30,.36,.44) * .6; gl_FragColor = vec4(neblina(k, w), 1.); }`);

    const np = movil ? 70 : 220, pp = new Float32Array(np * 3); for (let i = 0; i < np; i++) pp.set([(r() - 0.5) * 12, r() * r() * 2.6 + 0.08, 3 - r() * 15], i * 3);
    const polen = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3)), mat('uniform float t; varying float a; varying vec3 w; void main(){ vec3 q = position; q.x += sin(t * .3 + position.z * 3.) * .4 + t * .07; q.x = mod(q.x + 6., 12.) - 6.; q.y += sin(t * .5 + position.x * 5.) * .16; w = q; vec4 m = viewMatrix * vec4(q, 1.); a = smoothstep(.4, 2., -m.z) * smoothstep(13., 4., -m.z); gl_PointSize = clamp(20. / -m.z, 1.5, 12.); gl_Position = projectionMatrix * m; }',
      `varying float a; varying vec3 w; uniform float p; ${AIRE} void main(){ float d = length(gl_PointCoord - .5), c = pow(max(dot(normalize(w - cameraPosition), sol), 0.), 5.); gl_FragColor = vec4(LUZ * smoothstep(.5, .05, d) * a * (.1 + 1.8 * c) * dia * smoothstep(.1, .5, p), 1.); }`, { otros: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } })); polen.frustumCulled = false; escena.add(polen);

    const camino = recorrido(vertical
      ? [[0, [0.3, 3.0, 2.7], [0.2, 0, 1.15], 40], [0.2, [0.05, 2.5, 1.7], [0, 0, -0.5], 42], [0.42, [-0.1, 1.9, -0.7], [-0.3, 0.1, -4.6], 44], [0.6, [0.1, 1.2, -0.7], [-1.0, 0.7, -8], 46], [0.8, [0.2, 0.7, 0.9], [-1.6, 1.2, -8], 46], [1, [0.6, 1.05, 2.8], [-1.9, 1.7, -8], 44]]
      : [[0, [-0.3, 2.35, 2.95], [-0.46, 0, 0.92], 36], [0.2, [-0.7, 1.75, 1.9], [-0.35, 0, -0.7], 36], [0.42, [-0.5, 1.5, -0.9], [-0.7, 0, -4.4], 37], [0.6, [0.1, 1.0, -0.9], [-1.2, 0.75, -8], 37], [0.8, [0.6, 0.62, 0.9], [-1.7, 1.15, -8], 36], [1, [1.2, 0.95, 2.6], [-2.1, 1.55, -8], 34]]);
    return {
      camino, viva: !quieto, vaiven: 0.12,
      actualizar({ p, t }) {
        const dia = ir(p, 0.18, 0.74); u.t.value = quieto ? 2 : t; u.p.value = p; u.dia.value = dia; u.bruma.value = mezcla(1.3, 0.8, dia); escena.userData.sol.fuerza = 0.4 * ir(p, 0.42, 0.72);
        for (let i = 0; i < PASOS; i++) u.piso.value[i] = ir(p, huella(i).p - 0.03, huella(i).p + 0.015);
        acabado.enfoque.value = mezcla(mezcla(vertical ? 3.3 : 2.85, 4, ir(p, 0.1, 0.4)), vertical ? 3.6 : 3.4, ir(p, 0.55, 0.8)); acabado.apertura.value = mezcla(0.9, 0.2, ir(p, 0.35, 0.8)); acabado.vineta.value = 0.6; acabado.brillo.value = 0.05; acabado.expone.value = mezcla(1.0, 0.86, dia); acabado.pelicula.value = 1;
      },
    };
  },
};
