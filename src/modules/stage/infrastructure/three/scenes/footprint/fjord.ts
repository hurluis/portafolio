import * as THREE from "three";

import { bake, baker, CELLS_GLSL } from "../../bake";
import { NOISE_GLSL } from "../../noise.glsl";

/** El agua queda más abajo que la pradera: se mira desde lo alto de una loma. */
export const WATER_LEVEL = -3.2;

/**
 * Pedazo de mundo que guarda el mapa del relieve: un abanico frente a la cámara (giro en radianes y
 * distancia). Así cada punto del mapa ocupa lo mismo en pantalla, esté cerca o lejos.
 */
export const SECTOR = { from: -1.12, to: 0.78, near: 18, far: 238 } as const;

/**
 * Cada montaña: dónde está, qué tan alta es sobre el agua y hasta dónde llega su falda. Las de menos de
 * cuatro son tierra baja: planas arriba y con orilla de piedra.
 */
const PEAKS: readonly (readonly [x: number, z: number, height: number, reach: number])[] = [
  // Las dos cumbres y la cresta que baja hasta el mar.
  [-61, -120, 34, 37],
  [-45, -131, 35, 35],
  [-35, -138, 23, 28],
  [-28, -144, 13, 23],
  [-21, -153, 6.5, 18],
  // Las de la izquierda, más atrás.
  [-86, -97, 27, 38],
  [-94, -72, 30, 40],
  [-88, -150, 30, 44],
  // Loma de roca que cierra la bahía.
  [-38, -54, 10, 20],
  [-31, -60, 6, 13],
  // Ladera de la derecha, que baja tendida hasta el pueblo.
  [27, -50, 15, 31],
  [36, -74, 20, 36],
  [13, -43, 4.4, 17],
  // Tierras bajas: el pueblo, el islote del puente y la orilla de este lado.
  [-5, -55, 2.7, 10],
  [2, -50, 3, 12],
  [-22, -62, 2.1, 7],
  [-27, -37, 3.4, 17],
  [-12, -92, 2, 6],
  // Cabos e islas en el horizonte.
  [-27, -200, 11, 20],
  [-14, -214, 3.4, 12],
  [-3, -208, 2.6, 9],
];
/** Donde se levantan las cabañas. */
export const HAMLETS = [
  { x: -4.5, z: -55, spread: 5.4, cabins: 20 },
  { x: 1.5, z: -50.5, spread: 5, cabins: 13 },
  { x: -28.4, z: -61.9, spread: 2.8, cabins: 6 },
] as const;
/** De la meseta de roca al pueblo: cada extremo va a la altura del terreno donde se apoya. */
export const BRIDGE = {
  from: [-26.1, -62.3],
  to: [-6.2, -56.5],
  heights: [2.56, 2.04],
} as const;
/** En qué parte del puente va cada pata. */
export const BRIDGE_PILLARS = [0.25, 0.5, 0.75] as const;

const float = (value: number): string => value.toFixed(3);
const SECTOR_GLSL = /* glsl */ `
  const vec2 SECTOR_FROM = vec2(${float(SECTOR.from)}, ${float(Math.log(SECTOR.near))});
  const vec2 SECTOR_SIZE = vec2(${float(SECTOR.to - SECTOR.from)}, ${float(Math.log(SECTOR.far / SECTOR.near))});
  vec2 fjordUv(vec2 at) { return (vec2(atan(at.x, -at.y), log(length(at))) - SECTOR_FROM) / SECTOR_SIZE; }
  vec2 fjordAt(vec2 uv) {
    vec2 polar = SECTOR_FROM + uv * SECTOR_SIZE;
    return vec2(sin(polar.x), -cos(polar.x)) * exp(polar.y);
  }`;

/** Lee el relieve: rg normal, b altura sobre el agua, a fondo de cárcava. */
export const FJORD_GLSL = /* glsl */ `
  uniform sampler2D fjord;
  ${SECTOR_GLSL}`;

/** Pone un punto en la pantalla o, al estampar, en el mapa de lo que hace sombra. */
export const PLACED_GLSL = /* glsl */ `
  vec4 placed(vec3 world) {
    #ifdef STAMP
      return vec4(fjordUv(world.xz) * 2. - 1., 0., 1.);
    #else
      return projectionMatrix * viewMatrix * vec4(world, 1.);
    #endif
  }`;

/**
 * Trazado de rayos: desde cada píxel sale uno hacia el sol, y si choca con una ladera, un arbusto o una
 * casa, queda en sombra. La penumbra se abre con la distancia, como la de verdad.
 */
