import * as THREE from "three";

import type { Random } from "@/shared/kernel/random";

import { baker } from "../../bake";

/** Hacia dónde empuja la brisa, en radianes. */
const BREEZE = 1.35;
/** Olas que caben enteras en la baldosa: así se repite sin costura. */
const SHORTEST = 52;

/** Cada ola: cuántas crestas caben en x y en z, qué tan empinada es y con qué fase arranca. */
function spectrum(count: number, random: Random): Float32Array {
  const waves = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const crests = SHORTEST ** ((i + random()) / count);
    // Las largas van con el viento; las cortas se abren para todos lados.
    const spread = 0.5 + 1.1 * (i / count);
    const turn = BREEZE + (random() + random() - 1) * spread * 1.6;
    const x = Math.round(Math.cos(turn) * crests);
    const z = Math.round(Math.sin(turn) * crests) || 1;
    waves.set([x, z, (0.75 + 0.5 * random()) / Math.sqrt(count), random() * 2 * Math.PI], i * 4);
  }
  return waves;
}

const SUM = (count: number): string => /* glsl */ `
  varying vec2 vUv;
  uniform vec4 waves[${count}];
  uniform float time;
  void main() {
    vec2 slope = vec2(0.);
    float height = 0., bend = 0.;
    for (int i = 0; i < ${count}; i++) {
      vec4 wave = waves[i];
      float k = 6.2831853 * length(wave.xy);
      // En agua honda, las olas largas viajan más rápido que las cortas.
      float phase = 6.2831853 * dot(wave.xy, vUv) - sqrt(k) * time + wave.w;
      // Crestas afiladas y valles anchos, como los de verdad.
      float s = sin(phase), c = cos(phase), sharp = exp(s - 1.) * 1.7;
      slope += wave.xy * 6.2831853 / k * wave.z * sharp * c;
      height += wave.z * (sharp - .79) / k;
      bend += wave.z * k * sharp * (c * c - s);
    }
    gl_FragColor = vec4(slope, height, bend);
  }`;

export interface Ripples {
  /** rg: pendiente. b: altura. a: curvatura, que es la que junta la luz en el fondo. */
  readonly map: THREE.Texture;
  update(now: number): void;
  dispose(): void;
}

/** Una baldosa de oleaje que se vuelve a sumar en cada cuadro, ola por ola, en la tarjeta gráfica. */
export function ripples(renderer: THREE.WebGLRenderer, random: Random, compact: boolean): Ripples {
  const size = compact ? 256 : 512;
  const count = compact ? 32 : 56;
  const target = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: compact ? 4 : 8,
  });
  const time = { value: 0 };
  const waves = { value: spectrum(count, random) };
  const sum = baker(renderer, SUM(count), { time, waves });
  return {
    map: target.texture,
    update(now) {
      time.value = now;
      sum.paint(target);
    },
    dispose() {
      target.dispose();
      sum.dispose();
    },
  };
}
