import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

const FULL_SCREEN = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Lado del cubo de ruido con el que se tallan las nubes. */
const CUBE = 64;
/** El mapa se pinta por franjas, una por cuadro: así las nubes cuestan casi nada. */
const STRIPS = 16;
/** Pasadas que se promedian al abrir, y cuánto pesa cada una después: así se borra el grano. */
const FIRST_PASSES = 6;
const LATER_WEIGHT = 0.14;
/** Pedazo de cielo que se pinta: hacia dónde mira la cámara y el seno de su altura mayor. */
const VIEW_TURN = 0.24;
const HIGHEST = 0.6;

/** Lee el mapa de nubes: r luz del sol, g luz del cielo, b aire que las cubre, a lo que dejan ver. */
export const CLOUD_GLSL = /* glsl */ `
  uniform sampler2D cloudMap;
  uniform float cloudSpan;
  vec4 cloudsAt(vec3 dir) {
    float turn = (atan(dir.x, -dir.z) + ${VIEW_TURN.toFixed(2)}) / cloudSpan;
    vec4 cloud = textureLod(cloudMap, vec2(turn + .5, sqrt(clamp(dir.y / HIGHEST, 0., 1.))), 0.);
    // Se deshacen en la bruma antes de tocar el mar.
    float gone = max(smoothstep(.42, .5, abs(turn)), 1. - smoothstep(.012, .11, dir.y));
    return mix(cloud, vec4(0., 0., 0., 1.), gone);
  }`.replace("HIGHEST", HIGHEST.toFixed(2));

// Ruido en 3D que se repite: rojo son bultos (Perlin con Worley), verde es el detalle de los bordes.
const CARVE = /* glsl */ `
  varying vec2 vUv;
  uniform float slice;
  vec3 hash33(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453);
  }
  float worley(vec3 p, float cells) {
    p *= cells;
    vec3 i = floor(p), f = fract(p);
    float nearest = 1.;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 o = vec3(x, y, z), v = o + hash33(mod(i + o, cells)) - f;
      nearest = min(nearest, dot(v, v));
    }
    return 1. - sqrt(nearest);
  }
  float gradient(vec3 p, float cells) {
    p *= cells;
    vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
    float k[8];
    for (int n = 0; n < 8; n++) {
      vec3 o = vec3(n & 1, (n >> 1) & 1, (n >> 2) & 1);
      k[n] = dot(hash33(mod(i + o, cells)) * 2. - 1., f - o);
    }
    return mix(
      mix(mix(k[0], k[1], u.x), mix(k[2], k[3], u.x), u.y),
      mix(mix(k[4], k[5], u.x), mix(k[6], k[7], u.x), u.y), u.z);
  }
  void main() {
    vec3 p = vec3(vUv, slice);
    float soft = 0., amplitude = .6, cells = 4.;
    for (int i = 0; i < 4; i++) { soft += amplitude * gradient(p, cells); cells *= 2.; amplitude *= .5; }
    soft = clamp(soft * .75 + .5, 0., 1.);
    float puffs = worley(p, 4.) * .625 + worley(p, 8.) * .25 + worley(p, 16.) * .125;
    float detail = worley(p, 8.) * .625 + worley(p, 16.) * .25 + worley(p, 32.) * .125;
    float carved = clamp((soft - (puffs - 1.)) / (2. - puffs), 0., 1.);
    gl_FragColor = vec4(carved, detail, soft, 1.);
  }`;

