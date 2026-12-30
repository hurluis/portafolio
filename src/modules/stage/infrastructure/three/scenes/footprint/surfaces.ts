import * as THREE from "three";

import { bake, CELLS_GLSL } from "../../bake";

/**
 * Lee una textura desde los tres ejes y la mezcla según hacia dónde mira la superficie: así la piedra no
 * se estira en las paredes. `high` es qué tan salido está el grano y `tint`, su tono. `walk` es lo que
 * avanza el punto de un píxel al siguiente: con eso se puede saltar la lectura de los lados que no se ven.
 */
export const SKIN_GLSL = /* glsl */ `
  uniform sampler2D rockSkin, turfSkin;
  struct Skin { vec3 bump; float high, tint; };
  Skin skinAt(sampler2D skin, vec3 at, mat2x3 walk, vec3 sides, float size) {
    at /= size;
    vec3 dx = walk[0] / size, dy = walk[1] / size;
    vec4 sum = vec4(0.), tap;
    float tint = 0.;
    if (sides.x > 0.) {
      tap = textureGrad(skin, at.zy, dx.zy, dy.zy);
      sum += vec4(0., tap.g * 2. - 1., tap.r * 2. - 1., tap.b) * sides.x;
      tint += tap.a * sides.x;
    }
    if (sides.y > 0.) {
      tap = textureGrad(skin, at.xz + .37, dx.xz, dy.xz);
      sum += vec4(tap.r * 2. - 1., 0., tap.g * 2. - 1., tap.b) * sides.y;
      tint += tap.a * sides.y;
    }
    if (sides.z > 0.) {
      tap = textureGrad(skin, at.xy + .71, dx.xy, dy.xy);
      sum += vec4(tap.rg * 2. - 1., 0., tap.b) * sides.z;
      tint += tap.a * sides.z;
    }
    return Skin(sum.xyz, sum.w, tint);
  }
  vec3 sidesOf(vec3 n) {
    vec3 sides = pow(abs(n), vec3(6.));
    sides = max(sides / (sides.x + sides.y + sides.z) - .06, 0.);
    return sides / (sides.x + sides.y + sides.z);
  }`;

// Granito: placas partidas a tres tamaños, fisuras largas casi verticales, repisas y grano.
const ROCK = /* glsl */ `
  // Grieta recta entre placas alargadas, más honda en unas partes que en otras.
  float fissure(vec2 p, vec2 period, float seed, float wide) {
    Cell plate = cellAt(p, period, seed);
    return (1. - smoothstep(0., wide, plate.edge)) * roll(plate.id, seed + 2.);
  }
  vec2 skin(vec2 uv) {
    vec2 bend = vec2(grains(uv * 5., vec2(5.), 1.), grains(uv * 5., vec2(5.), 21.)) - .5;
    Cell big = cellAt(uv * vec2(6., 4.) + bend * 2.2, vec2(6., 4.), 3.);
    Cell mid = cellAt(uv * vec2(17., 10.) + bend * 2.6, vec2(17., 10.), 5.);
    Cell small_ = cellAt(uv * vec2(47., 31.) + bend * 4., vec2(47., 31.), 7.);
    float body = grains(uv * 7., vec2(7.), 40.), worn = grain(uv * 6., vec2(6.), 60.);
    float height = facet(big, 11.) * .46 + facet(mid, 14.) * .27 + facet(small_, 17.) * .12 + body * .42;
    height -= (1. - smoothstep(0., .05, big.edge)) * .075 * worn;
    height -= (1. - smoothstep(0., .07, mid.edge)) * .055 * smoothstep(.35, .7, worn);
    height -= (1. - smoothstep(0., .10, small_.edge)) * .030;
    vec2 long_ = uv + bend * .045;
    height -= fissure(long_ * vec2(13., 3.), vec2(13., 3.), 71., .05) * .028;
    height -= fissure(long_ * vec2(31., 7.), vec2(31., 7.), 73., .07) * .014;
    height -= fissure(long_ * vec2(4., 15.), vec2(4., 15.), 75., .06) * .035;
    height += grains(uv * 96., vec2(96.), 80.) * .05;
    float tint = grains(uv * 4., vec2(4.), 90.) * .6 + roll(mid.id, 95.) * .2 + grains(uv * 40., vec2(40.), 97.) * .3;
    return vec2(height, tint);
  }`;

