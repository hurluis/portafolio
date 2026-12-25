# Cómo contribuir

## Flujo

1. Escribe primero la prueba de la regla (dominio o caso de uso), luego el código.
2. Corre `npm run verify`, y `npm run test:e2e` si tocaste algo que se ve o se toca.
3. Si cambiaste una decisión de arquitectura, incluye su ADR.

Antes de cada commit se corrigen lint y formato. Antes de cada push corren tipos, arquitectura y pruebas.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/es/) en español:

```
feat(contact): armar el correo con las opciones marcadas
fix(stage): dejar libre la cara en pantallas verticales
docs(adr): registrar por qué no hay framework
```

Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `ci`. El alcance es el módulo o la capa.

## Definición de terminado

- [ ] Las reglas nuevas tienen prueba.
- [ ] `npm run verify` pasa sin advertencias.
- [ ] Se ve bien en celular (390 px) y en computador (1440 px).
- [ ] Funciona con teclado, con menos movimiento y sin 3D.
- [ ] Los textos están en español e inglés, claros y ciertos.
- [ ] La documentación sigue siendo cierta.

## Reglas que no se negocian

- Las dependencias apuntan hacia adentro. Si `npm run arch` falla, se corrige el diseño, no la regla.
- Solo se cuenta lo que existe: un proyecto dice si está en línea, si es código público o si es un diseño, y quién más lo hizo.
- Nada de datos privados de clientes en textos, imágenes o escenas.
- Ningún secreto en el repositorio. La página no necesita ninguno.
