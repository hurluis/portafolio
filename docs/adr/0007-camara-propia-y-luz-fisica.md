# ADR-0007: Cámara propia y luz física

## Estado

Aceptada

## Fecha

2026-12-29

## Contexto

Las escenas tenían buenos modelos, pero se notaba el computador: objetos que parecían flotar, pisos lisos como espejo y un cielo pintado con dos colores. Cada efecto de cine cuesta, y la página tiene que correr en un celular.

## Decisión

- Una sola cámara (`optical-camera.ts`) hace todas las pasadas: sombra de rincones, enfoque, barrido, halo, revelado y copia final, que alisa los bordes y pone el grano. Cada escena solo dice cuánto quiere de cada una.
- Lo que cambia poco se calcula en mapas chicos: el cielo solo cuando cambia la hora, las nubes por franjas, y el piso una vez.
- Un solo estudio (`studio.ts`) da piso, aire y polvo a las escenas de fondo negro. Ventas tiene su propio cuarto (`packing-room.ts`). El piso y la mesa comparten el reflejo (`soft-mirror.ts`).
- Lo que se mira de cerca se calcula en cada píxel: las piedras del suelo salen de la misma fórmula en el relieve y en el dibujo, y por eso tienen borde limpio.
- En celular hay menos muestras, mapas más chicos y menos partículas. La nitidez se ajusta sola si el equipo no alcanza.
- Con «menos movimiento» no hay barrido.

## Alternativas consideradas

- **`EffectComposer` con las pasadas de Three.js**: cada una dibuja la pantalla completa y ninguna comparte la profundidad. Rechazada.
- **Fotos del cielo y texturas descargadas**: se ven bien, pero pesan varios megas y el amanecer no se movería con el recorrido. Rechazada.

## Consecuencias

- La página no descarga ninguna textura nueva.
- `soft-shadows.ts` y `soft-mirror.ts` cambian por dentro los sombreadores de Three.js: hay que mirarlos al subir de versión.
