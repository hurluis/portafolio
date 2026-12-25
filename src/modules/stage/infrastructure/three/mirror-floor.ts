import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

import { NOISE_GLSL } from "./noise.glsl";

const VERTEX = /* glsl */ `
  uniform mat4 textureMatrix;
  varying vec4 vMirror;
  varying vec3 vWorld;
  void main() {
    vMirror = textureMatrix * vec4(position, 1.);
    vWorld = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = (samples: number) => /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec3 base, pool;
  uniform float strength, blur, falloff, poolRadius;
  uniform vec2 light;
  varying vec4 vMirror;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  void main() {
    vec2 uv = vMirror.xy / vMirror.w;
    float stains = fbm(vWorld.xz * .55), grit = fbm(vWorld.xz * 9.);
    float angle = hash21(gl_FragCoord.xy * .013) * 6.283;
    vec3 view = normalize(cameraPosition - vWorld);

    // Reflejo: más borroso donde el ruido dice que el piso está gastado.
    float wear = smoothstep(.3, .72, stains), radius = (.004 + .016 * wear) * blur;
    uv += (grit - .5) * .006 * blur;
    vec3 reflection = vec3(0.);
    float total = 0.;
    for (int i = 0; i < ${samples}; i++) {
      float k = sqrt((float(i) + .5) / ${samples.toFixed(1)});
      angle += 2.39996;
      float weight = 1. - k * .6;
      vec2 offset = vec2(cos(angle) * .55, sin(angle) * 1.9) * k * radius;
      reflection += min(texture2D(tDiffuse, uv + offset).rgb, vec3(3.)) * weight;
      total += weight;
    }

    float fresnel = .05 + .95 * pow(1. - max(view.y, 0.), 4.);
    vec2 toLight = vWorld.xz - light;
    vec3 color = mix(base, pool, exp(-dot(toLight, toLight) / (poolRadius * poolRadius)));
    color *= (.7 + .6 * stains) * (.86 + .28 * grit);
    color += reflection / total * strength * mix(.28, 1., fresnel) * (1. - .55 * wear);
    color *= exp(-length(toLight) / falloff * .8);
    gl_FragColor = vec4(color, 1.);
  }`;

/** Piso oscuro pulido que refleja la escena. */
export function mirrorFloor(options: {
  compact: boolean;
  width: number;
  depth: number;
  color: string;
  /** Color del charco de luz, dónde cae y qué tan ancho es. */
  pool: { color: string; at: readonly [number, number]; radius: number };
  strength: number;
  blur: number;
  falloff: number;
  y?: number;
  samples?: number;
}): Reflector {
  const { compact, width, depth, color, pool, strength, blur, falloff, y = 0 } = options;
  const resolution = compact ? 512 : 1024;
  const floor = new Reflector(new THREE.PlaneGeometry(width, depth), {
    textureWidth: resolution,
    textureHeight: Math.round(resolution * 0.7),
    clipBias: 0.003,
    multisample: 0,
    shader: {
      name: "mirror-floor",
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        base: { value: new THREE.Color(color) },
        pool: { value: new THREE.Color(pool.color) },
        poolRadius: { value: pool.radius },
        light: { value: new THREE.Vector2(...pool.at) },
        strength: { value: strength },
        blur: { value: blur },
        falloff: { value: falloff },
      },
      vertexShader: VERTEX,
      fragmentShader: fragment(compact ? 8 : (options.samples ?? 14)),
    },
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = y;
  return floor;
}
