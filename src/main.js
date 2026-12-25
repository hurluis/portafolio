import * as THREE from 'three';
import { camaraOscura, limitar, mezcla, soltar, tramo } from './estudio.js';
import { plantilla, cabecera } from './plantilla.js';
import { textos as T, contacto } from './contenido.js';

const $ = (s, en = document) => en.querySelector(s), $$ = (s, en = document) => [...en.querySelectorAll(s)], raiz = document.documentElement, lienzoDom = $('#lente'), cabeza = $('header');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer: coarse)').matches, movil = tactil || innerWidth < 720;
let id = 'es', t = (x) => x[id];

/* ---------- Escenas: un solo lienzo fijo detrás de la página; se dibuja la que esté a la vista ---------- */
const MODULOS = { muro: () => import('./escenas/muro.js'), tienda: () => import('./escenas/tienda.js'), huella: () => import('./escenas/huella.js'), arquitecturas: () => import('./escenas/arquitecturas.js') };
let R, foto, salas = [], sala, ocupada = false, calma = 0, tanda = 0, W = 0, H = 0, tope = Math.min(devicePixelRatio, movil ? 1.75 : 2), dpr = tope, lentas = 0, rapidas = 0, despierta = 0, antes = 0, px = 0, py = 0;
const puntero = new THREE.Vector2(), cargador = new THREE.TextureLoader(), dir = new THREE.Vector3(), lado = new THREE.Vector3(), arriba = new THREE.Vector3(0, 1, 0); puntero.dentro = false;
const cargar = async (url) => { const x = await cargador.loadAsync(url); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
const angosta = () => innerWidth / innerHeight < 0.85, sinTres = () => { raiz.classList.remove('tres'); R = null; };

if (raiz.classList.contains('tres')) try {
  R = new THREE.WebGLRenderer({ canvas: lienzoDom, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; foto = camaraOscura(R, movil);
  lienzoDom.addEventListener('webglcontextlost', sinTres);
} catch { sinTres(); }

function medir() {
  const w = innerWidth, h = lienzoDom.clientHeight || innerHeight; if (w === W && h === H && foto.dpr === dpr) return;
  W = w; H = h; foto.dpr = dpr; R.setPixelRatio(dpr); R.setSize(w, h, false); foto.medir(w, h, dpr); despierta = performance.now() + 400;
}
function cerrar(s) { if (s.escena) { s.escena.userData.soltar?.(); soltar(s.escena); } s.escena = s.vista = null; s.sec.classList.remove('lista'); }
async function abrir(s) {
  const mia = tanda, escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(30, W / H, 0.1, 400); ocupada = true;
  try {
    const modulo = (await MODULOS[s.nombre]()).default; await Promise.all(['600 40px Geist', '500 40px "Geist Mono"'].map((f) => document.fonts.load(f)));
    s.vertical = angosta();
    const vista = await modulo.montar({ escena, camara, renderer: R, cargar, movil, vertical: s.vertical, quieto, lienzoDom: s.sec, acabado: foto.acabado, cierre: s.cierre, avisar: pintarArquitectura,
      saludos: t(T.cierre.hola), gracias: t(T.cierre.muro), piezas: Object.fromEntries(Object.entries(T.arquitectura.piezas).map(([k, v]) => [k, v.map(t)])) });
    R.setRenderTarget(foto.blanco); const lista = R.compileAsync(escena, camara); R.setRenderTarget(null); await lista;
    if (mia !== tanda) { escena.userData.soltar?.(); return soltar(escena); }
    Object.assign(s, { escena, camara, vista }); s.sec.classList.add('lista'); s.sec.classList.remove('esperando');
    if (s.nombre === 'muro' && $('#frase').value) vista.escribir($('#frase').value);
  } catch (e) { console.error(e); if (mia === tanda) { s.fallo = true; s.sec.classList.add('esperando'); } soltar(escena); }
  finally { ocupada = false; calma = performance.now() + 900; despierta = calma + 600; }
}
// Se arma la escena visible y luego, con calma, las vecinas. En celular se sueltan las lejanas.
function atender(k, ahora) {
  if (movil) salas.forEach((s, i) => { if (s.vista && Math.abs(i - k) > 1) cerrar(s); });
  for (const s of salas) if (s.vista && s.vertical !== angosta() && s !== sala) cerrar(s);
  if (ocupada) return;
  const falta = [salas[k], salas[k + 1], salas[k - 1]].find((s) => s && !s.vista && !s.fallo); if (!falta) return;
  if (falta === salas[k]) { if (falta.nombre !== 'muro') falta.sec.classList.add('esperando'); abrir(falta); } else if (ahora > calma) abrir(falta);
}

function encuadrar(s, dt) {
  const a = W / H, { pos, mira, lente } = s.vista.camino(s.p, a), alto = s.vista.vaiven ?? 0.55, k = 1 - Math.exp(-dt * 4), c = s.camara, sigue = puntero.dentro && !tactil && !quieto;
  px = mezcla(px, sigue ? puntero.x : 0, k); py = mezcla(py, sigue ? puntero.y : 0, k);
  dir.copy(pos).sub(mira); lado.crossVectors(arriba, dir).normalize();
  c.position.copy(pos).addScaledVector(lado, px * alto); c.position.y += py * alto * 0.6; c.lookAt(mira); c.fov = lente; c.aspect = a;
  let [dx, dy] = s.vista.margen?.(a) ?? [0, 0];
  // Con panel fijo en pantalla vertical, el objeto se acomoda en el espacio que el texto deja libre.
  if (s.panel && !dx) { const techo = 64 / H, piso = s.panel.offsetTop / H; dy = 0.5 - (techo + piso) / 2; c.zoom = limitar((piso - techo) / 0.51, 0.5, 1.2); }
  c.setViewOffset(W, H, dx * W, dy * H, W, H); c.updateProjectionMatrix(); c.updateMatrixWorld();
}
function dichos(s, p) {
  for (const d of s.dichos) {
    const v = Math.min(d.de <= 0 ? 1 : tramo(p, d.de, d.de + 0.03), 1 - tramo(p, d.a - 0.03, d.a)); if (v === d.v) continue; d.v = v;
    d.e.style.opacity = v; d.e.style.visibility = v > 0.01 ? 'visible' : 'hidden'; d.e.style.transform = quieto || v === 1 ? '' : `translateY(${(1 - v) * (p < (d.de + d.a) / 2 ? 20 : -20)}px)`;
  }
}
function cuadro(ahora) {
  if (!R) return; requestAnimationFrame(cuadro); if (document.hidden) return;
  const dt = limitar((ahora - antes) / 1000, 0, 0.1), alto = innerHeight; antes = ahora; medir();
  let cual = null, k = 0, cerca = 1e9;
  salas.forEach((s, i) => { s.r = s.sec.getBoundingClientRect(); const d = Math.max(s.r.top - alto, -s.r.bottom); if (d < 0 && !cual) cual = s; if (d < cerca) { cerca = d; k = i; } });
  cabeza.classList.toggle('opaca', !(cual && cual.r.top <= 30 && cual.r.bottom > 66));
  atender(k, ahora); if (!cual) return void (sala = null);
  const largo = cual.r.height - alto, suelta = largo > 1 ? limitar(-cual.r.top / largo) : 0;
  let fin = suelta; if (quieto && cual.dichos.length > 1) { const m = cual.dichos.map((d) => (d.de <= 0 ? 0 : d.a > 1 ? 1 : (d.de + d.a) / 2)); fin = m.reduce((x, y) => (Math.abs(y - suelta) < Math.abs(x - suelta) ? y : x)); }
  const nueva = cual !== sala || cual.nace; if (nueva && cual.vista) { sala = cual; cual.nace = false; foto.usar(cual.escena, cual.camara); cual.p = fin; px = py = 0; foto.acabado.fundido.value = 0; despierta = ahora + 1500; }
  cual.p ??= fin; const igual = Math.abs(fin - cual.p) < 1e-5; cual.p = quieto || igual ? fin : mezcla(cual.p, fin, 1 - Math.exp(-dt * 7)); if (!igual || cual.r.top !== cual.ry) despierta = ahora + 900; cual.ry = cual.r.top;
  dichos(cual, cual.p); if (!cual.vista) return;
  if (cual.vertical !== angosta()) { cerrar(cual); cual.nace = true; return; }
  lienzoDom.classList.add('lista'); if (!cual.vista.viva && ahora > despierta) return; // nada se mueve: no se gasta batería
  encuadrar(cual, dt); cual.vista.actualizar({ p: cual.p, t: ahora / 1000, dt, puntero }); foto.disparar(ahora / 1000);
  // Baja la resolución si el equipo no alcanza, y la recupera si le sobra.
  if (ocupada) return;
  if (dt > 0.024) { rapidas = 0; if (++lentas > 24 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.85); lentas = 0; } } else { lentas = Math.max(0, lentas - 0.5); if (dt < 0.013 && ++rapidas > 500 && dpr < tope) { dpr = Math.min(tope, dpr * 1.1); rapidas = 0; } }
}
const enEscena = (e) => e.target.closest?.('.escena') && !e.target.closest('a, button, input, label'), apuntar = (e) => { puntero.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2); puntero.dentro = true; despierta = performance.now() + 1500; };
addEventListener('pointermove', (e) => { if (e.target.closest?.('.escena')) apuntar(e); else puntero.dentro = false; });
addEventListener('click', (e) => { if (sala && enEscena(e)) { apuntar(e); sala.vista?.clic?.(puntero); if (tactil) puntero.dentro = false; } });
for (const n of ['pointerleave', 'pointercancel', 'pointerup']) document.addEventListener(n, (e) => { if (n === 'pointerleave' || e.pointerType !== 'mouse') puntero.dentro = false; });

/* ---------- Contenido ---------- */
function pintarArquitectura({ modo, malos }) {
  pintarArquitectura.malos = malos;
  const A = T.arquitectura, caja = $('#arq'), nombres = A.piezas[modo].map(t), fichas = $('.fichas', caja);
  $$('[data-modo]', caja).forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === modo));
  $('p', caja).textContent = !malos.length ? t(A.dice[modo]) : modo === 'tienda' ? t(A.falla.tienda).replace('{x}', nombres[malos[0]]) : t(malos.length === 1 ? A.falla.una : A.falla.varias).replace('{x}', nombres[malos[0]]).replace('{n}', malos.length);
  if (fichas.dataset.juego !== modo) { fichas.dataset.juego = modo; fichas.replaceChildren(...nombres.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { const v = deArquitectura(), m = pintarArquitectura.malos; if (v) v.danar(i); else pintarArquitectura({ modo, malos: m.includes(i) ? m.filter((x) => x !== i) : modo === 'tienda' ? [i] : [...m, i] }); despierta = performance.now() + 1500; }; return b; })); }
  [...fichas.children].forEach((b, i) => b.setAttribute('aria-pressed', malos.includes(i)));
}
const deArquitectura = () => salas.find((s) => s.nombre === 'arquitecturas')?.vista;