export const sunRays = (steps: number): string => /* glsl */ `
  uniform sampler2D tops;
  float sunReaches(vec3 at, float start) {
    vec2 toSun = normalize(sun.xz);
    float climb = sun.y / length(sun.xz), light = 1.;
    for (int i = 0; i < ${steps}; i++) {
      float k = (float(i) + .5) / ${float(steps)}, away = start + k * k * 70.;
      float above = textureLod(tops, fjordUv(at.xz + toSun * away), k * 3.5).r - (at.y - ${float(WATER_LEVEL)} + away * climb);
      light = min(light, clamp(.5 - above / (.015 + away * .035), 0., 1.));
    }
    return light;
  }`;

/** Lee la sombra ya calculada sobre el terreno y el agua. */
export const SUN_MAP_GLSL = /* glsl */ `
  uniform sampler2D sunMap;
  float sunHere(vec2 at) { return texture2D(sunMap, fjordUv(at)).r; }`;

// Montañas de glaciar: picos con aristas, y encima los surcos que el agua abre pendiente abajo.
const CARVE = /* glsl */ `
  varying vec2 vUv;
  ${NOISE_GLSL}
  ${CELLS_GLSL}
  ${SECTOR_GLSL}
  const vec4 PEAKS[${PEAKS.length}] = vec4[](${PEAKS.map((peak) => `vec4(${peak.map(float).join(", ")})`).join(", ")});

  float ridged(vec2 p) {
    float sum = 0., amplitude = .5, before = 1.;
    for (int i = 0; i < 5; i++) {
      float crest = 1. - abs(noise(p) * 2. - 1.);
      crest *= crest * before;
      before = clamp(crest * 1.7, 0., 1.);
      sum += crest * amplitude;
      amplitude *= .5;
      p = mat2(1.62, 1.17, -1.17, 1.62) * p;
    }
    return sum;
  }
  float mass(vec2 at) {
    vec2 bent = (vec2(noise(at * .055), noise(at * .055 + 17.)) - .5) * 13.
      + (vec2(noise(at * .21 + 5.), noise(at * .21 + 41.)) - .5) * 3.4;
    float height = 0.;
    for (int i = 0; i < ${PEAKS.length}; i++) {
      vec4 peak = PEAKS[i];
      float low = 1. - smoothstep(3.7, 4.5, peak.z);
      vec2 v = at + bent * mix(1., .22, low) - peak.xy;
      float turn = atan(v.y, v.x), away = length(v) / peak.w;
      away *= 1. + .15 * cos(turn * 3. + peak.x) + .09 * cos(turn * 5. + peak.y);
      float one = peak.z * mix(pow(max(1. - away, 0.), 1.32), pow(max(1. - away * away, 0.), .8), low);
      // Unión suave: donde dos montañas se tocan queda un collado y no una arruga.
      float k = clamp(.5 + .5 * (height - one) / 2.4, 0., 1.);
      height = mix(one, height, k) + 2.4 * k * (1. - k) * min(1., height * one);
    }
    return height * mix(1., .72 + .62 * ridged(at * .062 + 3.), smoothstep(3., 8., height));
  }
  // Rayas que corren cuesta abajo, sueltas en celdas: al sumarlas a varias escalas se ramifican.
  vec3 gullies(vec2 p, vec2 across) {
    vec2 cell = floor(p), f = fract(p);
    vec3 sum = vec3(0.);
    float total = 0.;
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
      vec2 o = vec2(x, y), v = f - o - (vec2(roll(cell + o, 1.), roll(cell + o, 2.)) - .5) * .7;
      float weight = exp(-dot(v, v) * 2.), phase = dot(v, across) * 6.2832;
      sum += vec3(cos(phase), -sin(phase) * across) * weight;
      total += weight;
    }
    return sum / total;
  }
  vec2 relief(vec2 at) {
    float e = .35, here = mass(at);
    vec2 slope = vec2(mass(at + vec2(e, 0.)) - here, mass(at + vec2(0., e)) - here) / e;
    float steep = smoothstep(.12, .9, length(slope));
    vec3 cut = vec3(0.);
    float amplitude = .5, scale = .17;
    for (int i = 0; i < 7; i++) {
      vec2 downhill = slope + cut.yz * vec2(.9);
      vec2 across = vec2(-downhill.y, downhill.x) / max(length(downhill), .05);
      cut += gullies(at * scale + float(i) * 9., across * 1.1) * amplitude * vec3(1., .8, .8);
      amplitude *= .56;
      scale *= 1.9;
    }
    float high = smoothstep(3.5, 12., here), low = smoothstep(.1, 1.1, here) * smoothstep(11., 4., here);
    float height = here + cut.x * steep * high * 1.75;
    // Pared partida en bloques: caras planas y repisas que el sol separa.
    vec2 bent = at + (vec2(noise(at * .6), noise(at * .6 + 9.)) - .5) * 1.8;
    Cell slab = cellAt(bent * .34, vec2(ENDLESS), 3.), block = cellAt(bent * .95, vec2(ENDLESS), 5.);
    Cell chip = cellAt(bent * 2.7, vec2(ENDLESS), 7.);
    float broken = facet(slab, 11.) * 1.5 + facet(block, 14.) * .62 + facet(chip, 17.) * .22;
    height += (broken - .45) * steep * high;
    // Granito pulido por el hielo en lo bajo: lomos redondos con grietas entre uno y otro.
    float knolls = ridged(at * .15 + 8.) - .42;
    height += knolls * 1.5 * smoothstep(1.6, 5., here) * smoothstep(20., 8., here);
    float backs = (.62 - slab.near) * 1.25 + (.6 - block.near) * .42 + (.6 - chip.near) * .10;
    backs -= (1. - smoothstep(0., .10, slab.edge)) * .22 + (1. - smoothstep(0., .16, block.edge)) * .10;
    height += backs * low * .62 + (fbm(at * .32 + 5.) - .5) * 1.5 * low;
    height += (fbm(at * 2.3) - .5) * (.10 + .22 * steep * high);
    // Mar entre las montañas: lo más bajo queda bajo el agua.
    height -= .55;
    // La orilla baja tendida hasta el agua en vez de caer como una mesa.
    height = height > 0. ? height * height / (height + 1.) : height;
    return vec2(height, cut.x * steep * high);
  }
  void main() { gl_FragColor = vec4(relief(fjordAt(vUv)), 0., 1.); }`;

