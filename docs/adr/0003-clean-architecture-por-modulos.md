# ADR-0003: Clean Architecture por módulos, con reglas automáticas

## Estado

Aceptada

## Fecha

2026-12-24

## Contexto

La primera versión tenía datos, HTML, eventos y 3D en pocos archivos grandes. Cambiar un texto obligaba a leer código de escenas, y no había dónde probar las reglas.

## Decisión

- Cinco módulos independientes (`portfolio`, `contact`, `systems`, `showcase`, `stage`) con capas `domain`, `application`, `infrastructure` y `presentation`.
- `src/app` es el único lugar que los une.
- dependency-cruiser revisa las dependencias en cada push y en la integración continua.

## Alternativas consideradas

- **Carpetas por tipo de archivo** (componentes, utilidades, estilos): mezcla temas que cambian por razones distintas. Rechazada.
- **Confiar en la revisión humana**: las reglas se rompen sin que nadie lo note. Rechazada.

## Consecuencias

- Las reglas se prueban en milisegundos, sin navegador.
- Hay más archivos, cada uno corto y con un solo tema.
