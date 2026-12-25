import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import { STEP_COUNT, TRAIL } from "./trail";

/** Pedazo de suelo que se esculpe una vez y se repite en espejo. */
const TILE = { x: -4.5, z: -11.5, width: 9, length: 16.5 } as const;

const vec2 = (x: number, y: number): string => `vec2(${x.toFixed(2)}, ${y.toFixed(2)})`;

/** Lee el suelo esculpido: r altura, g pisada, b grieta, a tono (más de 1 es piedra). */
export const GROUND_GLSL = /* glsl */ `
  uniform sampler2D ground;
  uniform float pressed[${STEP_COUNT}], progress;

  // Qué tan hundida va la huella que corresponde a este punto.
  float pressAt(vec2 at) {
    int step_ = at.x > 0.
      ? int(floor((1.1 - at.y) / 2.9 + .5)) * 2
      : int(floor((-.35 - at.y) / 2.9 + .5)) * 2 + 1;
    for (int i = 0; i < ${STEP_COUNT}; i++) if (i == step_) return pressed[i];
    return 0.;
  }
  vec2 groundUv(vec2 at) {
    return (at - ${vec2(TILE.x, TILE.z)}) / ${vec2(TILE.width, TILE.length)};
  }
  float footDepth(vec2 at, vec4 soil) {
    bool onTrail = abs(at.x) < 1.6 && at.y > -8.4 && at.y < 2.4;
    return onTrail ? soil.g * pressAt(at) : 0.;
  }
  float groundHeight(vec2 at, vec4 soil) {
    float foot = footDepth(at, soil);
    return soil.r * mix(1., .3, smoothstep(-.01, -.06, foot)) + foot;
  }`;

