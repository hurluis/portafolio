// Una tienda por dentro: el portátil abre, la pantalla se separa en capas y vuelve a armarse.
import * as THREE from 'three';
import { placa, pisoEspejo, cupula, luzDeEstudio, aluminio, lienzo, recorrido, ir, tramo, limitar, mezcla, contorno } from '../estudio.js';

const ANCHO = 3.04, FONDO = 2.12, PW = 2.86, PH = 1.7875; // la pantalla es 16:10, como la captura
const CAPTURA = [1920, 1200];
// Pedazos reales de la portada: [x, y, ancho, alto, altura, radio] en píxeles de la captura.
const PIEZAS = [
  [0, 0, 1920, 102, 0.03, 0], [48, 139, 1824, 954, 0.05, 28], [411, 16, 820, 69, 0.085, 14], [1527, 18, 148, 65, 0.085, 32],
  [69, 160, 940, 912, 0.12, 20], [1080, 290, 540, 176, 0.12, 6], [1080, 480, 690, 98, 0.1, 6],
  [1088, 596, 514, 35, 0.13, 17], [1088, 641, 322, 35, 0.13, 17], [1088, 686, 517, 35, 0.13, 17], [1080, 738, 250, 54, 0.14, 6],
  [1088, 812, 347, 74, 0.21, 36], [1448, 812, 349, 74, 0.17, 36], [1800, 1080, 84, 84, 0.2, 42],
];
const CODIGO = [
  ['// El carrito arma el pedido', 0], ['export function mensajePedido(carrito: Linea[]) {', 0], ['const total = carrito.reduce(', 1],
  ['(suma, l) => suma + l.precio * l.cantidad, 0);', 2], ['const lineas = carrito.map(', 1], ['(l) => `${l.cantidad} x ${l.nombre}`);', 2], ['', 0],
  ["return `Hola, quiero pedir:\\n${lineas.join('\\n')}", 1], ["Total: $${total.toLocaleString('es-CO')}`;", 1], ['}', 0],
];
const TABLAS = [
  ['productos', 'nombre', 'precio', 'oferta hasta'], ['categorías', 'nombre', 'orden'],
  ['variantes', 'producto', 'presentación', 'precio'], ['fotos y videos', 'producto', 'archivo', 'orden'],
];
const TECLAS = [
  ['esc', ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`), ''],
  ['|', ...'1234567890', "'", '¿', ['⌫', 1.5]],
  [['⇥', 1.5], ...'QWERTYUIOP', '´', '+', '}'],
  [['⇪', 1.8], ...'ASDFGHJKLÑ', '{', ['↩', 1.7]],
  [['⇧', 1.3], '<', ...'ZXCVBNM', ',', '.', '-', ['⇧', 2.2]],
  ['fn', '⌃', '⌥', ['⌘', 1.25], ['', 5.05], ['⌘', 1.25], '⌥', '←', '↑', '→'],
];

function teclado(movil) {
  const g = new THREE.Group(), u = 0.181, hueco = 0.02, ancho = 14.5 * u, alto = 5.55 * u;
  const pozo = new THREE.Mesh(new THREE.ShapeGeometry(contorno(ancho + 0.04, alto + 0.04, 0.05), 8), new THREE.MeshStandardMaterial({ color: '#0b0c0d', roughness: 0.9 }));
  pozo.receiveShadow = true; g.add(pozo);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#17191b', roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.5 });
  const letras = [], formas = new Map();
  let y = alto / 2;
  TECLAS.forEach((fila, f) => {
    const h = f === 0 ? 0.55 : 1;
    let x = -ancho / 2;
    fila.forEach((t) => {
      const [txt, w] = Array.isArray(t) ? t : [t, fila.length === 14 && f === 0 ? 14.5 / 14 : 1];
      const k = `${w.toFixed(2)}|${h}`;
      if (!formas.has(k)) formas.set(k, [placa(w * u - hueco, h * u - hueco, 0.022, 0.028, 0.007, movil ? 1 : 2), []]);
      formas.get(k)[1].push([x + (w * u) / 2, y - (h * u) / 2]);
      letras.push([txt, x + (w * u) / 2, y - (h * u) / 2, f]);
      x += w * u;
    });
    y -= h * u;
  });
  const m4 = new THREE.Matrix4();
  for (const [geo, sitios] of formas.values()) {
    const im = new THREE.InstancedMesh(geo, mat, sitios.length);
    sitios.forEach(([a, b], i) => im.setMatrixAt(i, m4.makeTranslation(a, b, 0.012)));
    im.castShadow = im.receiveShadow = true; g.add(im);
  }
  const S = 2048 / ancho;
  const tex = lienzo(2048, Math.round(alto * S), (c, w, hh) => {
    c.fillStyle = '#e9ece8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [t, x, yy, f] of letras) { c.font = `500 ${f === 0 ? 20 : t.length > 1 ? 28 : 42}px Geist, sans-serif`; c.fillText(t, x * S + w / 2, hh / 2 - yy * S); }
  });
  const capa = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: '#c9cdc9' }));
  capa.position.z = 0.0275; g.add(capa);
  return g;
}

function portatil(imagen, movil) {
  const g = new THREE.Group(), metal = aluminio();
  const base = new THREE.Mesh(placa(ANCHO, FONDO, 0.14, 0.1, 0.028, 6), metal);
  base.rotation.x = -Math.PI / 2; base.position.y = 0.06; base.castShadow = base.receiveShadow = true; g.add(base);
  const cara = new THREE.Group(); cara.rotation.x = -Math.PI / 2; cara.position.y = 0.1105; g.add(cara);
  const t = teclado(movil); t.position.set(0, 0.32, 0.0005); cara.add(t);
  const borde = new THREE.Mesh(new THREE.ShapeGeometry(contorno(1.262, 0.742, 0.05), 8), new THREE.MeshStandardMaterial({ color: '#6d7174', roughness: 0.7, metalness: 0.6 }));
  borde.position.set(0, -0.62, 0.0006); cara.add(borde);
  const tactil = new THREE.Mesh(new THREE.ShapeGeometry(contorno(1.25, 0.73, 0.045), 8), aluminio('#d9dcde', { roughness: 0.34 }));
  tactil.position.set(0, -0.62, 0.0012); tactil.receiveShadow = true; cara.add(tactil);
  const rejilla = lienzo(96, 640, (c) => { c.fillStyle = '#0c0d0e'; for (let y = 8; y < 640; y += 11) for (let x = 8; x < 92; x += 11) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } });
  for (const l of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.94), new THREE.MeshBasicMaterial({ map: rejilla, transparent: true, opacity: 0.75, depthWrite: false })); p.position.set(l * 1.415, 0.32, 0.001); cara.add(p); }
  const muesca = new THREE.Mesh(placa(0.42, 0.034, 0.016, 0.02, 0.004), aluminio('#8d9194', { roughness: 0.55 }));
  muesca.position.set(0, 0.093, FONDO / 2 - 0.006); g.add(muesca);
  const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, ANCHO - 0.5, 20), new THREE.MeshStandardMaterial({ color: '#25282a', roughness: 0.5, metalness: 0.7 }));
  eje.rotation.z = Math.PI / 2; eje.position.set(0, 0.112, -FONDO / 2 + 0.02); g.add(eje);

  const tapa = new THREE.Group(); tapa.position.set(0, 0.125, -FONDO / 2 + 0.025); g.add(tapa);
  const dorso = new THREE.Mesh(placa(ANCHO, 2.02, 0.14, 0.046, 0.016, 5), metal);
  dorso.position.y = 1.03; dorso.castShadow = dorso.receiveShadow = true; tapa.add(dorso);
  const firma = lienzo(512, 256, (c, w, h) => { c.fillStyle = '#fff'; c.font = '700 210px Geist, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '-14px'; c.fillText('luis', w / 2, h / 2 - 6); });
  const sello = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), aluminio('#5d6265', { roughness: 0.16, roughnessMap: null, alphaMap: firma, transparent: true }));
  sello.position.set(0, 1.03, -0.0238); sello.rotation.set(0, Math.PI, Math.PI); tapa.add(sello);
  const marco = new THREE.Mesh(placa(2.985, 1.965, 0.115, 0.008, 0.002), new THREE.MeshPhysicalMaterial({ color: '#050606', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }));
  marco.position.set(0, 1.03, 0.0235); tapa.add(marco);
  const esquinas = new THREE.ShapeGeometry(contorno(PW, PH, 0.045), 10), uv = esquinas.attributes.uv, po = esquinas.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / PW + 0.5, po.getY(i) / PH + 0.5);
  const pantalla = new THREE.Mesh(esquinas, new THREE.MeshBasicMaterial({ map: imagen }));
  pantalla.position.set(0, 1.05, 0.0285); tapa.add(pantalla);
  const vidrio = new THREE.Mesh(esquinas, new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.06, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.55 }));
  vidrio.position.set(0, 1.05, 0.0295); tapa.add(vidrio);
  return { g, tapa, pantalla };
}

const losa = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, ...extra });
const sombrear = (m) => { m.castShadow = m.receiveShadow = true; return m; };

function capaInterfaz(imagen) {
  const g = new THREE.Group(), [W, H] = CAPTURA, img = imagen.image, partes = [];
  // Debajo de cada pieza se borra el original para que no se vea doble cuando flota.
  const borrar = (c, lista) => lista.forEach(([x, y, w, h]) => { const p = c.getImageData(Math.min(x + w + 3, W - 2), y + 2, 1, 1).data; c.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; c.fillRect(x - 1, y - 1, w + 2, h + 2); });
  const hoja = (dentro) => lienzo(W, H, (c) => { c.drawImage(img, 0, 0, W, H); borrar(c, dentro); });
  const fondo = lienzo(W, H, (c) => { c.fillStyle = '#eef0f2'; c.fillRect(0, 0, W, H); });
  const barra = hoja([PIEZAS[2], PIEZAS[3]]), tarjeta = hoja(PIEZAS.slice(4, 13));
  g.add(sombrear(new THREE.Mesh(placa(PW, PH, 0.045, 0.02, 0.005), losa('#fff', { map: fondo }))));
  PIEZAS.forEach(([x, y, w, h, z, r], i) => {
    const a = (w / W) * PW, b = (h / H) * PH;
    const m = sombrear(new THREE.Mesh(placa(a, b, Math.max(0.004, Math.min((r / W) * PW, b / 2 - 0.001)), 0.014, 0.003, 2, [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]), losa('#fff', { map: i === 0 ? barra : i === 1 ? tarjeta : imagen, clearcoat: 0.35 })));
    m.position.set((x + w / 2) / W * PW - PW / 2, PH / 2 - (y + h / 2) / H * PH, 0); g.add(m); partes.push([m, z]);
  });
  g.userData.abrir = (e) => partes.forEach(([m, z]) => { m.position.z = 0.012 + z * (0.06 + e * 1.7); });
  return g;
}

function capaCodigo() {
  const tex = lienzo(2048, 1280, (c, w, h) => {
    c.fillStyle = '#12171a'; c.fillRect(0, 0, w, h); c.font = '500 50px "Geist Mono", monospace'; c.textBaseline = 'middle';
    CODIGO.forEach(([l, n], i) => {
      const y = 205 + i * 98; c.fillStyle = '#4b5657'; c.fillText(String(i + 1).padStart(2), 100, y);
      let x = 230 + n * 62;
      for (const t of l.startsWith('//') ? [l] : l.split(/(\b(?:export|function|const|return)\b|`[^`]*`?|\d+|[{}()[\]=>;,.:+*$]+)/)) {
        c.fillStyle = l.startsWith('//') ? '#7f8d86' : /^(export|function|const|return)$/.test(t) ? '#a6e34d' : /^`|^\d/.test(t) ? '#ffd08a' : /^[{}()[\]=>;,.:+*$]+$/.test(t) ? '#8fa3a0' : '#eef3ee';
        c.fillText(t, x, y); x += c.measureText(t).width;
      }
    });
  });
  const g = new THREE.Group(); g.add(sombrear(new THREE.Mesh(placa(PW, PH, 0.045, 0.045, 0.01), losa('#fff', { map: tex })))); return g;
}

function capaDatos() {
  const g = new THREE.Group(), sitios = [[-0.72, 0.42], [0.72, 0.42], [-0.72, -0.42], [0.72, -0.42]];
  const fondo = lienzo(2048, 1280, (c, w, h) => {
    c.fillStyle = '#23282b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8d979c'; c.lineWidth = 9; c.lineJoin = 'round';
    for (const [a, b] of [[[508, 340], [1540, 340]], [[508, 340], [508, 940]], [[508, 940], [1540, 940]]]) { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  });
  g.add(sombrear(new THREE.Mesh(placa(PW, PH, 0.045, 0.045, 0.01), losa('#fff', { map: fondo }))));
  TABLAS.forEach(([titulo, ...campos], i) => {
    const w = 1.02, h = 0.64;
    const tex = lienzo(1020, 640, (c) => {
      c.fillStyle = '#fbfdf8'; c.fillRect(0, 0, 1020, 640); c.fillStyle = '#17240c'; c.fillRect(0, 0, 1020, 172);
      c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '600 78px Geist, sans-serif'; c.fillText(titulo, 56, 90);
      c.font = '450 68px Geist, sans-serif'; campos.forEach((f, k) => { c.fillStyle = '#25311c'; c.fillText(f, 56, 258 + k * 128); c.fillStyle = '#dfe7d6'; c.fillRect(56, 318 + k * 128, 908, 4); });
    });
    const m = sombrear(new THREE.Mesh(placa(w, h, 0.05, 0.05, 0.012), losa('#fff', { map: tex })));
    m.position.set(sitios[i][0], sitios[i][1], 0.05); g.add(m);
  });
  return g;
}

function capaPruebas() {
  const g = new THREE.Group(), n = 1400, oscuro = new THREE.Color('#1b3a25'), vivo = new THREE.Color('#a9ee3f'), c = new THREE.Color();
  const tex = lienzo(2048, 1280, (x, w, h) => {
    x.fillStyle = '#101314'; x.fillRect(0, 0, w, h); x.fillStyle = '#eef6e6'; x.font = '600 96px Geist, sans-serif'; x.textBaseline = 'middle';
    x.fillText('Más de 1.400 pruebas', 100, 150); x.fillStyle = '#a9ee3f'; x.fillRect(100, 226, 90, 8);
  });
  g.add(sombrear(new THREE.Mesh(placa(PW, PH, 0.045, 0.045, 0.01), losa('#fff', { map: tex }))));
  const luces = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0155, 10, 6), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.25, clearcoat: 1 }), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { luces.setMatrixAt(i, m.makeTranslation(-1.28 + (i % 56) * 0.0465, 0.42 - Math.floor(i / 56) * 0.0465, 0.024)); luces.setColorAt(i, oscuro); }
  g.add(luces);
  let antes = -1;
  g.userData.probar = (k) => {
    const hasta = Math.round(k * n); if (hasta === antes) return; antes = hasta;
    for (let i = 0; i < n; i++) luces.setColorAt(i, c.copy(i < hasta ? vivo : oscuro));
    luces.instanceColor.needsUpdate = true;
  };
  return g;
}

function telefono(imagen) {
  const g = new THREE.Group(), w = 0.78, h = 1.6;
  g.add(sombrear(new THREE.Mesh(placa(w, h, 0.12, 0.075, 0.022, 6), aluminio('#4a4e51', { roughness: 0.3 }))));
  g.add(Object.assign(new THREE.Mesh(placa(w - 0.03, h - 0.03, 0.108, 0.004, 0.001), new THREE.MeshPhysicalMaterial({ color: '#040505', roughness: 0.2, clearcoat: 1 }))));
  g.children[1].position.z = 0.038;
  const a = w - 0.065, b = h - 0.065, forma = new THREE.ShapeGeometry(contorno(a, b, 0.092), 12), uv = forma.attributes.uv, p = forma.attributes.position;
  const visto = (b / a) * (585 / 1140); // recorta abajo lo que no cabe, sin deformar
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / a + 0.5, 1 - (0.5 - p.getY(i) / b) * Math.min(visto, 1));
  const s = new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ map: imagen })); s.position.z = 0.0412; g.add(s);
  return g;
}

export default {
  id: 'tienda',
  async montar({ escena, renderer, cargar, movil, acabado }) {
    const [escritorio, celular] = await Promise.all([cargar('img/tienda-escritorio.jpg'), cargar('img/tienda-celular.jpg')]);
    // Estudio negro: el metal se dibuja solo con los reflejos de tres cajas de luz.
    escena.background = new THREE.Color('#050506');
    escena.environment = luzDeEstudio(renderer, { fondo: '#08090a', paneles: [
      { en: [0, 13, -3], tam: [16, 5], fuerza: 7 }, { en: [-14, 5, 3], tam: [2.2, 14], fuerza: 9, color: '#e8f0ff' }, { en: [14, 5, -3], tam: [2.6, 13], fuerza: 7, color: '#fff1e2' }, { en: [3, 6, 15], tam: [14, 2.4], fuerza: 2.2 }] });
    escena.environmentIntensity = 1.75;
    escena.add(pisoEspejo({ ancho: 90, fondo: 70, y: -0.012, tam: movil ? 512 : 1024, color: '#070708', charco: '#3a3b3e', fuerza: 0.5, borroso: 1.3, muestras: movil ? 8 : 14, caida: 13, luz: [0, 0.4], radio: 4.6 }));
    cupula(escena, { movil, fuerza: 3, area: 4.4, centro: [0, 0.8, 0], dir: [-5, 9, 6], borroso: 13 });

    const { g, tapa, pantalla } = portatil(escritorio, movil); escena.add(g);
    const capas = [capaInterfaz(escritorio), capaCodigo(), capaDatos(), capaPruebas()];
    const pila = new THREE.Group(); pila.position.set(0, 1.05, 0.05); tapa.add(pila); capas.forEach((c) => pila.add(c));
    const tel = telefono(celular); escena.add(tel);
    const ruta = recorrido([
      [0, [-3.4, 4.6, 8.2], [0, 0.35, 0.1], 26], [0.17, [0, 1.75, 8.4], [0, 1.08, -0.6], 25], [0.27, [0, 1.6, 7.6], [0, 1.12, -0.6], 25],
      [0.4, [7.0, 3.5, 7.6], [0.2, 1.35, 0.55], 27], [0.55, [6.6, 3.3, 7.4], [0.2, 1.55, 0.35], 27], [0.68, [6.1, 3.1, 7.2], [0.1, 1.6, 0], 27], [0.82, [5.5, 2.9, 7.0], [0, 1.65, -0.4], 27],
      [0.96, [-1.9, 2.1, 10.2], [0.5, 0.95, -0.2], 26], [1, [-1.6, 1.9, 9.9], [0.5, 0.95, -0.2], 26]]);
    const turnos = [[0.36, 0.48], [0.5, 0.61], [0.63, 0.74], [0.76, 0.87]];
    const atras = new THREE.Vector3(); let ancho = 1.6;
    // En pantallas angostas la cámara retrocede para que el objeto quepa completo.
    const camino = (p, a) => { ancho = a; const c = ruta(p); atras.copy(c.pos).sub(c.mira).multiplyScalar(mezcla(2.12, 1, tramo(a, 0.46, 1.45))); c.pos.copy(c.mira).add(atras); return c; };
    return {
      camino, viva: false, margen: (a) => (a > 1.15 ? [-0.15, 0] : [0, 0.13]),
      actualizar({ p }) {
        acabado.enfoque.value = atras.length() * 0.97; acabado.apertura.value = ancho > 1.15 ? 0.7 : 0.3; acabado.vineta.value = 0.3; acabado.brillo.value = 0.05; acabado.expone.value = 1; acabado.pelicula.value = 0;
        const abrir = ir(p, 0.02, 0.17), explotar = ir(p, 0.28, 0.4) * (1 - ir(p, 0.905, 0.96));
        tapa.rotation.x = mezcla(Math.PI / 2 - 0.012, mezcla(-0.3, -0.1, explotar), abrir);
        const luz = ir(p, 0.06, 0.15) * mezcla(0.92, 0.16, explotar);
        pantalla.material.color.setScalar(luz);
        pila.visible = explotar > 0.002;
        capas.forEach((c, i) => {
          const [a, b] = turnos[i], turno = ir(p, a - 0.03, a + 0.025) * (1 - ir(p, b - 0.01, b + 0.03));
          // La capa que ya se contó sube y sale de cuadro; al final bajan todas, de atrás hacia adelante.
          const fuera = i === 3 ? 0 : ir(p, b - 0.005, b + 0.045) * (1 - ir(p, 0.865 + (2 - i) * 0.012, 0.915 + (2 - i) * 0.012));
          c.position.set(0, turno * 0.2 * explotar + fuera * 4.6, explotar * (0.32 + (3 - i) * 0.55 + turno * (0.25 + i * 0.42)) - (1 - explotar) * i * 0.012);
          c.rotation.x = fuera * 0.5; c.scale.setScalar(1 + turno * 0.05); c.visible = fuera < 0.99;
        });
        capas[0].userData.abrir(explotar * (0.35 + 0.65 * ir(p, 0.33, 0.42) * (1 - ir(p, 0.48, 0.53))));
        capas[3].userData.probar(tramo(p, 0.755, 0.835));
        const sale = ir(p, 0.93, 0.985);
        tel.visible = sale > 0.001;
        tel.position.set(mezcla(6.5, 1.78, sale), 0.805, mezcla(1.6, 0.95, sale));
        tel.rotation.set(-0.03, mezcla(-2.4, -0.3, sale), 0);
      },
    };
  },
};
