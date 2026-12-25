// Muro de 1.400 discos de tablero, por las más de 1.400 pruebas de la tienda. Escribe lo que la persona teclee.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { placa, luzDeEstudio, lienzo, azar, limitar, mezcla, ir, tramo, suavizar, pisoEspejo, RUIDO, texturaGrano } from '../estudio.js';

// Letra de 5x7 puntos, como los tableros de discos de los buses. Cada número es una fila en binario.
const LETRAS = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], Ñ: [14, 0, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 6, 8, 16, 31], 3: [30, 1, 1, 14, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 1, 14], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 4, 4, 8], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 6, 4, 0, 4],
  '+': [0, 4, 4, 31, 4, 4, 0], '-': [0, 0, 0, 31, 0, 0, 0], '&': [12, 18, 20, 8, 21, 18, 13], '@': [14, 17, 23, 21, 23, 16, 14], '/': [1, 1, 2, 4, 8, 16, 16], ':': [0, 12, 12, 0, 12, 12, 0],
};
const CHULO = ['...............##', '..............###', '.............###.', '............###..', '...........###...', '..........###....', '##.......###.....', '###.....###......', '.###...###.......', '..###.###........', '...#####.........', '....###..........', '.....#...........'];
const CARRITO = ['###...............', '####..............', '..##..............', '..################', '...##............#', '...###############', '...##...#...#...##', '....#############.', '....##...........', '....#############.', '..................', '.....##......##...', '....####....####..', '.....##......##...'];

export function limpiar(t) { return t.normalize('NFD').replace(/(?<=[Nn])\u0303/g, '~').replace(/[\u0300-\u036f]/g, '').replace(/[Nn]~/g, 'Ñ').toUpperCase().replace(/[^A-ZÑ0-9.,!?+\-&@/: ]/g, ''); }

