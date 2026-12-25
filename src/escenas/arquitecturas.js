// Dos problemas, dos arquitecturas: la tienda es un solo programa con 4 módulos;
// la aseguradora son 9 servicios que se avisan por Kafka. Se toca una pieza y se ve qué pasa cuando falla.
import * as THREE from 'three';
import { placa, pisoEspejo, cupula, luzDeEstudio, lienzo, azar, suavizar, limitar, mezcla, ir } from '../estudio.js';

const TIENDA = ['Catálogo', 'Pedidos', 'Cotizaciones', 'Usuarios'];
const SERVICIOS = ['Productos', 'Pólizas', 'Cotizaciones', 'Clientes', 'Siniestros', 'Pagos', 'Avisos', 'Fidelidad', 'Identidad'];
const LADO = 1.42, GRUESO = 0.66, HUECO = 0.2;
function letrero(texto, { color = '#0b0c0e', peso = 650, alto = 256, ancho = 1024, cuerpo = 208 } = {}) {
  return lienzo(ancho, alto, (c) => { let s = cuerpo; do { c.font = `${peso} ${s}px Geist, sans-serif`; s -= 4; } while (c.measureText(texto).width > ancho * 0.92); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, ancho / 2, alto / 2 + 6); });
}
const calco = (tex, w, h, extra) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, ...extra })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };

