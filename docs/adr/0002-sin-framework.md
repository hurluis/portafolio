# ADR-0002: TypeScript y HTML, sin framework

## Estado

Aceptada

## Fecha

2026-12-24

## Contexto

La página es una sola, con textos fijos en dos idiomas y pocas interacciones. Lo pesado es el 3D. Debe leerse sin JavaScript y abrir rápido en un celular.

## Decisión

- Las secciones son funciones que reciben datos y devuelven HTML con la plantilla `html` de `shared/ui`, que escapa todo lo que recibe.
- Las mismas funciones corren al construir la página y en el navegador al cambiar de idioma.
- El comportamiento se conecta después con funciones `mountX`, que se desconectan con un `AbortSignal`.

## Alternativas consideradas

- **React con Next.js**, como en la tienda: allí hay catálogo, sesión y panel. Aquí sumaría peso y piezas sin resolver un problema que exista. Rechazada.
- **Astro**: buena opción para contenido, pero la mayor parte de este código es 3D y seguiría siendo TypeScript suelto. Rechazada.

## Consecuencias

- El JavaScript de la página, sin el 3D, pesa unos 30 kB comprimido.
- No hay estado reactivo. Si una sección lo llegara a necesitar, se revisa esta decisión.
