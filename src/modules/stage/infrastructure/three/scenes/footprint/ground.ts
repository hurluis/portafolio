import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import { SHORE_GLSL } from "./lake";
import { STEP_COUNT, TRAIL } from "./trail";

/** Pedazo de suelo que se esculpe una vez y se repite en espejo. */
const TILE = { x: -4.5, z: -11.5, width: 9, length: 16.5 } as const;

const vec2 = (x: number, y: number): string => `vec2(${x.toFixed(2)}, ${y.toFixed(2)})`;

/** Lee el suelo esculpido: r altura, g pisada, b grieta, a tono de la placa. */
export const GROUND_GLSL = /* glsl */ `
  uniform sampler2D ground;
  uniform float pressed[${STEP_COUNT}], progress;

  // Qué tan hundida va la huella que corresponde a este punto.
  float pressAt(vec2 at) {
    int step_ = at.x > 0.
      ? int(floor((1.1 - at.y) / 2.9 + .5)) * 2
      : int(floor((-.35 - at.y) / 2.9 + .5)) * 2 + 1;
    return step_ >= 0 && step_ < ${STEP_COUNT} ? pressed[step_] : 0.;
  }
  vec2 groundUv(vec2 at) {
    return (at - ${vec2(TILE.x, TILE.z)}) / ${vec2(TILE.width, TILE.length)};
  }
  float footDepth(vec2 at, vec4 soil) {
    if (abs(at.x) > 1.6 || at.y < -8.4 || at.y > 2.4) return 0.;
    return soil.g * pressAt(at);
  }
  // La pradera se ondula al alejarse del camino y sube hacia la derecha.
  float rise(vec2 at) {
    if (at.y > -3.) return 0.;
    float away = smoothstep(-3., -11., at.y);
    return away * (.34 * sin(at.x * .37 + 1.2) * sin(at.x * .13 + at.y * .22) + .08 * max(at.x - 1., 0.) + .03 * max(-6. - at.x, 0.) - .25);
  }
  float reliefHeight(vec2 at, vec4 soil) {
    float foot = footDepth(at, soil);
    return soil.r * mix(1., .3, smoothstep(-.01, -.06, foot)) + foot;
  }
  float groundHeight(vec2 at, vec4 soil) { return rise(at) + reliefHeight(at, soil); }`;

// Piedras: bultos sueltos, por grupos, cada una con su forma. El mismo cálculo talla el relieve, que
// les da sombra, y las dibuja al detalle de cada píxel, que les da un borde limpio.
const STONES_GLSL = /* glsl */ `
  struct Stone { float height, inside, tone; vec3 normal; };
  Stone stonesOf(vec2 at, float scale, float amount) {
    vec2 c = at * scale, cell = floor(c), f = fract(c);
    Stone found = Stone(0., 0., 0., vec3(0., 1., 0.));
    // Ninguna piedra pasa de media celda: solo pueden llegar hasta aquí las cuatro más cercanas.
    vec2 side = step(.5, f) - 1.;
    for (int y = 0; y <= 1; y++) for (int x = 0; x <= 1; x++) {
      vec2 o = side + vec2(x, y), id = cell + o;
      float chance = hash21(id + 2.3);
      if (chance > amount || chance > amount * smoothstep(.36, .74, noise(id * .21 + scale))) continue;
      float turn = hash21(id + 1.7) * 6.28, radius = .15 + .27 * hash21(id + 6.1);
      mat2 spin = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
      vec2 v = spin * (f - o - vec2(hash21(id), hash21(id + 4.4)));
      v *= .82 + .42 * noise(v * 1.5 / radius + id * 3.);
      vec2 wide = radius * vec2(.62 + .3 * hash21(id + 9.1), 1.);
      float inside = 1. - dot(v / wide, v / wide), tall = radius * (.5 + .3 * hash21(id + 5.3));
      float height = sqrt(max(inside, 0.)) * tall;
      if (height <= found.height) continue;
      vec2 lean = (v / (wide * wide)) * spin;
      found = Stone(height, inside, hash21(id + 8.8), vec3(lean.x, sqrt(inside) / tall, lean.y));
    }
    found.height /= scale;
    return found;
  }
  Stone stonesAt(vec2 at) {
    Stone big = stonesOf(at, 5.5, .42), small = stonesOf(at + 3., 14., .62);
    if (small.height > big.height) return small;
    return big;
  }`;