const MARCH = /* glsl */ `
  varying vec2 vUv;
  uniform highp sampler3D carved;
  uniform vec3 sun;
  uniform float time, cloudSpan, turnOfNoise;
  const float BASE = 1.5, TOP = 3.3;

  float density(vec3 p, bool fine) {
    float h = (p.y - BASE) / (TOP - BASE);
    if (h < 0. || h > 1.) return 0.;
    vec3 drift = vec3(time * .0035, 0., time * .0012);
    vec3 at = p + vec3(4.2, 0., 9.4);
    float cover = texture(carved, at * vec3(.066, 0., .085) + drift * .3 + vec3(.21, .37, .05)).b;
    // Los cúmulos se quedan lejos, sobre las montañas: arriba el cielo es de los cirros.
    cover = max(smoothstep(.44, .66, cover) * .84 * smoothstep(6.5, 11.5, length(p.xz)), .001);
    // Por donde sale el sol el cielo está abierto.
    cover *= 1. - .95 * smoothstep(.955, .992, dot(normalize(p), sun));
    cover = max(cover, .001);
    float shape = texture(carved, at * vec3(.17, .24, .19) + drift).r;
    shape *= smoothstep(0., .10, h) * smoothstep(1., .28, h);
    float d = clamp((shape - (1. - cover)) / cover, 0., 1.);
    if (fine && d > 0.) {
      float edges = texture(carved, at * .95 + drift * 3.).g;
      d = clamp(d - (1. - edges) * .60 * (1. - d), 0., 1.);
    }
    return d;
  }
  void main() {
    float turn = (vUv.x - .5) * cloudSpan - ${VIEW_TURN.toFixed(2)}, up = vUv.y * vUv.y * ${HIGHEST.toFixed(2)};
    vec3 dir = normalize(vec3(sin(turn), 0., -cos(turn)) * sqrt(1. - up * up) + vec3(0., up + .022, 0.));
    float start = BASE / dir.y, end = min(TOP / dir.y, start + 16.), stride = (end - start) / float(STEPS);
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + turnOfNoise);
    float through = 1., sunny = 0., open = 0., reach = 0., weight = 0.;
    if (up < .003 || start > 70.) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
    for (int i = 0; i < STEPS; i++) {
      float t = start + stride * (float(i) + jitter);
      vec3 p = dir * t;
      float d = density(p, true);
      if (d <= .002) continue;
      // Camino hacia el sol: cuánta nube tiene la luz por delante.
      float depth = 0., step_ = .07;
      vec3 q = p;
      for (int j = 0; j < 5; j++) {
        q += normalize(sun + vec3(0., .05, 0.)) * step_;
        depth += density(q, false) * step_;
        step_ *= 1.7;
      }
      depth *= 11.;
      float light = max(exp(-depth), .32 * exp(-depth * .22)) * (1. - .75 * exp(-d * 9.));
      float h = (p.y - BASE) / (TOP - BASE), stays = exp(-d * 11. * stride);
      float gained = through * (1. - stays);
      sunny += gained * light;
      open += gained * (.35 + .65 * h);
      reach += gained * t;
      weight += gained;
      through *= stays;
      if (through < .02) break;
    }
    float away = weight > 0. ? reach / weight : 0.;
    gl_FragColor = vec4(sunny, open, exp(-away * .034), through);
  }`;

export interface Clouds {
  readonly map: THREE.Texture;
  /** Ancho del pedazo de cielo pintado, en radianes. */
  readonly span: number;
  /** Repinta la siguiente franja del mapa. */
  update(seconds: number): void;
  dispose(): void;
}

/** El cubo de ruido se talla una vez, capa por capa. */
function carveNoise(renderer: THREE.WebGLRenderer): THREE.WebGL3DRenderTarget {
  const target = new THREE.WebGL3DRenderTarget(CUBE, CUBE, CUBE, { depthBuffer: false });
  const { texture } = target;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  const slice = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms: { slice },
    vertexShader: FULL_SCREEN,
    fragmentShader: CARVE,
  });
  const quad = new FullScreenQuad(material);
  for (let layer = 0; layer < CUBE; layer++) {
    slice.value = (layer + 0.5) / CUBE;
    renderer.setRenderTarget(target, layer);
    quad.render(renderer);
  }
  material.dispose();
  quad.dispose();
  return target;
}

/** Nubes con volumen: cada rayo atraviesa la capa y en cada tramo mira cuánto sol le llega. */
export function volumetricClouds(
  renderer: THREE.WebGLRenderer,
  sun: THREE.Vector3,
  { compact, upright }: { compact: boolean; upright: boolean },
): Clouds {
  const carved = carveNoise(renderer);
  const [width, height] = compact ? [512, 384] : [1280, 512];
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  target.scissorTest = true;
  const time = { value: 0 };
  const span = { value: upright ? 0.95 : 1.75 };
  const turnOfNoise = { value: 0 };
  const material = new THREE.ShaderMaterial({
    defines: { STEPS: compact ? "36" : "56" },
    uniforms: {
      carved: { value: carved.texture },
      sun: { value: sun },
      time,
      cloudSpan: span,
      turnOfNoise,
    },
    vertexShader: FULL_SCREEN,
    fragmentShader: MARCH,
    // Cada pasada se mezcla con las anteriores.
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ConstantAlphaFactor,
    blendDst: THREE.OneMinusConstantAlphaFactor,
  });
  const quad = new FullScreenQuad(material);
  let strip = 0;
  let pass = 0;
  const update = (seconds: number) => {
    time.value = seconds;
    target.scissor.set((strip * width) / STRIPS, 0, width / STRIPS, height);
    turnOfNoise.value = (pass * 0.618034) % 1;
    material.blendAlpha = pass < FIRST_PASSES ? 1 / (pass + 1) : LATER_WEIGHT;
    strip = (strip + 1) % STRIPS;
    if (strip === 0) pass++;
    renderer.setRenderTarget(target);
    // Sin borrar: lo pintado antes es parte del promedio.
    const { autoClear } = renderer;
    renderer.autoClear = false;
    quad.render(renderer);
    renderer.autoClear = autoClear;
  };
  for (let i = 0; i < STRIPS * FIRST_PASSES; i++) update(0);
  return {
    map: target.texture,
    span: span.value,
    update,
    dispose() {
      carved.dispose();
      target.dispose();
      material.dispose();
      quad.dispose();
    },
  };
}