const SCULPT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D feet;
  ${NOISE_GLSL}

  // Placas de barro seco: distancia a la grieta, tono de la placa e inclinación.
  vec3 plates(vec2 at, float scale, float seed) {
    vec2 c = at * scale + (fbm(at * 1.7 + seed) - .5) * .9 + (noise(at * 9. + seed) - .5) * .09;
    vec2 cell = floor(c), f = fract(c), id = vec2(0.), toNearest = vec2(0.), toSecond = vec2(0.);
    float nearest = 9., second = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y);
      vec2 v = o + vec2(hash21(cell + o + seed), hash21(cell + o + 7.7 + seed)) - f;
      float d = dot(v, v);
      if (d < nearest) {
        second = nearest; toSecond = toNearest;
        nearest = d; id = cell + o; toNearest = v;
      } else if (d < second) { second = d; toSecond = v; }
    }
    float crack = (second - nearest) / max(length(toSecond - toNearest), .12);
    vec2 slope = vec2(hash21(id + 5.) - .5, hash21(id + 9.) - .5);
    return vec3(crack, hash21(id + 3.1), dot(toNearest, slope));
  }

  // Piedras: bultos sueltos con forma propia. Altura y tono.
  vec2 stones(vec2 at, float scale, float amount) {
    vec2 c = at * scale, cell = floor(c), f = fract(c);
    float height = 0., tone = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y), id = cell + o;
      if (hash21(id + 2.3) > amount) continue;
      vec2 v = o + vec2(hash21(id), hash21(id + 4.4)) - f;
      float turn = hash21(id + 1.7) * 6.28, radius = .16 + .26 * hash21(id + 6.1);
      v = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * v;
      v.x *= 1.35;
      v += (noise(at * scale * 5. + id) - .5) * .12;
      float inside = 1. - dot(v, v) / (radius * radius);
      if (inside <= 0.) continue;
      float z = sqrt(inside) * radius * .75;
      if (z > height) { height = z; tone = .35 + .65 * hash21(id + 8.8); }
    }
    return vec2(height / scale, tone);
  }

  void main() {
    vec2 at = ${vec2(TILE.x, TILE.z)} + vUv * ${vec2(TILE.width, TILE.length)};
    vec2 onTrail = (at - ${vec2(TRAIL.x, TRAIL.z)}) / ${vec2(TRAIL.width, TRAIL.length)};
    bool inside = onTrail.x > 0. && onTrail.x < 1. && onTrail.y > 0. && onTrail.y < 1.;
    float foot = inside ? texture2D(feet, onTrail).r : 0.;

    vec3 big = plates(at, 1.05, 0.), small = plates(at, 3.1, 11.);
    float gap = .02 + .05 * noise(at * 1.3 + 4.);
    float deepCrack = 1. - smoothstep(gap * .25, gap, big.x);
    float fineCrack = (1. - smoothstep(.0, .06, small.x)) * smoothstep(.45, .7, noise(at * .8 + 9.));

    float height = (fbm(at * 1.1) - .5) * .12 + big.z * .11 + small.z * .018;
    height += smoothstep(.22, .05, big.x) * .016 + (fbm(at * 7.) - .5) * .035;
    height += (noise(at * 38.) - .5) * .006 + (noise(at * 74.) - .5) * .0045;
    height -= deepCrack * (.075 + .03 * noise(at * 3.)) + fineCrack * .02;

    vec2 stone = stones(at, 5.5, .16);
    vec2 medium = stones(at + 3., 15., .3), gravel = stones(at + 7., 34., .42);
    if (medium.x > stone.x) stone = medium;
    if (gravel.x > stone.x) stone = gravel;
    stone *= (1. - deepCrack * .8) * (1. - smoothstep(-.004, -.03, foot));

    float tone = stone.x > .004 ? 1. + stone.y : big.y * .9;
    gl_FragColor = vec4(height + stone.x, foot, max(deepCrack, fineCrack * .7), tone);
  }`;

/** El suelo se esculpe una sola vez en la tarjeta gráfica: altura, pisada, grieta y tono. */
export function sculptGround(
  renderer: THREE.WebGLRenderer,
  feet: THREE.Texture,
  compact: boolean,
): THREE.WebGLRenderTarget {
  const width = compact ? 896 : 1536;
  const height = Math.round((width * TILE.length) / TILE.width);
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    anisotropy: 8,
  });
  const material = new THREE.ShaderMaterial({
    uniforms: { feet: { value: feet } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: SCULPT,
  });
  const quad = new FullScreenQuad(material);
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  material.dispose();
  quad.dispose();
  return target;
}

const SOIL_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  ${GROUND_GLSL}
  ${NOISE_GLSL}
  ${ATMOSPHERE_GLSL}
  float heightAt(vec2 at) { return groundHeight(at, texture2D(ground, groundUv(at))); }

  vec3 surfaceNormal(vec2 at, float distance_, float closeUp) {
    float e = .007 * (1. + distance_ * .16);
    vec3 n = normalize(vec3(
      heightAt(at - vec2(e, 0.)) - heightAt(at + vec2(e, 0.)),
      2. * e,
      heightAt(at - vec2(0., e)) - heightAt(at + vec2(0., e))
    ));
    vec2 grain = vec2(noise(at * 160.), noise(at * 160. + 7.)) - .5;
    return normalize(n + vec3(grain.x, 0., grain.y) * .35 * closeUp);
  }

  // Sombra propia del relieve: camina hacia el sol y mira si algo lo tapa.
  float selfShadow(vec2 at, float height, float distance_) {
    if (distance_ >= 14.) return 1.;
    float light = 1., jitter = hash21(gl_FragCoord.xy * .37);
    vec2 toSun = normalize(sun.xz);
    float climb = sun.y / length(sun.xz);
    for (int i = 0; i < 18; i++) {
      float k = (float(i) + jitter) / 18., d = .006 + k * k * .75;
      float above = heightAt(at + toSun * d) - (height + d * climb + .001);
      light = min(light, 1. - smoothstep(0., .012 + d * .045, above));
    }
    return light;
  }

  void main() {
    vec2 at = vWorld.xz;
    float distance_ = length(vWorld - cameraPosition), closeUp = 1. - smoothstep(3., 9., distance_);
    vec4 soil = texture2D(ground, groundUv(at));
    float foot = footDepth(at, soil), height = groundHeight(at, soil);
    vec3 n = surfaceNormal(at, distance_, closeUp);
    float light = selfShadow(at, height, distance_);
    float hollow = textureLod(ground, groundUv(at), 5.).r - soil.r - min(foot, 0.) * .8;
    float open = clamp(1. - hollow * 7., .16, 1.15);

    float green = smoothstep(.40, .58, progress - length(at - vec2(0., -2.5)) * .009);
    float wet = smoothstep(-.008, -.035, foot), stone = step(1., soil.a);
    float tone = stone > .5 ? soil.a - 1. : soil.a / .9, stain = fbm(at * 2.3 + 4.);

    vec3 dry = mix(vec3(.20, .125, .078), vec3(.47, .335, .225),
      smoothstep(.2, .8, stain * .6 + tone * .5));
    vec3 color = dry * (.8 + .4 * noise(at * 55.));
    color = mix(color, vec3(.55, .42, .30), smoothstep(.0, .05, height) * .25);
    vec3 rock = mix(vec3(.16, .14, .12), vec3(.46, .41, .35), tone);
    color = mix(color, rock * (.75 + .5 * noise(at * 70.)), stone);
    color = mix(color, vec3(.045, .028, .018), soil.b * .75);
    color = mix(color, color * vec3(.34, .29, .26), wet * .85);
    color = mix(color, vec3(.020, .032, .009) * (.7 + .8 * noise(at * 30.)), green * .95);

    vec3 view = normalize(cameraPosition - vWorld);
    vec3 direct = SUNLIGHT * mix(2.2, 5.2, day) * max(dot(n, sun), 0.) * light;
    vec3 ambient = mix(vec3(.23, .30, .42), vec3(.36, .38, .44), day) * .85 * open;
    vec3 lit = color * (direct + ambient * (.55 + .45 * n.y) + SUNLIGHT * .05 * open);
    float shine = wet * (.05 + .95 * pow(1. - max(dot(n, view), 0.), 4.)) * (1. - green);
    float spark = pow(max(dot(n, normalize(view + sun)), 0.), 90.) * 2.5 * light;
    lit += shine * (skyColor(reflect(-view, n)) * .5 * open + SUNLIGHT * spark);
    gl_FragColor = vec4(throughAir(lit, vWorld), 1.);
  }`;

/** Tierra seca y agrietada, con más detalle cerca de la cámara. */
export function soil(uniforms: FieldUniforms, compact: boolean): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(2, 1, compact ? 150 : 300, compact ? 230 : 440);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const [s, v] = [position.getX(i), position.getY(i) + 0.5];
    position.setXYZ(i, 4.2 * s + 70 * s ** 5, 0, 5.5 - 16 * v - 60 * v ** 6);
  }
  const mesh = new THREE.Mesh(
    geometry,
    fieldMaterial(uniforms, {
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        ${GROUND_GLSL}
        void main() {
          vWorld = position;
          vWorld.y = groundHeight(vWorld.xz, textureLod(ground, groundUv(vWorld.xz), 3.6));
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: SOIL_FRAGMENT,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
