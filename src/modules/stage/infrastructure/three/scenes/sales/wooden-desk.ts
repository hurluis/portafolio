import * as THREE from "three";

import { softMirror, TILED_NOISE_GLSL } from "../../soft-mirror";

/** Unidades de la escena que cubre la textura antes de repetirse: larga en el sentido de la veta. */
const TILE = "vec2(11., 7.5)";

// Madera barnizada: normal en rojo y verde, aspereza en azul y tono en el último canal.
const SURFACE = /* glsl */ `
  varying vec2 vUv;
  ${TILED_NOISE_GLSL}
  float at(vec2 p, vec2 period) { return tiled(p * period, period); }

  const float PLANKS = 4.;
  // x: anillos. y: fibras. z: poros. w: junta entre tablas.
  vec4 grain(vec2 uv) {
    float row = floor(uv.y * PLANKS), across = fract(uv.y * PLANKS);
    float seed = hash(vec2(row + 2., 7.3));
    vec2 p = vec2(uv.x + seed, uv.y);
    // Los anillos se cortan al sesgo: de ahí salen las vetas largas en forma de llama.
    float bend = at(p, vec2(3., 8.)) + at(p + .31, vec2(7., 28.)) * .34 + at(p + .57, vec2(16., 90.)) * .09;
    float rings = fract(across * 3.1 + bend * 4.2 + seed * 9.);
    rings = smoothstep(0., .72, rings) * smoothstep(1., .86, rings);
    float fibers = at(p, vec2(11., RESOLUTION * .32)) * .6 + at(p + .4, vec2(26., RESOLUTION * .44)) * .4;
    float pores = smoothstep(.72, .92, at(p, vec2(70., RESOLUTION * .36))) * mix(.25, 1., rings);
    float edge = min(across, 1. - across) / PLANKS;
    return vec4(rings, fibers, pores, smoothstep(.0022, .0004, edge));
  }
  float height(vec2 uv) {
    vec4 g = grain(uv);
    return g.x * .16 + g.y * .10 - g.z * .22 - g.w * 1.6;
  }
  void main() {
    float e = 1. / RESOLUTION;
    vec2 slope = vec2(
      height(vUv - vec2(e, 0.)) - height(vUv + vec2(e, 0.)),
      height(vUv - vec2(0., e)) - height(vUv + vec2(0., e))
    ) * RESOLUTION * .0012;
    vec4 g = grain(vUv);
    float row = floor(vUv.y * PLANKS);
    // El barniz está gastado a manchas: ahí el reflejo se abre.
    float worn = at(vUv, vec2(5.)) * .6 + at(vUv + .3, vec2(17.)) * .4;
    float rough = .20 + .30 * smoothstep(.35, .75, worn) + .10 * g.y + .22 * g.z + .4 * g.w;
    float tone = (.22 + .42 * g.x + .30 * g.y - .30 * g.z) * mix(.72, 1.12, hash(vec2(row, 4.1)));
    gl_FragColor = clamp(vec4(slope * .5 + .5, rough, tone * (1. - .85 * g.w)), 0., 1.);
  }`;

/** Tablero de madera barnizada: refleja lo que tiene encima, más nítido donde el barniz está sano. */
export function woodenDesk(
  renderer: THREE.WebGLRenderer,
  { compact, width, depth }: { compact: boolean; width: number; depth: number },
): THREE.Mesh {
  return softMirror(renderer, {
    width,
    depth,
    compact,
    material: new THREE.MeshStandardMaterial({ envMapIntensity: 0.3 }),
    bake: SURFACE,
    detail: 2,
    glsl: {
      look: /* glsl */ `
        vec4 wood = texture2D(surface, vAt.xz / ${TILE});
        float wear = wood.b;
        vec2 slope = wood.rg * 2. - 1.;
        diffuseColor.rgb = mix(vec3(.020, .011, .007), vec3(.235, .118, .062), wood.a);`,
      roughness: "clamp(wear, .2, .9)",
      reflect: /* glsl */ `
        outgoingLight += reflection(slope, .003 + .03 * wear, .6 + wear * 3.4)
          * mix(.10, .9, fresnel) * (1. - .8 * wear);`,
    },
  });
}