function armarMensaje() {
  const f = $('#arma'), K = T.contacto, texto = f.elements.mensaje, aviso = $('[role=status]', f), lista = (x) => new Intl.ListFormat(id, { type: 'conjunction' }).format(x); let ultimo = '';
  const enlazar = () => { const m = encodeURIComponent(texto.value); $$('[data-envio]', f).forEach((a) => (a.href = a.dataset.envio === 'whatsapp' ? `https://wa.me/${contacto.whatsapp}?text=${m}` : `mailto:${contacto.correo}?body=${m}`)); };
  const armar = () => {
    const c = f.elements.camino.value; $$('fieldset', f).forEach((x) => (x.hidden = x.disabled = x.dataset.de !== c)); $('[data-quien]', f).textContent = t(K.quien[c]);
    const nuevo = t(K.arma[c])(f.elements.quien.value.trim(), f.elements[`una-${c}`].value, lista($$(`[name=varias-${c}]:checked`, f).map((x, i) => (i ? x.value[0].toLowerCase() + x.value.slice(1) : x.value))));
    if (!ultimo || texto.value.includes(ultimo) || !texto.value.trim()) { texto.value = texto.value.trim() ? texto.value.replace(ultimo, () => nuevo) : nuevo; ultimo = nuevo; aviso.textContent = ''; } else aviso.textContent = t(K.aMano);
    enlazar();
  };
  f.addEventListener('input', (e) => (e.target === texto ? enlazar() : armar())); f.addEventListener('submit', (e) => e.preventDefault()); f.armar = armar; f.propio = () => (texto.value === ultimo ? null : texto.value);
  $('#copiar').onclick = async () => { try { await navigator.clipboard.writeText(texto.value); aviso.textContent = t(K.copiado); } catch { texto.focus(); texto.select(); aviso.textContent = t(K.noCopiado); } };
  texto.value = ''; armar();
}

