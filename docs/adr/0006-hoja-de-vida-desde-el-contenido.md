# ADR-0006: La hoja de vida sale del contenido de la página

## Estado

Aceptada

## Fecha

2026-12-25

## Contexto

La hoja de vida cuenta los mismos proyectos, tecnologías y estudios que la página, en dos idiomas. Hecha aparte en un editor, se desactualiza apenas cambia un proyecto.

## Decisión

- `npm run cv` imprime el PDF a partir de `src/content` y lo guarda en `public/cv`.
- Una prueba compara la huella de lo impreso con el contenido actual y falla si son distintos.

## Alternativas consideradas

- **Generarla en cada compilación**: siempre al día, pero la compilación necesitaría un navegador. Rechazada.
- **Dibujar el PDF con una librería**: otra dependencia y otra forma de diseñar para una sola hoja. Rechazada.

## Consecuencias

- Las tecnologías, los estudios y los enlaces salen de los mismos datos que la página.
- El texto del PDF se puede seleccionar y lo puede leer un programa.
- Quien cambie el contenido debe correr `npm run cv` antes de subirlo.