// La normal sale de los puntos vecinos del propio mapa.
const TILT = /* glsl */ `
  uniform sampler2D raw;
  varying vec2 vUv;
  ${SECTOR_GLSL}
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(raw, 0) - 1;
    #define AT(o) texelFetch(raw, clamp(at + (o), ivec2(0), last), 0).r
    vec2 here = texelFetch(raw, at, 0).rg, out_ = normalize(fjordAt(vUv)), side = vec2(-out_.y, out_.x);
    vec2 texel = SECTOR_SIZE / vec2(last + 1) * length(fjordAt(vUv)) * 2.;
    vec2 slope = side * (AT(ivec2(1, 0)) - AT(ivec2(-1, 0))) / texel.x + out_ * (AT(ivec2(0, 1)) - AT(ivec2(0, -1))) / texel.y;
    vec3 n = normalize(vec3(-slope.x, 1., -slope.y));
    gl_FragColor = vec4(n.xz, here);
  }`;

const HEIGHT = /* glsl */ `
  uniform sampler2D fjord;
  varying vec2 vUv;
  void main() { gl_FragColor = vec4(textureLod(fjord, vUv, 0.).b, 0., 0., 1.); }`;

// Cuánto cielo ve cada punto: doce rayos alrededor, cada uno hasta lo más alto que encuentra.
const OPEN_SKY = /* glsl */ `
  uniform sampler2D tops;
  varying vec2 vUv;
  ${SECTOR_GLSL}
  void main() {
    vec2 at = fjordAt(vUv);
    float height = max(textureLod(tops, vUv, 0.).r, 0.) + .02, closed = 0.;
    for (int i = 0; i < 12; i++) {
      vec2 way = vec2(cos(float(i) * .5236 + .2), sin(float(i) * .5236 + .2));
      float climb = 0.;
      for (int j = 0; j < 9; j++) {
        float away = .10 * pow(1.85, float(j));
        climb = max(climb, (textureLod(tops, fjordUv(at + way * away), float(j) * .45).r - height) / away);
      }
      closed += climb / sqrt(1. + climb * climb);
    }
    gl_FragColor = vec4(1. - closed / 12., 0., 0., 1.);
  }`;

// Un rayo hacia el sol por cada punto del mapa: la sombra se calcula una vez y no en cada cuadro.
const SUN_MAP = /* glsl */ `
  uniform sampler2D fjord, tops;
  uniform vec3 sun;
  uniform float steps;
  varying vec2 vUv;
  ${SECTOR_GLSL}
  void main() {
    vec2 at = fjordAt(vUv), toSun = normalize(sun.xz);
    vec4 land = textureLod(fjord, vUv, 0.);
    float grain = length(at) * .0011, climb = sun.y / length(sun.xz), light = 1.;
    float from = max(land.b, 0.) + grain * 1.5;
    at += land.rg * grain * step(0., land.b);
    for (float i = .5; i < steps; i++) {
      float k = i / steps, away = grain * 2. + k * k * 80.;
      float above = textureLod(tops, fjordUv(at + toSun * away), k * 3.).r - (from + away * climb);
      light = min(light, clamp(.5 - above / (.015 + away * .035), 0., 1.));
    }
    gl_FragColor = vec4(light, 0., 0., 1.);
  }`;
