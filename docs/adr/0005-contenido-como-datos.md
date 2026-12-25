# ADR-0005: El contenido son datos

## Estado

Aceptada

## Fecha

2026-12-24

## Contexto

Un portafolio se desactualiza cuando cambiarlo cuesta. Lo que cambia más seguido son los proyectos, las tecnologías y los textos.

## Decisión

- Todo el contenido vive en `src/content`, en objetos con tipo y en los dos idiomas.
- Un proyecto se escribe una vez. La lista, las tecnologías, las materias y los filtros salen de ahí.
- Una prueba busca ids repetidos, referencias rotas, iconos que faltan y proyectos en línea sin enlace.
- El último cambio en GitHub se pide a su API pública. Si no responde, ese renglón no aparece.

## Alternativas consideradas

- **Un gestor de contenido**: otra cuenta, otro servicio y otra contraseña para un solo autor. Rechazada.
- **Archivos Markdown**: no protegen las relaciones entre proyectos, tecnologías y materias. Rechazada.

## Consecuencias

- Agregar un proyecto es agregar un objeto.
- Publicar un texto nuevo requiere un commit.
