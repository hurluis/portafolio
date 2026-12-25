// node src/contenido.prueba.js  Revisa que nada del contenido quede suelto: enlaces internos, habilidades, idiomas.
import assert from 'node:assert';
import { textos as T, proyectos } from './contenido.js';
import { plantilla, cabecera } from './plantilla.js';
const ids = proyectos.map((p) => p.id), habilidades = T.habilidades.grupos.flatMap(([, h]) => h), usadas = new Set(proyectos.flatMap((p) => p.usa));
assert.equal(new Set(ids).size, ids.length, 'hay dos proyectos con el mismo id');
for (const p of proyectos) { assert(p.oculto || T.proyectos.estados[p.estado], `${p.id}: estado desconocido`); for (const u of p.usa) assert(habilidades.includes(u), `${p.id} usa «${u}», que no está en habilidades`); for (const k of p.tipo) assert(T.proyectos.filtros.some(([f]) => f === k), `${p.id}: tipo ${k} sin filtro`); }
for (const [, ps] of T.formacion.materias) for (const k of ps) assert(ids.includes(k), `materia con proyecto desconocido: ${k}`);
(function idiomas(x, ruta) { if (!x || typeof x !== 'object') return; if ('es' in x || 'en' in x) assert(x.es !== undefined && x.en !== undefined && !(x.es && !x.en), `falta un idioma en ${ruta}`); else for (const [k, v] of Object.entries(x)) idiomas(v, `${ruta}.${k}`); })({ T: { ...T, habilidades: { grupos: T.habilidades.grupos } }, proyectos }, '');
for (const id of ['es', 'en']) { const h = cabecera(id) + plantilla(id), anclas = [...h.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]); for (const a of anclas) assert(h.includes(`id="${a}"`), `enlace interno roto: #${a}`); assert(!/undefined|\[object|—/.test(h), `texto roto en ${id}: ${h.match(/.{40}(undefined|\[object|—).{40}/)?.[0]}`); }
console.log('Contenido bien:', proyectos.filter((p) => !p.oculto).length, 'proyectos,', habilidades.length, 'habilidades. Sin proyecto que la muestre:', habilidades.filter((h) => !usadas.has(h)).join(', ') || 'ninguna');