// Pasto de ladera: matas grandes, matas chicas y puntas, vistas desde lejos.
const TURF = /* glsl */ `
  vec2 skin(vec2 uv) {
    vec2 bend = vec2(grains(uv * 6., vec2(6.), 1.), grains(uv * 6., vec2(6.), 21.)) - .5;
    Cell big = cellAt(uv * 21. + bend * 4., vec2(21.), 3.);
    Cell mid = cellAt(uv * 61. + bend * 11., vec2(61.), 5.);
    Cell tip = cellAt(uv * 163. + bend * 25., vec2(163.), 7.);
    float lush = grain(uv * 9., vec2(9.), 31.);
    float height = grains(uv * 5., vec2(5.), 40.) * .5;
    height += (1. - big.near) * .15 * lush + (1. - mid.near) * .13 + (1. - tip.near) * .085;
    height += grain(uv * 340., vec2(340.), 60.) * .035;
    float tint = grains(uv * 5., vec2(5.), 90.) * .62 + roll(big.id, 95.) * .16 + roll(mid.id, 97.) * .2 + (1. - tip.near) * .12;
    return vec2(height, tint);
  }`;

const height = (skin: string): string => /* glsl */ `
  varying vec2 vUv;
  ${CELLS_GLSL}
  ${skin}
  void main() { gl_FragColor = vec4(skin(vUv), 0., 1.); }`;

// De la altura salen la pendiente y el hueco: cuánto sobresale cada punto de lo que lo rodea.
const FINISH = /* glsl */ `
  uniform sampler2D raw;
  uniform float slope;
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), size = textureSize(raw, 0);
    #define AT(o) texelFetch(raw, (at + (o) + size) % size, 0).r
    vec2 here = texelFetch(raw, at, 0).rg;
    vec2 fall = vec2(AT(ivec2(-1, 0)) - AT(ivec2(1, 0)), AT(ivec2(0, -1)) - AT(ivec2(0, 1))) * float(size.x) * .5;
    float around = 0.;
    for (int i = 0; i < 24; i++) {
      float turn = float(i) * 2.4, away = float(size.x) * (.004 + .0014 * float(i));
      around += AT(ivec2(vec2(cos(turn), sin(turn)) * away));
    }
    float high = .5 + (here.x - around / 24.) * 3.4;
    // Los escalones entre bloques se suavizan: si no, con luz rasante parecen raíces.
    vec2 lean = fall * slope;
    lean /= 1. + length(lean) * 1.9;
    gl_FragColor = vec4(lean * .5 + .5, clamp(high, 0., 1.), clamp(here.y, 0., 1.));
  }`;

/** Texturas de piedra y pasto que se tejen una vez y se repiten sin costura. */
export function weaveSkins(
  renderer: THREE.WebGLRenderer,
  compact: boolean,
): { readonly rock: THREE.Texture; readonly turf: THREE.Texture; dispose(): void } {
  const size = compact ? 1024 : 2048;
  const raw = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.FloatType,
    format: THREE.RGFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
  });
  const weave = (skin: string, slope: number): THREE.WebGLRenderTarget => {
    const target = new THREE.WebGLRenderTarget(size, size, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      anisotropy: compact ? 4 : 16,
    });
    bake(renderer, raw, height(skin));
    bake(renderer, target, FINISH, { raw: { value: raw.texture }, slope: { value: slope } });
    return target;
  };
  const rock = weave(ROCK, 0.18);
  const turf = weave(TURF, 0.07);
  raw.dispose();
  return {
    rock: rock.texture,
    turf: turf.texture,
    dispose() {
      rock.dispose();
      turf.dispose();
    },
  };
}