/** Cuánto se tiene que mover el sol para volver a calcular las sombras. */
const SUN_STEP = 0.002;
/** Cuadros sin moverse para calcularlas finas. */
const CALM = 5;

export interface Fjord {
  readonly relief: THREE.Texture;
  /** Altura de todo lo que hace sombra: terreno, casas y arbustos. */
  readonly tops: THREE.Texture;
  /** Cuánto cielo ve cada punto. */
  readonly openSky: THREE.Texture;
  /** Dónde pega el sol, sobre el terreno y sobre el agua. */
  readonly sunMap: THREE.IUniform<THREE.Texture>;
  /** Vuelve a calcular las sombras si el sol se movió. */
  shine(sun: THREE.Vector3): void;
  /** Suma a las sombras lo que está parado sobre el terreno. */
  stamp(meshes: readonly THREE.Mesh[]): void;
  dispose(): void;
}

/** El relieve se talla una sola vez en la tarjeta gráfica, al abrir la escena. */
export function carveFjord(renderer: THREE.WebGLRenderer, compact: boolean): Fjord {
  const size = compact ? 1280 : 2560;
  const smooth = {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  } as const;
  const raw = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.FloatType,
    format: THREE.RGFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
  });
  const relief = new THREE.WebGLRenderTarget(size, size, { ...smooth, anisotropy: 8 });
  const tops = new THREE.WebGLRenderTarget(size, size, { ...smooth, format: THREE.RedFormat });
  const openSky = new THREE.WebGLRenderTarget(size / 2, size / 2, {
    ...smooth,
    type: THREE.UnsignedByteType,
    format: THREE.RedFormat,
  });
  const shadows = (size: number) =>
    new THREE.WebGLRenderTarget(size, size, {
      ...smooth,
      type: THREE.UnsignedByteType,
      format: THREE.RedFormat,
      anisotropy: 8,
    });
  // Con el sol en movimiento basta un mapa chico; el fino se calcula cuando se detiene.
  const quick = shadows(768);
  const fine = shadows(compact ? 1024 : 2048);
  const sunMap = { value: quick.texture };
  const steps = { value: 24 };
  const shone = new THREE.Vector3();
  const last = new THREE.Vector3();
  let quiet = 0;
  const shading = baker(renderer, SUN_MAP, {
    fjord: { value: relief.texture },
    tops: { value: tops.texture },
    sun: { value: shone },
    steps,
  });
  bake(renderer, raw, CARVE);
  bake(renderer, relief, TILT, { raw: { value: raw.texture } });
  raw.dispose();

  return {
    relief: relief.texture,
    tops: tops.texture,
    openSky: openSky.texture,
    sunMap,
    shine(sun) {
      quiet = last.equals(sun) ? quiet + 1 : 0;
      last.copy(sun);
      const moved = shone.distanceTo(sun) > SUN_STEP;
      if (!moved && (quiet !== CALM || sunMap.value === fine.texture)) return;
      const target = moved ? quick : fine;
      shone.copy(sun);
      steps.value = moved ? 24 : 48;
      shading.paint(target);
      sunMap.value = target.texture;
    },
    stamp(meshes) {
      bake(renderer, tops, HEIGHT, { fjord: { value: relief.texture } });
      const scene = new THREE.Scene();
      const stamps = meshes.map((mesh) => {
        const { uniforms, vertexShader, defines } = mesh.material as THREE.ShaderMaterial;
        const material = new THREE.ShaderMaterial({
          uniforms,
          vertexShader,
          defines: { ...defines, STAMP: "" },
          fragmentShader: /* glsl */ `
            varying vec3 vWorld;
            void main() { gl_FragColor = vec4(vWorld.y - ${float(WATER_LEVEL)}, 0., 0., 1.); }`,
          side: THREE.DoubleSide,
          depthTest: false,
          blending: THREE.CustomBlending,
          blendEquation: THREE.MaxEquation,
        });
        const stamp = new THREE.Mesh(mesh.geometry, material);
        stamp.frustumCulled = false;
        scene.add(stamp);
        return material;
      });
      renderer.autoClear = false;
      renderer.setRenderTarget(tops);
      renderer.render(scene, new THREE.Camera());
      renderer.setRenderTarget(null);
      renderer.autoClear = true;
      stamps.forEach((material) => material.dispose());
      bake(renderer, openSky, OPEN_SKY, { tops: { value: tops.texture } });
    },
    dispose() {
      for (const target of [relief, tops, openSky, quick, fine]) target.dispose();
      shading.dispose();
    },
  };
}