export default {
  id: 'arquitecturas', TIENDA, SERVICIOS,
  async montar({ escena, camara, renderer, movil, vertical, quieto, lienzoDom, acabado, avisar = () => {}, piezas = { tienda: TIENDA, aseguradora: SERVICIOS } }) {
    const r = azar(5);
    escena.background = new THREE.Color('#050506');
    escena.environment = luzDeEstudio(renderer, { fondo: '#0a0b0d', paneles: [
      { en: [0, 15, -4], tam: [18, 6], fuerza: 7 }, { en: [-15, 7, 4], tam: [2.6, 14], fuerza: 8, color: '#e8f0ff' }, { en: [15, 6, -4], tam: [2.6, 14], fuerza: 6, color: '#fff1e2' }, { en: [2, 6, 16], tam: [14, 2.4], fuerza: 2 }] });
    escena.environmentIntensity = 0.8;
    escena.add(pisoEspejo({ ancho: 110, fondo: 90, tam: movil ? 512 : 1024, color: '#08090a', charco: '#34363a', fuerza: 0.45, borroso: 1.4, muestras: movil ? 8 : 14, caida: 18, luz: [0, 0], radio: 7 }));
    cupula(escena, { movil, fuerza: 1.55, area: 8.2, radio: 20, lejos: 44, dir: [-6, 9, 5], borroso: 11 });

    const RX = vertical ? 1.65 : 2.15, RZ = vertical ? 2.75 : 2.0, SX = vertical ? 3.05 : 4.35, SZ = vertical ? 5.1 : 4.1;
    const ang = (i) => (i / 9) * Math.PI * 2 - Math.PI / 2;
    const anillo = (a, y = 0.33) => new THREE.Vector3(Math.cos(a) * RX, y, Math.sin(a) * RZ);
    const sitio = (i) => new THREE.Vector3(Math.cos(ang(i)) * SX, GRUESO / 2, Math.sin(ang(i)) * SZ);
    const casa = (i) => new THREE.Vector3((i % 2 ? 1 : -1) * (LADO + HUECO) / 2, 0.42, (i < 2 ? -1 : 1) * (LADO + HUECO) / 2);

    // Bloques de cerámica esmaltada con su nombre encima y una luz de estado.
    const forma = placa(LADO, LADO, 0.2, GRUESO, 0.06, movil ? 4 : 7).rotateX(-Math.PI / 2), lima = new THREE.Color('#dfe2e4'), blanco = new THREE.Color('#dfe2e4'), apagadoC = new THREE.Color('#24262a');
    const bloques = SERVICIOS.map((_, i) => {
      const g = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.09 });
      const cuerpo = new THREE.Mesh(forma, mat); cuerpo.castShadow = cuerpo.receiveShadow = true; cuerpo.userData.i = i; g.add(cuerpo);
      const alto = GRUESO / 2 + 0.002, nuevo = calco(letrero(piezas.aseguradora[i]), LADO * 0.94, LADO * 0.235), viejo = TIENDA[i] && calco(letrero(piezas.tienda[i]), LADO * 0.94, LADO * 0.235);
      for (const c of [nuevo, viejo]) if (c) { c.position.set(0, alto, 0.12); g.add(c); }
      const luz = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.2, 6, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#2fbf5a', emissiveIntensity: 2.2, roughness: 0.4 }));
      luz.position.set(0, alto + 0.004, -0.3); g.add(luz); escena.add(g);
      return { g, mat, luz, nuevo, viejo, i, malo: false, dano: 0 };
    });

    // Bandeja de la tienda: todo comparte la misma caja y una sola entrada.
    const caja = new THREE.Group(), mb = new THREE.MeshPhysicalMaterial({ color: '#17191c', roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2 }), L = LADO * 2 + HUECO + 0.5;
    const fondo = new THREE.Mesh(placa(L, L, 0.34, 0.3, 0.05, 6).rotateX(-Math.PI / 2), mb); fondo.position.y = 0.15; fondo.castShadow = fondo.receiveShadow = true; caja.add(fondo);
    escena.add(caja);

    // Tubos de vidrio
    const vidrio = new THREE.MeshPhysicalMaterial({ color: '#dfe6ee', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true, opacity: 0.26, depthWrite: false, envMapIntensity: 1.6 });
    const curvaAnillo = new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, k) => anillo((k / 64) * Math.PI * 2)), true);
    const red = new THREE.Group(); red.add(new THREE.Mesh(new THREE.TubeGeometry(curvaAnillo, 200, 0.17, 16, true), vidrio));
    // el punto del anillo más cercano a cada bloque es donde se conecta
    const boca = SERVICIOS.map((_, i) => { const s = sitio(i); let mejor = 0, d = 1e9; for (let k = 0; k < 720; k++) { const a = (k / 720) * Math.PI * 2 - Math.PI, q = anillo(a).distanceTo(s); if (q < d) { d = q; mejor = a; } } return mejor; });
    const puerta = SERVICIOS.map((_, i) => { const s = sitio(i), b = anillo(boca[i]); const d = b.clone().sub(s).setY(0), k = (LADO / 2 - 0.03) / Math.max(Math.abs(d.x), Math.abs(d.z)); return s.clone().addScaledVector(d, k).setY(0.33); });
    SERVICIOS.forEach((_, i) => { const c = new THREE.LineCurve3(anillo(boca[i]), puerta[i]); red.add(new THREE.Mesh(new THREE.TubeGeometry(c, 1, 0.13, 14), vidrio)); });
    escena.add(red);
    const rotulo = calco(letrero('Kafka', { color: '#ffffff', peso: 700, cuerpo: 220 }), 2.0, 0.5); rotulo.position.set(0, 0.012, 0); escena.add(rotulo);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.16, L / 2 - 0.05), new THREE.Vector3(0, 0.12, L / 2 + 0.7), new THREE.Vector3(0.6, 0.1, L / 2 + 2.2), new THREE.Vector3(0.3, 0.1, L / 2 + 5), new THREE.Vector3(1.6, 0.1, L / 2 + 14)]), 80, 0.08, 12), new THREE.MeshPhysicalMaterial({ color: '#e8ecf5', roughness: 0.45, clearcoat: 0.4 }));
    cable.castShadow = true; caja.add(cable);

    // Mensajes: perlas que salen de un bloque, dan la vuelta por el anillo y entran a otro.
    const N = vertical ? 34 : 46, perlas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.082, 18, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', emissive: '#fff3df', emissiveIntensity: 1.7, roughness: 0.2, clearcoat: 1 }), N);
    perlas.frustumCulled = false; perlas.castShadow = true; escena.add(perlas);
    const otro = (i) => { const malos = bloques.filter((b) => b.malo && b.i !== i); if (malos.length && r() < 0.4) return malos[Math.floor(r() * malos.length)].i; let j; do j = Math.floor(r() * 9); while (j === i); return j; }, corto = (d) => Math.atan2(Math.sin(d), Math.cos(d));
    const ms = Array.from({ length: N }, () => { const de = Math.floor(r() * 9); return { de, a: otro(de), t: r() * 0.9, fase: 'sale', ang: 0, v: 0.8 + r() * 0.35, retardo: r() * 5 }; });
    const pos = new THREE.Vector3(), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), esc = new THREE.Vector3();
    const mover = (m, dt, cola) => {
      if ((m.retardo -= dt) > 0) return null;
      const largoRadial = 0.9;
      if (m.fase === 'sale') { m.t += (dt * m.v * 1.6) / largoRadial; pos.lerpVectors(puerta[m.de], anillo(boca[m.de]), limitar(m.t)); if (m.t >= 1) { m.fase = 'gira'; m.ang = boca[m.de]; } return pos; }
      if (m.fase === 'gira') {
        const d = corto(boca[m.a] - m.ang), s = Math.sign(d) || 1; m.sentido ??= s;
        const tope = bloques[m.a].malo ? cola[m.a]++ * 0.088 + 0.02 : 0, falta = Math.abs(d) - tope;
        if (falta > 0) m.ang += m.sentido * Math.min(falta, (dt * m.v * 1.6) / ((RX + RZ) / 2));
        if (!bloques[m.a].malo && Math.abs(corto(boca[m.a] - m.ang)) < 0.012) { m.fase = 'entra'; m.t = 0; m.sentido = undefined; }
        return pos.copy(anillo(m.ang));
      }
      m.t += (dt * m.v * 1.6) / largoRadial; pos.lerpVectors(anillo(boca[m.a]), puerta[m.a], limitar(m.t));
      if (m.t >= 1) { m.de = bloques[m.a].malo ? bloques.findIndex((b) => !b.malo) : m.a; if (m.de < 0) m.de = m.a; m.a = otro(m.de); m.t = 0; m.fase = 'sale'; m.retardo = 0.2 + r() * 1.6; }
      return pos;
    };
    // En la tienda los mensajes corren por el canal entre los cuatro bloques.
    const interno = (k, t) => { const c = [[0, 1.9], [0, 0.1], [k % 2 ? 1.5 : -1.5, 0], [0, 0], [0, k % 3 ? -1.5 : 1.5]], n = c.length, x = ((t * 0.32 + k / 14) % 1) * n, i = Math.floor(x), f = x - i, a = c[i % n], b = c[(i + 1) % n]; return pos.set(mezcla(a[0], b[0], f), 0.4, mezcla(a[1], b[1], f)); };

    let modo = 'tienda', m = 0, reloj = 0, vivo = 1, lejos = 10;
    const cuantos = () => (modo === 'tienda' ? 4 : 9), contar = () => avisar({ modo, malos: bloques.filter((b) => b.malo).map((b) => b.i) });
    const cambiar = (x) => { modo = x; bloques.forEach((b) => (b.malo = false)); contar(); };
    const danar = (i) => { if (i >= cuantos()) return; const b = bloques[i], v = !b.malo; if (modo === 'tienda') bloques.forEach((x) => (x.malo = false)); b.malo = v; contar(); };
    const rayo = new THREE.Raycaster(), cuerpos = bloques.map((b) => b.g.children[0]); let bajo = null, bajoI = -1;
    const cual = (pt) => { rayo.setFromCamera(pt, camara); return rayo.intersectObjects(cuerpos.slice(0, cuantos()))[0]?.object.userData.i ?? -1; };

    const verde = new THREE.Color('#2fbf5a'), rojo = new THREE.Color('#ff3b20'), pd = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), PA = new THREE.Vector3(), PB = new THREE.Vector3();
    return {
      viva: true, vaiven: 0.8, modo: cambiar, danar, margen: (a) => (a > 1.15 ? [-0.16, 0] : [0, mezcla(0.165, 0.185, suavizar(m))]),
      camino: () => { const k = suavizar(m); return vertical
        ? { pos: PA.set(-2.5, 11.9, 10.4).lerp(A.set(0, 31.5, 21.7), k), mira: PB.set(0, 0.2, 0).lerp(B.set(0, 0, 0), k), lente: 30 }
        : { pos: PA.set(-3.4, 6.6, 7.6).lerp(A.set(-1.6, 17.2, 13.6), k), mira: PB.set(0, 0.2, 0).lerp(B.set(0, 0, 0), k), lente: 28 }; },
      clic(pt) { const i = cual(pt); if (i >= 0) danar(i); },
      actualizar({ dt, puntero }) {
        lejos = PA.distanceTo(PB); acabado.enfoque.value = lejos * 0.98; acabado.apertura.value = vertical ? 0.25 : 0.6; acabado.vineta.value = 0.3; acabado.brillo.value = 0.07; acabado.expone.value = 1; acabado.pelicula.value = 0;
        reloj += dt; const fin = modo === 'tienda' ? 0 : 1; m = quieto ? fin : m + Math.sign(fin - m) * Math.min(Math.abs(fin - m), dt / 1.7);
        const caida = modo === 'tienda' && bloques.some((b) => b.malo); vivo = mezcla(vivo, caida ? 0 : 1, 1 - Math.exp(-dt * 7));
        if (puntero.dentro) { bajoI = cual(puntero); lienzoDom.style.cursor = bajoI >= 0 ? 'pointer' : ''; } else bajoI = -1;
        const kc = ir(m, 0, 0.45); caja.position.y = -kc * 0.9; caja.visible = kc < 0.999;
        const kr = ir(m, 0.45, 0.95); red.visible = rotulo.visible = kr > 0.001; red.scale.setScalar(mezcla(0.6, 1, kr)); red.position.y = (1 - kr) * -0.6; vidrio.opacity = 0.26 * kr; rotulo.material.opacity = kr * 0.95;
        bloques.forEach((b) => {
          const d = b.i * 0.035, k = ir(m, 0.08 + d, 0.62 + d), extra = b.i >= 4;
          if (extra) { pd.copy(sitio(b.i)); pd.y += (1 - ir(m, 0.2 + d, 0.72 + d)) * 13; b.g.position.copy(pd); b.g.visible = m > 0.02; b.g.rotation.y = (1 - k) * 0.6; }
          else { b.g.position.lerpVectors(casa(b.i), sitio(b.i), k); b.g.position.y += Math.sin(k * Math.PI) * 1.5 + (1 - k) * 0.28; b.g.rotation.y = Math.sin(k * Math.PI) * 0.35; }
          b.dano = mezcla(b.dano, b.malo ? 1 : 0, 1 - Math.exp(-dt * 9));
          const gris = Math.max(b.dano, extra ? 0 : (1 - vivo) * (1 - k));
          b.g.position.y -= b.dano * 0.17; b.g.rotation.z = b.dano * 0.11; b.g.position.y += b.i === bajoI ? 0.07 : 0;
          b.mat.color.copy(extra ? blanco : A.set(0, 0, 0) && lima.clone().lerp(blanco, k)).lerp(apagadoC, gris * 0.85); b.mat.envMapIntensity = 1 - gris * 0.55;
          b.luz.material.emissive.copy(verde).lerp(rojo, b.dano); b.luz.material.emissiveIntensity = b.dano > 0.5 ? 2.2 + Math.sin(reloj * 7) * 1.2 : 2.2 * (1 - gris);
          b.nuevo.material.opacity = extra ? 1 : limitar(k * 3 - 1.6); if (b.viejo) b.viejo.material.opacity = limitar(1 - k * 3);
        });
        const cola = new Uint8Array(9), marcha = quieto ? 0 : dt;
        ms.forEach((x, k) => {
          let e = 0; if (m > 0.93) { const s = mover(x, marcha, cola); if (s) e = 1; } else if (m < 0.05 && k < 14) { x.reloj = (x.reloj ?? reloj) + marcha * vivo; interno(k, x.reloj); e = vivo; }
          x.e = mezcla(x.e ?? 0, e, 1 - Math.exp(-dt * 10)); perlas.setMatrixAt(k, m4.compose(pos, q0, esc.setScalar(Math.max(x.e, 1e-4))));
        });
        perlas.instanceMatrix.needsUpdate = true;
      },
    };
  },
};
