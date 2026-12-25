# Arquitectura

Clean Architecture por módulos. Cada módulo guarda una parte del negocio de la página, y por dentro tiene hasta cuatro capas. Las dependencias solo apuntan hacia adentro.

```mermaid
flowchart TD
  app["app<br/>une todo en la página"] --> content["content<br/>datos"]
  app --> modules
  content -. solo tipos .-> modules
  subgraph modules["modules"]
    portfolio["portfolio<br/>proyectos y tecnologías"]
    contact["contact<br/>cómo escribirme"]
    quality["quality<br/>tipos de prueba"]
    systems["systems<br/>planos de los proyectos"]
    showcase["showcase<br/>video por partes"]
    stage["stage<br/>escenas 3D"]
  end
  modules --> ui["shared/ui<br/>HTML seguro y comportamientos"]
  modules --> kernel["shared/kernel<br/>funciones puras"]
  ui --> kernel
```

## Capas de un módulo

| Capa             | Qué tiene                                           | Qué puede usar                       |
| ---------------- | --------------------------------------------------- | ------------------------------------ |
| `domain`         | Reglas y tipos. Funciones puras, datos inmutables   | `shared/kernel`                      |
| `application`    | Casos de uso y puertos (interfaces)                 | `domain`, `shared/kernel`            |
| `infrastructure` | Adaptadores: API de GitHub, almacenamiento, WebGL   | `application`, `domain`              |
| `presentation`   | Funciones que devuelven HTML y conectan los eventos | `domain`, `application`, `shared/ui` |

Un módulo solo tiene las capas que necesita, no conoce a los demás y se usa por su `index.ts`.

## Dónde va cada cosa

- **Un texto, un proyecto o un enlace**: `src/content`. Son datos. `src/content/content.test.ts` revisa que nada apunte a algo que no existe.
- **Una regla** (qué correo se arma, qué escena se ve): `domain` del módulo, con su prueba.
- **Algo de afuera** (red, almacenamiento, tarjeta gráfica): un puerto en `application` y su adaptador en `infrastructure`.
- **Una escena 3D**: `src/modules/stage/infrastructure/three/scenes`. Three.js no sale de esa carpeta.
- **El orden de la página**: `src/app/page`. Ahí también se cruzan los módulos: el plano de un proyecto lo dibuja `systems` y lo recibe `portfolio` ya hecho.
- **La hoja de vida**: su texto en `src/content/resume.ts` y su diseño en `src/app/resume`.

## Cómo llega la página

1. Al construir, `build/static-page.ts` ejecuta `renderPage()` y deja el HTML escrito en inglés, el idioma con el que abre. El español entra con el botón de la barra o con `?lang=es`.
2. En el navegador, `src/app/main.ts` conecta los comportamientos. Al cambiar de idioma se usa el mismo `renderPage`.
3. Si hay WebGL, el motor 3D se descarga aparte y cada escena llega poco antes de verse.

## Cómo se hace la hoja de vida

`npm run cv` abre `resume.html`, que solo existe en desarrollo, la imprime en PDF en los dos idiomas y guarda una huella de lo que imprimió en `build/resume.version`. Si después cambia un proyecto o el diseño, la prueba `build/resume.test.ts` falla hasta volver a imprimirla. La razón está en el [ADR 0006](adr/0006-hoja-de-vida-desde-el-contenido.md).

## Cómo se protege

`npm run arch` falla si una capa mira hacia afuera, si un módulo importa a otro o si alguien usa Three.js fuera de su adaptador. Las reglas están en [.dependency-cruiser.cjs](../.dependency-cruiser.cjs), cada una con su razón.

`npm run arch:graph` dibuja las dependencias reales.