const SCULPT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D feet;
  ${NOISE_GLSL}
  ${STONES_GLSL}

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
    // El labio de cada placa se levanta distinto: unas veces nada, otras bastante.
    height += smoothstep(.22, .05, big.x) * .026 * smoothstep(.35, .8, noise(at * 1.9 + 21.));
    height += (fbm(at * 7.) - .5) * .024 + (noise(at * 38.) - .5) * .005;
    height -= deepCrack * (.075 + .03 * noise(at * 3.)) + fineCrack * .02;

    height += stonesAt(at).height * (1. - deepCrack) * (1. - smoothstep(-.004, -.03, foot));
    gl_FragColor = vec4(height, foot, max(deepCrack, fineCrack * .7), big.y);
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
  uniform sampler2D turfSkin;
  uniform float time;
  ${GROUND_GLSL}
  ${NOISE_GLSL}
  ${STONES_GLSL}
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

  // Sombra propia del relieve: camina hacia el sol y mira si algo lo tapa. Los pasos cambian de sitio en
  // cada cuadro, y al juntarlos la sombra sale lisa.
  float selfShadow(vec2 at, float height, float distance_) {
    if (distance_ >= 14.) return 1.;
    float light = 1., jitter = hash21(gl_FragCoord.xy * .37 + fract(time * 7.3));
    vec2 toSun = normalize(sun.xz);
    // La loma cabe en una pendiente; lo que hace sombra es el relieve chico.
    float climb = sun.y / length(sun.xz) - (rise(at + toSun * .3) - rise(at)) / .3;
    float level = max(log2(distance_ * .12), 0.);
    for (int i = 0; i < 9; i++) {
      float k = (float(i) + jitter) / 9., d = .006 + k * k * .75;
      vec2 there = at + toSun * d;
      float above = reliefHeight(there, textureLod(ground, groundUv(there), level)) - (height + d * climb + .001);
      light = min(light, 1. - smoothstep(0., .016 + d * .075, above));
    }
    return light;
  }

  void main() {
    vec2 at = vWorld.xz;
    float distance_ = length(vWorld - cameraPosition), closeUp = 1. - smoothstep(3., 9., distance_);
    vec4 soil = texture2D(ground, groundUv(at));
    float foot = footDepth(at, soil), height = groundHeight(at, soil);
    vec3 n = surfaceNormal(at, distance_, closeUp);

    float green = smoothstep(.40, .58, progress - length(at - vec2(0., -2.5)) * .009);
    // Debajo del pasto crecido, y de lejos, las piedras no se ven: ahí ni se calculan.
    Stone rock = Stone(0., 0., 0., vec3(0., 1., 0.));
    if (green < 1. && distance_ < 12.) rock = stonesAt(at);
    float stone = smoothstep(0., .07 * distance_, rock.inside) * (1. - soil.b);
    stone *= (1. - smoothstep(-.004, -.03, foot)) * (1. - smoothstep(7., 12., distance_)) * (1. - green);
    vec2 chips = vec2(noise(at * 46.), noise(at * 46. + 9.)) + vec2(noise(at * 130.), noise(at * 130. + 5.)) * .6 - .8;
    n = normalize(mix(n, normalize(normalize(rock.normal) + vec3(chips.x, 0., chips.y) * .55), stone));
    float light = selfShadow(at, height - rise(at) + stone * .006, distance_);
    float hollow = textureLod(ground, groundUv(at), 5.).r - soil.r - min(foot, 0.) * .8;
    float open = clamp(1. - hollow * 7., .16, 1.15);

    float wet = smoothstep(-.008, -.035, foot);
    float tone = soil.a, stain = fbm(at * 2.3 + 4.);

    vec3 dry = mix(vec3(.20, .125, .078), vec3(.47, .335, .225),
      smoothstep(.2, .8, stain * .6 + tone * .5));
    vec3 color = dry * (.8 + .4 * noise(at * 55.));
    color = mix(color, vec3(.55, .42, .30), smoothstep(.0, .05, height) * .25);
    vec3 mineral = mix(vec3(.21, .165, .125), vec3(.45, .38, .30), rock.tone);
    color = mix(color, mineral * (.7 + .6 * noise(at * 70.)), stone);
    color = mix(color, vec3(.045, .028, .018), soil.b * .75);
    color = mix(color, color * vec3(.34, .29, .26), wet * .85);
    // Entre el pasto alto queda un tapete de musgo y brotes, con su propio relieve.
    vec4 moss = texture2D(turfSkin, at * .42), sprouts = texture2D(turfSkin, at * 1.3 + .4);
    vec3 lawn = mix(vec3(.024, .046, .008), vec3(.078, .128, .016), moss.a * .55 + sprouts.b * .45);
    lawn = mix(lawn * (.35 + 1.3 * sprouts.b * moss.b * 2.), vec3(.070, .140, .014), smoothstep(7., 17., distance_));
    color = mix(color, lawn, green * .95);
    vec2 tufts = (moss.rg - .5) * 1.1 + (sprouts.rg - .5) * 1.5;
    n = normalize(n + vec3(tufts.x, 0., tufts.y) * green * (1. - smoothstep(6., 14., distance_)));

    vec3 view = normalize(cameraPosition - vWorld);
    vec3 direct = sunlight * mix(2.2, 5.2, day) * max(dot(n, sun), 0.) * light;
    vec3 ambient = mix(vec3(.29, .31, .36), vec3(.36, .39, .46), day) * .85 * open;
    vec3 lit = color * (direct + ambient * (.55 + .45 * n.y) + sunlight * .05 * open);
    float shine = wet * (.05 + .95 * pow(1. - max(dot(n, view), 0.), 4.)) * (1. - green);
    float spark = pow(max(dot(n, normalize(view + sun)), 0.), 90.) * 2.5 * light;
    lit += shine * (skyColor(reflect(-view, n)) * .5 * open + sunlight * spark);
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
        ${SHORE_GLSL}
        void main() {
          vWorld = position;
          vWorld.y = groundHeight(vWorld.xz, textureLod(ground, groundUv(vWorld.xz), 3.6));
          vWorld.y -= smoothstep(0., 9., shoreAt(vWorld.x) - vWorld.z) * 8.;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: SOIL_FRAGMENT,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
