// De los datos al HTML. Corre al construir (para que la página llegue escrita) y en el navegador al cambiar de idioma.
import { textos as T, proyectos, contacto } from './contenido.js';

export function plantilla(id = 'es') {
  const t = (x) => (x && typeof x === 'object' && 'es' in x ? x[id] : x) ?? '', e = (x) => String(t(x)).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fuera = (txt, url, clase = 'boton') => `<a class="${clase}" href="${e(url)}" target="_blank" rel="noopener">${e(txt)}</a>`, disco = (estado) => `<i class="disco ${estado}" aria-hidden="true"></i>`;
  const visibles = proyectos.filter((p) => !p.oculto), por = (k) => proyectos.find((p) => p.id === k), ir = (k) => (por(k).oculto ? '#comercio' : `#p-${k}`);
  const hab = (h) => (id === 'en' && T.habilidades.en[h]) || h;
  const subtitulos = (lista, nivel = 'h2') => lista.map(([de, a, h, p, enlace], i) => `<div class="dicho" data-de="${de}" data-a="${a}"><${i ? 'h3' : nivel}>${e(h)}</${i ? 'h3' : nivel}><p>${e(p)}</p>${enlace ? fuera(enlace[0], enlace[1]) : ''}</div>`).join('');
  const video = (n, w, h, dice) => `<video class="recorrido" src="video/${n}.mp4" poster="img/${n}-poster.jpg" width="${w}" height="${h}" muted loop playsinline preload="none" aria-label="${e(dice)}"></video><figcaption>${e(dice)}<button type="button" class="pausa" hidden>${e(T.pausar)}</button></figcaption>`;

  const portada = `<section class="escena" id="inicio" data-escena="muro" style="--alto:230">
    <div class="fija"><div class="dicho hero" data-de="0" data-a=".3"><div><h1>${e(T.portada.nombre)}</h1><p>${e(T.portada.frase)}</p>
      <div class="fila"><a class="boton lleno" href="#contacto" data-camino="negocio">${e(T.portada.negocio)}</a><a class="boton" href="#perfil" data-camino="equipo">${e(T.portada.equipo)}</a></div></div>
      <form id="escribir"><label for="frase">${e(T.portada.muro)}</label><div><input id="frase" maxlength="24" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="${e(T.portada.ejemplo)}"><button class="boton">${e(T.portada.escribir)}</button></div></form></div>
      <div class="dicho" data-de=".62" data-a="2"><h2>${e(T.portada.discos[0])}</h2><p>${e(T.portada.discos[1])}</p></div></div></section>`;

  const perfil = `<section class="solida" id="perfil"><div class="ancho perfil"><p class="frase">${e(T.perfil.frase)}</p>
    <dl>${T.perfil.datos.map(([a, b]) => `<div><dt>${e(a)}</dt><dd>${e(b)}</dd></div>`).join('')}<div id="reciente" hidden><dt>${e(T.perfil.reciente)}</dt><dd></dd></div></dl>
    <div class="fila">${contacto.hojaDeVida ? `<a class="boton lleno" href="${e(contacto.hojaDeVida)}" download>${e(T.perfil.hojaDeVida)}</a>` : ''}${fuera('LinkedIn', contacto.linkedin)}${fuera('GitHub', contacto.github)}</div></div></section>`;

  const tienda = `<section class="escena" id="trabajo" data-escena="tienda" style="--alto:600"><div class="fija centro">${subtitulos(T.tienda.escena)}</div></section>
    <section class="solida"><div class="ancho caso"><figure>${video('tienda', 1120, 700, T.tienda.recorrido)}</figure>
      <div class="puntos">${T.tienda.detalle.map(([h, p]) => `<div><h3>${e(h)}</h3><p>${e(p)}</p></div>`).join('')}<div class="fila">${fuera(T.ampliar, 'https://jorgehrestrepo.com', 'boton lleno')}${fuera(T.codigo, por('tienda').enlaces[1][1])}</div></div></div>
      <div class="ancho"><h3 class="mediano">${e(T.tienda.decisionesTitulo)}</h3><ul class="decisiones">${T.tienda.decisiones.map(([h, p, a]) => `<li><a href="${T.tienda.adr}${a}.md" target="_blank" rel="noopener"><h4>${e(h)}</h4><p>${e(p)}</p></a></li>`).join('')}</ul></div></section>`;

  const huella = `<section class="escena" id="huella" data-escena="huella" style="--alto:460"><div class="fija">${subtitulos(T.huella.escena)}</div></section>
    <section class="solida"><div class="ancho huella"><div class="cuatro">${T.huella.detalle.map(([h, p]) => `<div><h3>${e(h)}</h3><p>${e(p)}</p></div>`).join('')}</div><figure>${video('huella', 1120, 700, T.huella.recorrido)}</figure><div class="fila">${fuera(T.ampliar, 'https://huellaverde.co', 'boton lleno')}${fuera(T.codigo, por('huella').enlaces[1][1])}</div></div></section>`;

  const A = T.arquitectura, arquitectura = `<section class="escena" id="arquitectura" data-escena="arquitecturas" style="--alto:100"><div class="fija centro"><div class="dicho siempre" id="arq"><h2>${e(A.titulo)}</h2>
      <div class="cambio" role="group" aria-label="${e(A.titulo)}">${['tienda', 'aseguradora'].map((m, i) => `<button type="button" data-modo="${m}" aria-pressed="${!i}">${e(A.boton[m])}</button>`).join('')}</div>
      <p aria-live="polite">${e(A.dice.tienda)}</p><p class="chico" id="toca">${e(A.toca)}</p><div class="fichas" role="group" aria-labelledby="toca"></div></div></div></section>
    <section class="solida"><div class="ancho"><h3 class="mediano" id="planos">${e(A.planosTitulo)}</h3><div class="cambio pestanas" role="tablist" aria-labelledby="planos">${A.planos.map(([n], i) => `<button type="button" role="tab" id="t-${i}" aria-controls="plano-${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${e(n)}</button>`).join('')}</div>
      ${A.planos.map(([, que, niveles], i) => `<div class="plano" role="tabpanel" id="plano-${i}" aria-labelledby="t-${i}" ${i ? 'hidden' : ''}><p>${e(que)}</p>${niveles.map(([n, piezas]) => `<div class="nivel"><h4>${e(n)}</h4><ul>${piezas.map((x) => `<li>${e(x)}</li>`).join('')}</ul></div>`).join('')}</div>`).join('')}</div></section>`;

  const P = T.proyectos, lista = `<section class="solida" id="proyectos"><div class="ancho"><h2>${e(P.titulo)}</h2>
    <figure class="cine"><video id="cine" src="video/landingforge.mp4" poster="img/landingforge-poster.jpg" width="1280" height="720" preload="none" playsinline aria-label="${e(P.video)}"></video><button type="button" class="boton lleno">${e(P.reproducir)}</button><figcaption>${e(P.video)}. ${e(P.creditos)}</figcaption></figure>
    <div class="cambio" id="filtros" role="group" aria-label="${e(P.titulo)}">${P.filtros.map(([k, n], i) => `<button type="button" data-tipo="${k}" aria-pressed="${!i}">${e(n)}</button>`).join('')}</div>
    <ul class="leyenda">${Object.entries(P.estados).map(([k, n]) => `<li>${disco(k)}${e(n)}</li>`).join('')}</ul>
    <div class="renglones">${visibles.map((p) => `<details id="p-${p.id}" data-tipo="${p.tipo.join(' ')}"><summary>${disco(p.estado)}<span class="nombre"><b>${e(p.nombre)}</b><span class="oculto">, ${e(P.estados[p.estado])}. </span><span>${e(p.que)}</span></span><span class="fecha">${e(p.fecha)}</span><span class="mas" aria-hidden="true"></span></summary>
      <div class="dentro"><dl><div><dt>${e(P.parte)}</dt><dd>${e(p.parte)}</dd></div>${p.equipo ? (p.equipo.length ? `<div><dt>${e(P.equipo)}</dt><dd>${e(p.equipo.map(t).join(', '))}</dd></div>` : '') : p.estado === 'papel' ? '' : `<div><dt>${e(P.equipo)}</dt><dd>${e(P.individual)}</dd></div>`}</dl>
      ${p.usa.length ? `<ul class="fichas">${p.usa.map((u) => `<li>${e(hab(u))}</li>`).join('')}</ul>` : ''}${p.enlaces.length ? `<div class="fila">${p.enlaces.map(([k, u]) => fuera(k === 'sitio' ? T.ampliar : T.codigo, u)).join('')}</div>` : ''}</div></details>`).join('')}</div></div></section>`;

  const proceso = `<section class="solida"><div class="ancho"><h2>${e(T.proceso.titulo)}</h2><ol class="pasos">${T.proceso.pasos.map(([h, p]) => `<li><h3>${e(h)}</h3><p>${e(p)}</p></li>`).join('')}</ol></div></section>`;

  const habilidades = `<section class="solida" id="habilidades"><div class="ancho"><h2>${e(T.habilidades.titulo)}</h2><div class="grupos">${T.habilidades.grupos.map(([g, hs]) => `<div><h3>${e(g)}</h3><ul>${hs.map((h) => { const d = proyectos.filter((p) => p.usa.includes(h)); return `<li><b>${e(hab(h))}</b>${d.length ? `<span>${d.map((p) => `<a href="${ir(p.id)}">${e(p.nombre)}</a>`).join(', ')}</span>` : ''}</li>`; }).join('')}</ul></div>`).join('')}</div></div></section>`;

  const C = T.comercio, comercio = `<section class="solida" id="comercio"><div class="ancho comercio"><div><h2>${e(C.titulo)}</h2><p class="grande">${e(C.texto)}</p><dl>${C.hago.map(([a, b]) => `<div><dt>${e(a)}</dt><dd>${e(b)}</dd></div>`).join('')}</dl></div>
    <figure><p class="cifra">${e(C.cifra)}</p><img src="img/shopify-curva.jpg" width="739" height="330" loading="lazy" alt="${e(C.pie)}"><figcaption>${e(C.pie)}</figcaption></figure></div></section>`;

  const F = T.formacion, formacion = `<section class="solida" id="formacion"><div class="ancho"><h2>${e(F.titulo)}</h2><p class="grande">${e(F.texto)}</p>
    <ul class="materias">${F.materias.map(([m, ps]) => `<li><h3>${e(m)}</h3><p>${ps.map((k) => `<a href="${ir(k)}">${e(por(k).nombre)}</a>`).join(', ')}</p></li>`).join('')}</ul>
    <dl class="tres-datos">${F.ademas.map(([a, b]) => `<div><dt>${e(a)}</dt><dd>${e(b)}</dd></div>`).join('')}</dl></div></section>`;

  const K = T.contacto, bloque = (c) => `<fieldset data-de="${c}" ${c === 'negocio' ? '' : 'hidden disabled'}><legend>${e(K[c].una)}</legend><div class="fichas">${K[c].unas.map((o) => `<label><input type="radio" name="una-${c}" value="${e(o)}"><span>${e(o)}</span></label>`).join('')}</div></fieldset>
    <fieldset data-de="${c}" ${c === 'negocio' ? '' : 'hidden disabled'}><legend>${e(K[c].varias)}</legend><div class="fichas">${K[c].opciones.map((o) => `<label><input type="checkbox" name="varias-${c}" value="${e(o)}"><span>${e(o)}</span></label>`).join('')}</div></fieldset>`;
  const contactoH = `<section class="solida" id="contacto"><div class="ancho"><h2>${e(K.titulo)}</h2><p class="grande">${e(K.texto)}</p><form id="arma"><div>
      <div class="cambio" role="radiogroup" aria-label="${e(K.titulo)}">${Object.entries(K.caminos).map(([k, n], i) => `<label><input type="radio" name="camino" value="${k}" ${i ? '' : 'checked'}><span>${e(n)}</span></label>`).join('')}</div>
      ${bloque('negocio')}${bloque('equipo')}<label class="campo"><span><span data-quien>${e(K.quien.negocio)}</span> (${e(K.opcional)})</span><input name="quien" maxlength="60" autocomplete="organization"></label></div>
      <div class="carta"><label class="campo"><span>${e(K.mensaje)}</span><textarea name="mensaje" rows="8"></textarea></label><div class="fila">${contacto.whatsapp ? `<a class="boton lleno" data-envio="whatsapp" target="_blank" rel="noopener" href="#">${e(K.whatsapp)}</a>` : ''}${contacto.correo ? `<a class="boton" data-envio="correo" href="#">${e(K.correo)}</a>` : ''}<button type="button" class="boton ${contacto.whatsapp ? '' : 'lleno'}" id="copiar">${e(K.copiar)}</button>${fuera(K.linkedin, contacto.linkedin)}</div><p role="status" class="chico"></p></div></form></div></section>`;

  const cierre = `<section class="escena" data-escena="muro" data-cierre style="--alto:100"><div class="fija"><footer class="dicho siempre"><p>${e(T.portada.nombre)}</p><nav aria-label="${e(K.titulo)}">${fuera('LinkedIn', contacto.linkedin, '')}${fuera('GitHub', contacto.github, '')}<a href="#inicio">${e(T.cierre.arriba)}</a></nav></footer></div></section>`;
  return portada + perfil + tienda + huella + arquitectura + lista + proceso + habilidades + comercio + formacion + contactoH + cierre;
}
export const cabecera = (id = 'es') => { const o = id === 'es' ? 'en' : 'es', t = (x) => x[id], enlaces = T.menu.map(([k, n]) => `<a href="#${k}">${t(n)}</a>`).join('');
  return `<a class="saltar" href="#perfil">${t(T.saltar)}</a><a class="marca" href="#inicio">Luis Miguel Giraldo</a><nav>${enlaces}</nav><button type="button" id="idioma" lang="${o}" aria-label="${o === 'en' ? 'Read this page in English' : 'Leer esta página en español'}">${o === 'en' ? 'English' : 'Español'}</button><button type="button" id="abre" popovertarget="cajon">${t(T.abrirMenu)}</button><div id="cajon" popover><nav>${enlaces}</nav></div>`; };
