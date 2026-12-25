# ADR-0004: Three.js es un adaptador

## Estado

Aceptada

## Fecha

2026-12-24

## Contexto

El 3D es lo más vistoso de la página y también lo que más puede fallar: equipos sin WebGL, tarjetas lentas, contexto perdido.

## Decisión

- `application/stage-director.ts` decide qué escena se ve, cuándo se carga, cuándo se suelta y con cuánta calidad. Solo conoce el puerto `StageEngine`.
- Three.js implementa ese puerto y no sale de `infrastructure/three`.
- El motor se descarga aparte, y cada escena también.
- La página está completa sin escenas. El 3D se suma encima.

## Alternativas consideradas

- **Video grabado de cada escena**: pesa más, no responde al toque y se ve borroso en pantallas grandes. Rechazada.
- **React Three Fiber**: pide React (ver ADR-0002). Rechazada.

## Consecuencias

- El director se prueba con un motor de mentira, sin tarjeta gráfica.
- La integración continua, que no tiene tarjeta gráfica, prueba la página sin escenas. Con escenas se prueba en local.