function reciente() {
  const caja = $('#reciente'), poner = ({ nombre, url, cuando }) => {
    const dias = Math.round((new Date(cuando) - Date.now()) / 864e5), a = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: nombre });
    $('dd', caja).replaceChildren(a, `, ${new Intl.RelativeTimeFormat(id, { numeric: 'auto' }).format(Math.abs(dias) > 45 ? Math.round(dias / 30) : dias, Math.abs(dias) > 45 ? 'month' : 'day')}`); caja.hidden = false;
  };
  let guardado; try { guardado = JSON.parse(sessionStorage.getItem('reciente')); } catch {}
  if (guardado) return poner(guardado);
  fetch('https://api.github.com/users/hurluis/repos?sort=pushed&per_page=5').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((l) => {
    const r = l.find((x) => x.name !== 'hurluis' && !x.fork); if (!r) return; const d = { nombre: r.name, url: r.html_url, cuando: r.pushed_at }; try { sessionStorage.setItem('reciente', JSON.stringify(d)); } catch {} poner(d);
  }).catch(() => {}); // sin GitHub, el dato no aparece
}

const filtrar = (k) => { $$('#filtros button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tipo === k)); $$('.renglones details').forEach((d) => (d.hidden = k !== 'todo' && !d.dataset.tipo.split(' ').includes(k))); };
function mostrarProyecto() { const d = location.hash.startsWith('#p-') && document.getElementById(location.hash.slice(1)); if (d) { if (d.hidden) filtrar('todo'); d.open = true; d.scrollIntoView({ block: 'start' }); } }

// Lo que la persona ya escribió o marcó sobrevive al cambio de idioma y a una versión nueva de la página.
const campos = () => $$('#frase, #arma input'), marca = (e) => /radio|checkbox/.test(e.type);
const borrador = () => ({ campos: campos().map((e) => (marca(e) ? e.checked : e.value)), propio: $('#arma').propio() });
function reponer(b) { if (!b) return; campos().forEach((e, i) => { if (marca(e)) e.checked = b.campos[i]; else e.value = b.campos[i] ?? ''; }); $('#arma').armar(); if (b.propio !== null) $('#arma').elements.mensaje.value = b.propio; }

let ojo;
function conectar() {
  salas = R ? $$('.escena').map((sec) => ({ sec, nombre: sec.dataset.escena, cierre: 'cierre' in sec.dataset, p: null, panel: $('div.siempre', sec), dichos: $$('[data-de]', sec).map((e) => ({ e, de: +e.dataset.de, a: +e.dataset.a, v: -1 })) })) : [];
  salas.forEach((s) => dichos(s, 0)); sala = null;
  pintarArquitectura({ modo: 'tienda', malos: [] }); armarMensaje(); reciente();
  const f = $('#escribir'), escribir = () => salas.forEach((s) => s.vista?.escribir?.(f.elements.frase.value)); // lo escrito arriba vuelve a salir en el cierre
  let demora;
  f.addEventListener('input', () => { clearTimeout(demora); demora = setTimeout(escribir, 450); }); f.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(demora); escribir(); if (tactil) f.elements.frase.blur(); });
  $$('[data-modo]').forEach((b) => (b.onclick = () => { (deArquitectura()?.modo ?? ((modo) => pintarArquitectura({ modo, malos: [] })))(b.dataset.modo); despierta = performance.now() + 3000; }));
  $$('[data-camino]').forEach((a) => a.addEventListener('click', () => { const g = $('#arma'); g.elements.camino.value = a.dataset.camino; g.armar(); }));
  $('#filtros').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) filtrar(b.dataset.tipo); });
  const pestanas = $$('[role=tab]'), abrirPlano = (b) => pestanas.forEach((x) => { const si = x === b; x.setAttribute('aria-selected', si); x.tabIndex = si ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !si; });
  pestanas.forEach((b, i) => { b.onclick = () => abrirPlano(b); b.onkeydown = (e) => { const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: pestanas.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); const d = pestanas.at(n % pestanas.length); abrirPlano(d); d.focus(); }; });
  $('.cine button').onclick = (e) => { const v = $('#cine'); e.currentTarget.hidden = true; v.controls = true; v.focus(); v.play().catch(() => {}); };
  ojo?.disconnect(); ojo = new IntersectionObserver((l) => l.forEach(({ target: v, isIntersecting: si }) => { if (si && !v.dataset.pausa) v.play().catch(() => {}); else v.pause(); }), { threshold: 0.35 });
  $$('.recorrido').forEach((v) => { const b = $('.pausa', v.parentElement), rotular = () => (b.textContent = t(v.paused ? T.seguir : T.pausar)); b.hidden = false; v.onplay = v.onpause = rotular; if (quieto) v.dataset.pausa = 1; b.onclick = () => { if (v.paused) { delete v.dataset.pausa; v.play().catch(() => {}); } else { v.dataset.pausa = 1; v.pause(); } }; rotular(); ojo.observe(v); });
  $('#idioma').onclick = () => cambiarIdioma(id === 'es' ? 'en' : 'es'); $$('#cajon a').forEach((a) => (a.onclick = () => $('#cajon').hidePopover?.()));
}
function cambiarIdioma(nuevo) {
  const y = scrollY, largo = raiz.scrollHeight, b = raiz.lang === nuevo ? null : $('#arma').propio && borrador(); tanda++; salas.forEach(cerrar); id = nuevo; raiz.lang = nuevo; document.title = t(T.titulo); cabeza.innerHTML = cabecera(id); $('main').innerHTML = plantilla(id); conectar(); reponer(b);
  scrollTo({ top: (y / largo) * raiz.scrollHeight, behavior: 'instant' });
  try { const u = new URL(location.href); id === 'es' ? u.searchParams.delete('lang') : u.searchParams.set('lang', id); history.replaceState(null, '', u); } catch {}
}
addEventListener('hashchange', mostrarProyecto);
addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#p-"]'); if (a && a.hash === location.hash) mostrarProyecto(); });
if (new URLSearchParams(location.search).get('lang') === 'en') cambiarIdioma('en'); else conectar();
mostrarProyecto(); requestAnimationFrame(cuadro);
self.claude?.hot?.ready?.((d) => reponer(d?.b)); self.claude?.hot?.snapshot?.(() => ({ b: borrador() }));
