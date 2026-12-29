import * as THREE from "three";

import { clamp, lerp, progressIn } from "@/shared/kernel/interpolation";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { CLOUD_GLSL } from "./clouds";
import { fieldMaterial, type FieldUniforms } from "./field";

export function sky(uniforms: FieldUniforms): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(300, 48, 24),
    fieldMaterial(
      uniforms,
      {
        vertexShader: /* glsl */ `
          varying vec3 vDirection;
          void main() {
            vDirection = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vDirection;
          uniform float time;
          ${NOISE_GLSL}
          ${ATMOSPHERE_GLSL}
          ${CLOUD_GLSL}
          float lobe(float mu, float g) {
            return (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .0796;
          }
          void main() {
            vec3 dir = normalize(vDirection), color = skyColor(dir);
            float mu = dot(dir, sun);
            // Velos altos de hielo, por encima de las nubes con volumen.
            vec2 at = dir.xz / (dir.y + .12);
            float veil = smoothstep(.44, .86, fbm(at * vec2(.5, 1.7) + vec2(time * .003, 3.)));
            veil *= smoothstep(.04, .22, dir.y);
            color += mix(vec3(.10, .09, .12), vec3(.95, .46, .24), pow(max(mu, 0.), 5.)) * veil * .30 * mix(.12, 1., day);

            // El disco se apaga hacia el borde, como el de verdad.
            float disc = smoothstep(.99993, .999955, mu);
            color += vec3(1., .72, .44) * disc * mix(14., 46., smoothstep(.99993, 1., mu)) * day;

            vec4 cloud = cloudsAt(dir);
            float glow = lobe(mu, .72) * .5 + lobe(mu, .25) * .9 + lobe(mu, -.2) * .25;
            vec3 lit = SUNLIGHT * vec3(1., .93, .86) * cloud.r * glow * mix(.3, 7., day);
            lit += skyBase(normalize(vec3(dir.x, .55, dir.z))) * cloud.g * 1.15;
            vec3 air = skyBase(normalize(vec3(dir.x, max(dir.y, .05), dir.z)));
            color = color * cloud.a + mix(air * (1. - cloud.a), lit, cloud.b);
            gl_FragColor = vec4(color, 1.);
          }`,
      },
      { side: THREE.BackSide, depthWrite: false },
    ),
  );
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const hash = (x: number, y: number): number => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Ruido de valor, igual al de los sombreadores pero en el procesador. */
export function valueNoise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [smooth(x - i), smooth(y - j)];
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}

/** Relieve con crestas, para que el fondo tenga laderas y no una silueta plana. */
function ridges(startX: number, startY: number): number {
  let [x, y, sum, amplitude, previous] = [startX, startY, 0, 0.5, 1];
  for (let octave = 0; octave < 6; octave++) {
    const crest = 1 - Math.abs(valueNoise(x, y) * 2 - 1);
    const height = crest * crest * previous;
    previous = clamp(height * 1.8);
    sum += height * amplitude;
    amplitude *= 0.5;
    [x, y] = [x * 1.62 + y * 1.17, y * 1.62 - x * 1.17];
  }
  return sum;
}

export function mountains(uniforms: FieldUniforms, compact: boolean): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(330, 150, compact ? 200 : 380, compact ? 70 : 150)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -112);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const distance = progressIn(-z, 34, 150);
    const valley = 1 - 0.5 * Math.exp(-(((x - 0.3 * z) / 26) ** 2));
    const height =
      ridges(x * 0.021 + 3.7, z * 0.021) * (9 + distance * 26) * valley +
      valueNoise(x * 0.05, z * 0.05) * 3 +
      distance * 5;
    position.setY(i, -1.5 + progressIn(-z, 36, 60) * height);
  }
  geometry.computeVertexNormals();

  return new THREE.Mesh(
    geometry,
    fieldMaterial(uniforms, {
      vertexShader: /* glsl */ `
        varying vec3 vWorld, vNormal_;
        void main() {
          vWorld = position;
          vNormal_ = normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld, vNormal_;
        uniform float time;
        ${NOISE_GLSL}
        ${ATMOSPHERE_GLSL}
        // Relieve que la malla no alcanza a tener: quebradas, copas de árboles y rocas.
        float relief(vec2 p) {
          float crest = 1. - abs(noise(p * .23) * 2. - 1.);
          return crest * crest * 1.7 + fbm(p * .62) * 1.3 + noise(p * 3.1) * .22 + noise(p * 7.3) * .11;
        }
        void main() {
          vec2 at = vWorld.xz + vWorld.y * vec2(.31, .47);
          vec3 dir = vWorld - cameraPosition;
          float distance_ = length(dir), e = .10 + distance_ * .0012, here = relief(at);
          dir /= distance_;
          vec2 slope = vec2(here - relief(at + vec2(e, 0.)), here - relief(at + vec2(0., e))) / e;
          vec3 n = normalize(normalize(vNormal_) + vec3(slope.x, 0., slope.y) * .55);

          float bare = smoothstep(.55, .30, n.y + (noise(at * .4) - .5) * .3);
          vec3 forest = mix(vec3(.007, .017, .010), vec3(.036, .058, .022), noise(at * 3.1) * n.y);
          vec3 color = mix(forest, vec3(.085, .075, .066), bare * .7);
          float open = clamp(.35 + here * .28, .25, 1.);
          float edge = pow(1. - max(dot(n, -dir), 0.), 4.) * pow(max(dot(dir, sun), 0.), 6.);
          color *= SUNLIGHT * 5. * max(dot(n, sun), 0.) * day * open
            + skyBase(normalize(n + vec3(0., .6, 0.))) * 2.2 * open;
          color += SUNLIGHT * edge * .16 * day;

          // Perspectiva aérea: el aire tapa primero lo lejano y se asienta en los valles.
          vec3 air = skyBase(normalize(vec3(dir.x, max(dir.y, .02) + .30, dir.z)));
          air += SUNLIGHT * pow(max(dot(dir, sun), 0.), 14.) * .30 * day;
          float mist = 1. - exp(-max(distance_ - 24., 0.) * .0050);
          float low = vWorld.y + (fbm(vWorld.xz * .07 + time * vec2(.02, .01)) - .5) * 5.;
          mist = max(mist, exp(-max(low, 0.) * .42) * .72 * smoothstep(38., 62., distance_));
          gl_FragColor = vec4(mix(color, air * vec3(.80, .86, .90), mist), 1.);
        }`,
    }),
  );
}
