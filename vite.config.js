import { plantilla, cabecera } from './src/plantilla.js';
import { contacto, textos as T } from './src/contenido.js';
const persona = { '@context': 'https://schema.org', '@type': 'Person', name: T.portada.nombre, description: T.portada.frase.es, sameAs: [contacto.linkedin, contacto.github], affiliation: { '@type': 'CollegeOrUniversity', name: 'Universidad de Medellín' }, address: { '@type': 'PostalAddress', addressLocality: 'Medellín', addressCountry: 'CO' } };
// La página sale escrita desde aquí: se lee aunque no cargue el JavaScript, y los buscadores la entienden.
const escrita = { name: 'escrita', transformIndexHtml: (h) => h.replace('<!--cabecera-->', () => cabecera()).replace('<!--contenido-->', () => plantilla())
  .replace('<!--datos-->', () => `<script type="application/ld+json">${JSON.stringify(contacto.sitio ? { ...persona, url: contacto.sitio } : persona)}</script>` + (contacto.sitio ? `<link rel="canonical" href="${contacto.sitio}/"><meta property="og:url" content="${contacto.sitio}/"><meta property="og:image" content="${contacto.sitio}/img/escena-muro.jpg"><meta name="twitter:card" content="summary_large_image">` : '')) };
export default { base: './', publicDir: 'publico', plugins: [escrita], build: { outDir: 'salida', target: 'es2022', chunkSizeWarningLimit: 2000 } };