// Devuelve qué discos van encendidos. Prueba el tamaño más grande que quepa, partiendo en renglones.
export function componer(texto, cols, filas) {
  const on = new Uint8Array(cols * filas), palabras = limpiar(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return on;
  const renglones = (max) => { const r = ['']; for (let w of palabras) { const parte = Math.ceil(w.length / Math.ceil(w.length / max)); while (w.length > max) { if (r.at(-1)) r.push(''); r[r.length - 1] = w.slice(0, parte); r.push(''); w = w.slice(parte); } const u = r.at(-1); if (!u) r[r.length - 1] = w; else if (u.length + 1 + w.length <= max) r[r.length - 1] = `${u} ${w}`; else r.push(w); } return r.filter(Boolean); };
  let e = 3, lineas;
  for (; e >= 1; e--) { lineas = renglones(Math.floor((cols + e) / (6 * e))); const entera = palabras.every((w) => w.length * 6 * e - e <= cols); if (lineas.length * 8 * e - e <= filas - 2 && (entera || e === 1)) break; }
  e = Math.max(e, 1); lineas = lineas.slice(0, Math.floor((filas + 1) / (8 * e)));
  let y0 = Math.floor((filas - (lineas.length * 8 * e - e)) / 2);
  for (const l of lineas) {
    let x0 = Math.floor((cols - (l.length * 6 * e - e)) / 2);
    for (const ch of l) { const g = LETRAS[ch]; if (g) for (let y = 0; y < 7 * e; y++) for (let x = 0; x < 5 * e; x++) if ((g[Math.floor(y / e)] >> (4 - Math.floor(x / e))) & 1) { const X = x0 + x, Y = y0 + y; if (X >= 0 && X < cols && Y >= 0 && Y < filas) on[Y * cols + X] = 1; } x0 += 6 * e; }
    y0 += 8 * e;
  }
  return on;
}
function dibujo(mapa, cols, filas) {
  const on = new Uint8Array(cols * filas), w = Math.max(...mapa.map((l) => l.length)), x0 = Math.floor((cols - w) / 2), y0 = Math.floor((filas - mapa.length) / 2);
  mapa.forEach((l, y) => [...l].forEach((c, x) => { if (c === '#') on[(y0 + y) * cols + x0 + x] = 1; }));
  return on;
}

// Un disco real no es un círculo perfecto: tiene dos muescas por donde pasan los imanes.
function formaDisco(n, movil) {
  const s = new THREE.Shape(), R = 0.442, C = 0.468, m = 0.088, f = Math.acos((R * R + C * C - m * m) / (2 * R * C)), g0 = Math.asin((R * Math.sin(f)) / m), pts = [];
  for (const c of [(3 * Math.PI) / 4, (7 * Math.PI) / 4]) { // muesca cóncava y luego medio borde
    const g1 = R * Math.cos(f) < C ? Math.PI - g0 : g0, k = movil ? 4 : 8;
    for (let i = 0; i <= k; i++) { const a = c - g1 - ((2 * Math.PI - 2 * g1) * i) / k; pts.push([Math.cos(c) * C + Math.cos(a) * m, Math.sin(c) * C + Math.sin(a) * m]); }
    for (let i = 1; i < n / 2; i++) { const a = c + f + ((Math.PI - 2 * f) * i) / (n / 2); pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
  }
  pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
  let g = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.008, bevelOffset: -0.009, bevelSegments: movil ? 1 : 2 });
  g.translate(0, 0, -0.008); g = toCreasedNormals(g, 0.7); const q = g.attributes.normal, z = g.attributes.position, caras = g.groups[0].count; for (let i = 0; i < caras; i++) q.setXYZ(i, 0, 0, Math.sign(z.getZ(i))); g.userData.caras = caras; return g;
}
function formaCelda(n, movil) {
  const m = 0.494, s = new THREE.Shape([[-m, -m], [m, -m], [m, m], [-m, m]].map(([x, y]) => new THREE.Vector2(x, y))), h = new THREE.Path(); h.absarc(0, 0, 0.468, 0, Math.PI * 2, true); s.holes.push(h);
  return toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelOffset: -0.012, bevelSegments: movil ? 1 : 2, curveSegments: n / 2 }).translate(0, 0, -0.15), 0.6);
}
// Rayones, polvo y huellas de dedos: se ven apenas, cuando la luz rasa.
const desgaste = () => { const r = azar(11), t = lienzo(1024, 1024, (c, w) => {
  c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, w, w);
  for (let i = 0; i < 5200; i++) { const v = 90 + r() * 120; c.fillStyle = `rgba(${v},${v},${v},${0.1 + r() * 0.25})`; const q = 1 + r() * r() * 5; c.fillRect(r() * w, r() * w, q, q); }
  for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * w, a = r() * 7, l = 20 + r() * 150, v = r() < 0.5 ? 40 : 225; c.strokeStyle = `rgba(${v},${v},${v},${0.12 + r() * 0.3})`; c.lineWidth = 0.6 + r() * 1.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 14, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.2) * l, y + Math.sin(a + 0.2) * l); c.stroke(); }
}); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// Cada pieza toma un pedazo distinto de la textura, para que no se repita.
const variar = (m) => { m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
  #ifdef USE_INSTANCING
    vec2 corre = instanceMatrix[3].xy * vec2(.137, .219);
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv = vRoughnessMapUv * .22 + corre;
    #endif
    #ifdef USE_BUMPMAP
      vBumpMapUv = vBumpMapUv * .22 + corre;
    #endif
  #endif`); }; return m; };
const hormigon = () => { const r = azar(4), t = lienzo(1024, 1024, (c, w) => {
  c.fillStyle = '#8a8a88'; c.fillRect(0, 0, w, w);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * w, q = 60 + r() * 260, v = r() < 0.5 ? 30 : 210, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(${v},${v},${v},.055)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 9000; i++) { const v = r() < 0.7 ? 40 : 190; c.fillStyle = `rgba(${v},${v},${v},${r() * 0.16})`; const q = r() * r() * 4 + 0.6; c.beginPath(); c.arc(r() * w, r() * w, q, 0, 7); c.fill(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export default {
  id: 'muro',
  async montar({ escena, camara, renderer, movil, vertical, quieto, acabado, cierre, saludos = ['HOLA', 'SOY LUIS', '1.400'], gracias = 'GRACIAS' }) {
    const cols = vertical ? 40 : 56, filas = 1400 / cols, n = 1400, r = azar(3), MOD = vertical ? 10 : 14, JUNTA = 0.07;
    const X = (i) => { const c = i % cols; return c - cols / 2 + 0.5 + (Math.floor(c / MOD) - (cols / MOD - 1) / 2) * JUNTA; }, Y = (i) => filas / 2 - 0.5 - Math.floor(i / cols);
    const AN = cols + (cols / MOD - 1) * JUNTA, bajo = -filas / 2 - 0.7, PISO = bajo - 0.7;
    escena.background = new THREE.Color('#030304'); escena.fog = new THREE.Fog('#030304', 60, 190);
    escena.environment = luzDeEstudio(renderer, { fondo: '#050607', paneles: [
      { en: [-13, 9, 9], tam: [3, 20], fuerza: 9, color: '#ffe3c4' }, { en: [4, 16, 9], tam: [24, 2.5], fuerza: 5 }, { en: [17, 3, 8], tam: [2.5, 18], fuerza: 7, color: '#bcd2ff' }] });
    escena.environmentIntensity = 0.42;
    const foco = (color, f, en, a, sombra) => { const l = new THREE.SpotLight(color, f, 0, a, 1, 0); l.position.set(...en); if (sombra) { l.castShadow = true; l.shadow.mapSize.setScalar(movil ? 2048 : 4096); l.shadow.camera.near = 8; l.shadow.camera.far = 110; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 3; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; } escena.add(l, l.target); return l; };
    const clave = foco('#ffead2', 7.4, [-cols * 0.5, filas * 1.25, 34], vertical ? 0.66 : 0.72, true), contra = foco('#b9cdf0', 1.5, [cols * 0.95, 9, 16], 0.8, false);
    contra.target.position.set(cols * 0.1, 0, 0);

    const seg = movil ? 22 : 40, gasto = desgaste(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), uno = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4(), cl = new THREE.Color();
    const celdas = new THREE.InstancedMesh(formaCelda(seg, movil), variar(new THREE.MeshPhysicalMaterial({ color: '#222427', roughness: 0.7, roughnessMap: gasto, bumpMap: gasto, bumpScale: 0.6 })), n);
    const imanes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.5, movil ? 7 : 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2927', metalness: 0.6, roughness: 0.75 }), n * 2);
    for (let i = 0; i < n; i++) { celdas.setMatrixAt(i, m4.makeTranslation(X(i), Y(i), 0)); for (let k = 0; k < 2; k++) imanes.setMatrixAt(i * 2 + k, m4.makeTranslation(X(i) + (k ? 0.327 : -0.327), Y(i) + (k ? -0.327 : 0.327), -0.27)); }
    celdas.receiveShadow = celdas.castShadow = imanes.receiveShadow = true;
    const atras = new THREE.Mesh(new THREE.PlaneGeometry(AN, filas), new THREE.MeshStandardMaterial({ color: '#050506', roughness: 1 })); atras.position.z = -0.52;
    const muro = new THREE.Group(); muro.add(celdas, imanes, atras); escena.add(muro);

    const negroM = new THREE.MeshPhysicalMaterial({ color: '#1b1c1e', metalness: 0.9, roughness: 0.46, roughnessMap: texturaGrano() });
    for (const [w, h, x, y] of [[AN + 1.5, 0.7, 0, filas / 2 + 0.36], [AN + 1.5, 0.7, 0, -filas / 2 - 0.36], [0.72, filas, -AN / 2 - 0.38, 0], [0.72, filas, AN / 2 + 0.38, 0]]) { const m = new THREE.Mesh(placa(w, h, 0.05, 1.7, 0.05), negroM); m.position.set(x, y, -0.35); m.castShadow = m.receiveShadow = true; muro.add(m); }
    for (const x of [-0.4, 0.4]) { const m = new THREE.Mesh(placa(1.4, 1.6, 0.05, 5, 0.05), negroM); m.position.set(x * AN, bajo - 0.8, -0.6); m.castShadow = true; muro.add(m); }
    // Pared de hormigón bañada por la luz que sale de detrás del tablero.
    const pared = new THREE.Mesh(new THREE.PlaneGeometry(320, 150), new THREE.ShaderMaterial({ uniforms: { mapa: { value: hormigon() }, medio: { value: new THREE.Vector2(AN / 2, filas / 2) }, piso: { value: PISO } },
      vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
      fragmentShader: `varying vec3 w; uniform sampler2D mapa; uniform vec2 medio; uniform float piso; ${RUIDO}
        void main(){ vec3 t = texture2D(mapa, w.xy / 38.).rgb; float g = dot(t, vec3(.333)); g = g * (.7 + .6 * fbm(w.xy * .09)); vec2 j = abs(fract(w.xy / vec2(26., 17.) + vec2(.5, .12)) - .5) * vec2(26., 17.); float junta = smoothstep(.02, .16, min(j.x, j.y));
          vec2 d = max(abs(w.xy) - medio, 0.); float l = length(d), luz = .34 * exp(-l / 4.2) + .085 * exp(-l / 17.); luz *= mix(1., .55, smoothstep(6., -20., w.y)); luz *= smoothstep(0., 2.5, w.y - piso) * .5 + .5;
          gl_FragColor = vec4(vec3(1.,.93,.84) * g * mix(.35, 1., junta) * luz * 1.5, 1.); }` })); pared.position.set(0, PISO + 75, -7); escena.add(pared);
    const piso = pisoEspejo({ ancho: 320, fondo: 130, y: PISO, tam: movil ? 512 : 1024, fuerza: 1.15, borroso: 1.1, muestras: movil ? 8 : 16, caida: 60, luz: [0, 6], radio: 26, color: '#060607', charco: '#1c1c1e' }); piso.position.z = 50; escena.add(piso);

    // Una cara color hueso y otra negra, como la pintura de los tableros de los buses.
    const disco = formaDisco(seg, movil), col = [], claro = new THREE.Color('#f4efe3'), negro = new THREE.Color('#0d0e0f'), nz = disco.attributes.normal;
    for (let i = 0; i < nz.count; i++) { const c = i < disco.userData.caras && nz.getZ(i) > 0 ? claro : negro; col.push(c.r, c.g, c.b); }
    disco.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const discos = new THREE.InstancedMesh(disco, variar(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.66, roughnessMap: gasto })), n);
    for (let i = 0; i < n; i++) { const v = 0.8 + r() * 0.2, viejo = r() < 0.035 ? 0.72 : 1; discos.setColorAt(i, cl.setRGB(v * viejo, v * viejo * (0.985 + r() * 0.015), v * viejo * (0.93 + r() * 0.05))); }
    discos.castShadow = discos.receiveShadow = true; discos.frustumCulled = celdas.frustumCulled = imanes.frustumCulled = false; muro.add(discos);

    // Polvo suspendido en la luz.
    const np = movil ? 70 : 200, pp = new Float32Array(np * 3); for (let i = 0; i < np; i++) pp.set([(r() - 0.5) * cols, (r() - 0.45) * filas * 1.3, 1 + r() * 20], i * 3);
    const tp = { value: 0 }, polvo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: tp },
      vertexShader: 'uniform float t; varying float a; void main(){ vec3 s = position; s.x += sin(t * .13 + position.z) * 1.6; s.y += sin(t * .17 + position.x * 2.) * 1.1; vec4 m = modelViewMatrix * vec4(s, 1.); a = smoothstep(1., 8., -m.z) * (.5 + .5 * sin(t * .7 + position.x * 9.)); gl_PointSize = clamp(95. / -m.z, 1.5, 9.); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.,.86,.68) * smoothstep(.5, .1, d) * a * .22, 1.); }' }));
    polvo.frustumCulled = false; Object.assign(escena.userData, { polvo, imanes, celdas, clave, contra }); escena.add(polvo);

    const giro = new Float32Array(n).fill(Math.PI), vel = new Float32Array(n), meta = new Uint8Array(n), turno = new Float32Array(n), toque = new Float32Array(n), roce = Float32Array.from({ length: n }, () => 0.8 + r() * 0.4), chueco = Float32Array.from({ length: n }, () => (r() - 0.5) * 0.13), ladeo = Float32Array.from({ length: n }, () => (r() - 0.5) * 0.09);
    const eje = new THREE.Vector3(1, 1, 0).normalize(), q2 = new THREE.Quaternion(), ejez = new THREE.Vector3(0, 0, 1);
    let reloj = 0, espera = 0, paso = 0, fijo = '', quietos = 0;
    // El tablero se refresca por columnas, como lo hace el controlador de uno real.
    const mostrar = (on) => { for (let i = 0; i < n; i++) if (meta[i] !== on[i]) { meta[i] = on[i]; turno[i] = quieto ? 0 : reloj + (i % cols) * 0.013 + Math.floor(i / cols) * 0.0035 + r() * 0.05; } };
    const texto = (t) => () => componer(t, cols, filas);
    const ciclo = cierre ? [texto(gracias)] : [texto(saludos[0]), texto(saludos[1]), () => dibujo(CHULO, cols, filas), texto(saludos[2]), () => dibujo(CARRITO, cols, filas)];
    const escribir = (t) => { fijo = limpiar(t).trim().slice(0, 24); espera = 0; if (fijo) mostrar(componer(fijo, cols, filas)); };
    if (quieto) mostrar(ciclo[0]());

    const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), en = new THREE.Vector3(), antes = new THREE.Vector3(NaN), mano = new THREE.Vector3(-2, 1, 0);
    const tocar = (x, y) => { for (let i = 0; i < n; i++) { const d = Math.hypot(X(i) - x, Y(i) - y); if (d < 2.1) toque[i] = reloj + 0.5 + (2.1 - d) * 0.16; } };
    const D = vertical ? filas * 1.02 : 0, V = (x, y, z) => new THREE.Vector3(x, y, z), P = V(), M = V();
    // Portada: el muro entero en la sala. Al bajar, la cámara se mete hasta ver el mecanismo.
    const hero = vertical ? { pos: V(-15, -9, 92), mira: V(0, -13, 0), lente: 38 } : { pos: V(-27, -8.5, 76), mira: V(0.6, -6.6, 0), lente: 31 };
    const macro = vertical ? { pos: V(-3.4, -3.2, 6.4), mira: V(1.2, 0.6, 0), lente: 34 } : { pos: V(-6.6, -2.2, 5.0), mira: V(1.6, 0.4, 0), lente: 30 };
    let entrada = quieto || cierre ? 1 : 0;
    return {
      viva: !quieto, vaiven: 5, escribir,
      camino(p, a) {
        const k = ir(p, 0.0, 0.8), e = 1 - Math.pow(1 - entrada, 4), ancho = vertical ? 1 : Math.max(1, 1.6 / a);
        P.copy(hero.pos).multiplyScalar(ancho); P.lerp(macro.pos, Math.pow(k, 0.62)); M.lerpVectors(hero.mira, macro.mira, suavizar(Math.min(1, k * 1.25)));
        P.lerp(M, (1 - e) * 0.42); P.y += (1 - e) * 5;
        return { pos: P, mira: M, lente: mezcla(hero.lente, macro.lente, k) };
      },
      actualizar({ p, dt, puntero }) {
        reloj += dt; tp.value = reloj; entrada = Math.min(1, entrada + dt / 3.4);
        const cerca = ir(p, 0.25, 0.8), d = camara.position.distanceTo(M);
        acabado.enfoque.value = mezcla(d * (vertical ? 1 : 0.985), camara.position.distanceTo(V(0.4, 0.2, 0)), cerca); acabado.apertura.value = mezcla(vertical ? 1.1 : 1.9, 1.75, cerca); acabado.vineta.value = 0.42; acabado.brillo.value = 0.1; acabado.expone.value = mezcla(0.5, 1, tramo(entrada, 0, 0.35)) * mezcla(1.12, 0.92, cerca); acabado.pelicula.value = 1;
        if (!quieto && reloj > espera) {
          if (cerca > 0.35) { // de cerca, una ola pasa por el tablero para que se vea girar
            const on = new Uint8Array(n); for (let i = 0; i < n; i++) on[i] = Math.sin(X(i) * 0.42 + Y(i) * 0.3 - paso * 1.5) + Math.sin(Y(i) * 0.5 + paso) * 0.6 > 0.1 ? 1 : 0; paso++; mostrar(on); espera = reloj + 1.25;
          } else { mostrar(fijo && (cierre || paso % 2 === 0 || reloj < 8) ? componer(cierre && paso % 2 ? gracias : fijo, cols, filas) : fijo && !cierre ? componer(fijo, cols, filas) : ciclo[paso % ciclo.length]()); paso++; espera = reloj + 4.2; }
        }
        if (puntero.dentro && p < 0.98) {
          rayo.setFromCamera(puntero, camara);
          if (rayo.ray.intersectPlane(plano, en)) { mano.lerp(en, 1 - Math.exp(-dt * 3)); if (!en.equals(antes)) { const l = isNaN(antes.x) ? 0 : en.distanceTo(antes), k = Math.min(12, Math.ceil(l / 1.5)) || 1; for (let j = 1; j <= k; j++) tocar(isNaN(antes.x) ? en.x : mezcla(antes.x, en.x, j / k), isNaN(antes.x) ? en.y : mezcla(antes.y, en.y, j / k)); antes.copy(en); } }
        } else { antes.set(NaN, NaN, NaN); mano.lerp(pos.set(-2 + Math.sin(reloj * 0.21) * 5, 1, 0), 1 - Math.exp(-dt * 0.8)); }
        clave.target.position.set(limitar(mano.x, -cols / 2, cols / 2) * 0.45, limitar(mano.y, -filas, filas) * 0.3, 0); // la luz sigue a la persona
        const h = Math.min(dt, 1 / 30) / 3; let mueve = 0;
        for (let i = 0; i < n; i++) {
          const on = (reloj >= turno[i] ? meta[i] : meta[i] ^ 1) ^ (toque[i] > reloj ? 1 : 0), fin = on ? 0 : Math.PI;
          if (!quieto && Math.abs(fin - giro[i]) < 0.002 && Math.abs(vel[i]) < 0.02) { giro[i] = fin; vel[i] = 0; } else { mueve++;
            if (quieto) giro[i] = fin; else for (let k = 0; k < 3; k++) { vel[i] += ((fin - giro[i]) * 230 - vel[i] * 13) * roce[i] * h; giro[i] += vel[i] * h; if (giro[i] < 0) { giro[i] = 0; vel[i] *= -0.36; } if (giro[i] > Math.PI) { giro[i] = Math.PI; vel[i] *= -0.36; } } }
          q.setFromAxisAngle(eje, giro[i] + chueco[i]).premultiply(q2.setFromAxisAngle(ejez, ladeo[i])); discos.setMatrixAt(i, m4.compose(pos.set(X(i), Y(i), 0), q, uno));
        }
        quietos = mueve ? 0 : quietos + 1; if (quietos < 3) discos.instanceMatrix.needsUpdate = true; clave.shadow.needsUpdate = true;
      },
    };
  },
};
