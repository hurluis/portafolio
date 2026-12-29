import * as THREE from "three";

import { softMirror, TILED_NOISE_GLSL } from "./soft-mirror";

/** Metros que cubre la textura antes de repetirse. */
const TILE = 7;

// Hormigón pulido: normal en rojo y verde, aspereza en azul y tono en el último canal.
const SURFACE = /* glsl */ `
  varying vec2 vUv;
  ${TILED_NOISE_GLSL}
  float layers(vec2 uv, float scale) {
    float sum = 0., amplitude = .5;
    for (int i = 0; i < 5; i++) {
      sum += amplitude * tiled(uv * scale + float(i) * 17., vec2(scale));
      scale *= 2.;
      amplitude *= .5;
    }
    return sum;
  }
  // Marcas de la pulidora: rayas largas y finas en dos sentidos.
  float strokes(vec2 uv) {
    float a = tiled(uv * vec2(9., 420.), vec2(9., 420.)), b = tiled(uv.yx * vec2(7., 360.) + 5., vec2(7., 360.));
    return smoothstep(.80, .98, a) + smoothstep(.84, .99, b);
  }
  float pits(vec2 uv) {
    float near = tiled(uv * 210., vec2(210.));
    return smoothstep(.86, .97, near) * smoothstep(.45, .7, layers(uv, 5.));
  }
  float height(vec2 uv) {
    return layers(uv, 5.) * .9 + layers(uv + .37, 44.) * .16 - pits(uv) * .05 - strokes(uv) * .004;
  }
  void main() {
    float e = 1. / RESOLUTION;
    vec2 slope = vec2(
      height(vUv - vec2(e, 0.)) - height(vUv + vec2(e, 0.)),
      height(vUv - vec2(0., e)) - height(vUv + vec2(0., e))
    ) * RESOLUTION * .0011;
    float cloud = layers(vUv + .13, 4.), fine = layers(vUv + .71, 60.);
    float rough = .20 + .55 * smoothstep(.32, .72, cloud) + .12 * (fine - .5) + .06 * strokes(vUv);
    float tone = .30 + .55 * cloud + .22 * (fine - .5) - .25 * pits(vUv);
    gl_FragColor = clamp(vec4(slope * .5 + .5, rough, tone), 0., 1.);
  }`;

export interface FloorOptions {
  readonly width: number;
  readonly depth: number;
  readonly color: string;
  /** Dónde cae la luz y hasta dónde llega. */
  readonly pool: { readonly at: readonly [x: number, z: number]; readonly reach: number };
  /** Fuerza del reflejo. */
  readonly strength: number;
  /** Tamaño de la textura: 1 para objetos de escritorio, más para una sala. */
  readonly scale?: number;
  readonly y?: number;
}

/**
 * Piso de hormigón pulido. Refleja la escena, recibe las sombras y se pierde en el aire del fondo.
 * `air` es el código de `airColor(dir)`, y `airUniforms`, sus valores.
 */
export function polishedFloor(
  renderer: THREE.WebGLRenderer,
  compact: boolean,
  options: FloorOptions,
  { air, airUniforms }: { air: string; airUniforms: Record<string, THREE.IUniform> },
): THREE.Mesh {
  const { width, depth, color, pool, strength, scale = 1, y = 0 } = options;
  const floor = softMirror(renderer, {
    width,
    depth,
    compact,
    material: new THREE.MeshStandardMaterial({ color, envMapIntensity: 0.22 }),
    bake: SURFACE,
    uniforms: {
      ...airUniforms,
      pool: { value: new THREE.Vector3(...pool.at, pool.reach) },
      strength: { value: strength },
      tile: { value: TILE * scale },
    },
    glsl: {
      declare: /* glsl */ `
        uniform vec3 pool;
        uniform float strength, tile;
        ${air}`,
      look: /* glsl */ `
        // Dos tamaños de la misma textura, girados: así no se nota que se repite.
        vec2 at = vAt.xz / tile;
        vec4 grain = texture2D(surface, at);
        vec4 broad = texture2D(surface, mat2(.8, -.6, .6, .8) * at * .31);
        float tone = mix(grain.a, broad.a, .55), wear = mix(grain.b, broad.b, .55);
        vec2 slope = (grain.rg * 2. - 1.) + (broad.rg * 2. - 1.) * .5;
        diffuseColor.rgb *= mix(.62, 1.12, tone);`,
      roughness: "clamp(wear + .08, .24, .9)",
      reflect: /* glsl */ `
        outgoingLight += reflection(slope, .004 + .024 * wear, 1. + wear * 3.)
          * strength * mix(.24, 1., fresnel) * (.9 - .7 * wear);
        float reach = length(vAt.xz - pool.xy) / pool.z;
        outgoingLight = mix(airColor(look), outgoingLight, exp(-reach * reach * .9));`,
    },
  });
  floor.position.y = y;
  return floor;
}
