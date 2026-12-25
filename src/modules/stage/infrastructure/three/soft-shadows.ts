import { ShaderChunk } from "three";

const original = ShaderChunk.shadowmap_pars_fragment;

// Three trae 5 muestras por sombra; con 16 la penumbra se ve de estudio y no de videojuego.
const softened = original.replace(
  /shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/,
  `shadow = 0.0;
  for ( int i = 0; i < 16; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );
  shadow /= 16.0;`,
);

/** Cambia el sombreador de Three. Si una versión nueva lo reescribe, avisa y deja las sombras normales. */
export function installSoftShadows(): void {
  if (softened === original) console.warn("Three.js cambió sus sombras: se usan las de fábrica.");
  ShaderChunk.shadowmap_pars_fragment = softened;
}
