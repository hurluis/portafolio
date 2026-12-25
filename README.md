# Portafolio

[![El muro de discos de la portada escribe «Soy Luis»](public/images/scene-wall-es.jpg)](https://luismiguelgiraldo.vercel.app)

**[luismiguelgiraldo.vercel.app](https://luismiguelgiraldo.vercel.app)**

[![CI](https://github.com/hurluis/portafolio/actions/workflows/ci.yml/badge.svg)](https://github.com/hurluis/portafolio/actions/workflows/ci.yml)

Mi página personal: qué hago, los proyectos que tengo en línea, cómo están construidos y cómo escribirme. Abre en inglés y se lee también en español.

## Qué tiene

- **Un muro de 1.400 discos** que contesta lo que señalas en la portada.
- **Mi retrato** armado con los mismos discos, que se junta mientras bajas.
- **Dos proyectos en línea por dentro**: la tienda se desarma por capas y el sitio ambiental se recorre entero.
- **Un dominó de 561 fichas**, una por cada prueba que escribí en un proyecto: una falla lo detiene y, al corregirla, dibuja un visto bueno.
- **De qué son esas 561 pruebas**: nueve tipos, cada uno con sus fichas, casos reales y el archivo donde están.
- **Once tipos de prueba** sobre la misma página, con casos reales y el proyecto donde hice cada una.
- **Del anuncio al pedido**: 171 pedidos de un día en mi tienda de Shopify, uno por caja.
- **El viaje de un pedido**: cómo pasa por la tienda, qué ocurre si una parte falla y por qué un sistema grande se separa.
- **La plataforma de un centro médico en cuatro planos**: quién la usa, qué tiene por dentro, cómo se pide una cita y dónde corre. Diseño académico, hecho en pareja.
- **Todo con lo que trabajo**, área por área: cada tecnología dice en qué proyecto la usé.
- **Mis proyectos**, con mi parte, el equipo y su plano si lo tienen.
- **Tres certificados de ciberseguridad** de Fortinet, cada uno con su PDF.
- **Mi hoja de vida en PDF**, en dos idiomas, hecha con el mismo contenido de la página.
- **Un correo que se escribe solo** según lo que marques.

Todo el 3D es código: no hay modelos ni animaciones descargadas. Sin 3D, sin JavaScript o con menos movimiento, la página se lee completa.

## Cómo está hecho

TypeScript estricto, Three.js, CSS y Vite. Sin framework: la página se escribe en HTML al construirla. Las razones están en [docs/adr](docs/adr).

El código sigue Clean Architecture por módulos, y las reglas de dependencia se revisan solas en cada cambio. La guía está en [docs/arquitectura.md](docs/arquitectura.md).

```
src/
  content/    textos, proyectos y tecnologías: solo datos
  modules/    portfolio, quality, contact, systems, showcase y stage (el 3D)
  shared/     kernel (funciones puras) y ui (HTML y comportamiento comunes)
  app/        une los módulos en la página
build/        escribe el HTML, arma los iconos e imprime la hoja de vida
e2e/          pruebas en navegador
```

## Usarlo

Necesitas Node 24.

```bash
npm install
npm run dev        # http://localhost:4620
npm run verify     # tipos, lint, arquitectura, formato y pruebas
npm run test:e2e   # Playwright, en celular y escritorio
npm run build
npm run cv         # vuelve a imprimir la hoja de vida en PDF
```

Para agregar un proyecto, edita [src/content/projects.ts](src/content/projects.ts). Si falta un dato o una referencia no existe, una prueba avisa. Otra avisa si la hoja de vida quedó desactualizada.

## Créditos

- El código se escribió con ayuda de Claude, de Anthropic.
- Video de LandingForge: música «Lifelike» de Alexi Action (CC BY 3.0), efecto «Deal» de egomassive (CC BY 3.0) y voz de Gemini TTS.
- Letras: Archivo, Geist y Geist Mono, con licencia [SIL OFL 1.1](public/fonts/OFL.txt).
- Iconos: Simple Icons (CC0), Devicon (MIT) y Phosphor (MIT). Los logos son de sus dueños.

El código se puede leer, pero no copiar: ver [LICENSE](LICENSE).
