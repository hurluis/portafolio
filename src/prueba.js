// Banco de pruebas: una escena sola, en el punto p y después de s segundos. prueba.html?e=muro&p=0&s=4
import * as THREE from 'three';
import { camaraOscura } from './estudio.js';
const a = new URLSearchParams(location.search), modulo = (await import(`./escenas/${a.get('e')}.js`)).default, movil = innerWidth < 720, c = document.querySelector('#lente');
const R = new THREE.WebGLRenderer({ canvas: c, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 400), foto = camaraOscura(R, movil), escena = new THREE.Scene(), puntero = new THREE.Vector2(); puntero.dentro = false;
R.setPixelRatio(devicePixelRatio); R.setSize(innerWidth, innerHeight, false); foto.medir(innerWidth, innerHeight, devicePixelRatio);
const cargar = async (u) => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
await document.fonts.load('600 40px Geist'); await document.fonts.load('500 40px "Geist Mono"');
const v = await modulo.montar({ escena, camara: cam, renderer: R, cargar, movil, vertical: innerWidth / innerHeight < 0.85, quieto: false, lienzoDom: c, acabado: foto.acabado, cierre: a.has('cierre') });
window.escena = escena; if (a.has('oculta')) a.get('oculta').split(',').forEach((k) => { escena.userData[k].visible = false; }); if (a.has('t')) v.escribir?.(a.get('t'));
if (a.has('x')) { puntero.set(+a.get('x'), +a.get('y')); puntero.dentro = true; }
if (a.has('modo')) v.modo?.(a.get('modo')); if (a.has('dana')) v.danar?.(+a.get('dana'));
const p = +a.get('p') || 0, dir = new THREE.Vector3(); foto.usar(escena, cam);
const poner = () => { const k = v.camino(p, innerWidth / innerHeight); cam.position.copy(k.pos); cam.lookAt(k.mira); cam.fov = k.lente; const m = v.margen?.(innerWidth / innerHeight) ?? [0, 0]; cam.setViewOffset(innerWidth, innerHeight, m[0] * innerWidth, m[1] * innerHeight, innerWidth, innerHeight); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
let t = 0; const s = +a.get('s') || 5; for (; t < s; t += 1 / 60) { poner(); v.actualizar({ p, t, dt: 1 / 60, puntero }); }
let n = 0, t0; const cuadro = (ahora) => { t += 1 / 60; poner(); v.actualizar({ p, t, dt: 1 / 60, puntero }); foto.disparar(t); if (++n === 12) { t0 = ahora; } if (n === (a.has('mide') ? 100 : 14)) { document.title = `listo ${Math.round((n - 12) * 1000 / (ahora - t0))} fps`; if (!a.has('sigue')) return; } requestAnimationFrame(cuadro); }; requestAnimationFrame(cuadro);
