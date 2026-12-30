import * as THREE from "three";

import { lerp } from "@/shared/kernel/interpolation";

import { bake } from "../../bake";
import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { CLOUD_GLSL } from "./clouds";
import { fieldMaterial, type FieldUniforms } from "./field";

/** Pedazo de cielo alto que cubre el mapa de los cirros; el viento lo recorre y se repite en espejo. */
const VEIL_SPAN = 10;

// Cirros: hielo muy alto que el viento peina en mechones y remolinos.
const VEIL = /* glsl */ `
  varying vec2 vUv;
  ${NOISE_GLSL}
  // Fibras: cada octava se estira y se tuerce un poco más que la anterior.
  float fibres(vec2 p) {
    float sum = 0., amplitude = .52;
    for (int i = 0; i < 5; i++) {
      sum += amplitude * noise(p * vec2(.8, 3.));
      p = mat2(.96, -.28, .28, .96) * p * 1.95 + (noise(p * .9) - .5) * .5;
      amplitude *= .52;
    }
    return sum;
  }
  void main() {
    vec2 at = (vUv - .5) * ${VEIL_SPAN.toFixed(1)};
    vec2 combed = at + (vec2(fbm(at * .8 + 3.), fbm(at * .8 + 19.)) - .5) * 1.7;
    float veil = smoothstep(.40, .82, fbm(combed * vec2(.8, 1.7) + 7.));
    gl_FragColor = vec4(veil * smoothstep(.30, .80, fibres(combed * 2.4)) * 1.7 + veil * .12);
  }`;

/** Los cirros se peinan una sola vez: después solo hay que leerlos. */
export function cirrus(renderer: THREE.WebGLRenderer, compact: boolean): THREE.WebGLRenderTarget {
  const size = compact ? 1024 : 2048;
  const target = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType,
    format: THREE.RedFormat,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    anisotropy: 8,
  });
  bake(renderer, target, VEIL);
  return target;
}

export function sky(uniforms: FieldUniforms, veil: THREE.Texture): THREE.Mesh {
  const material = fieldMaterial(
    uniforms,
    {
      vertexShader: /* glsl */ `
          varying vec3 vDirection;
          void main() {
            vDirection = position;
            // El cielo viaja con la cámara: por más que se avance, nunca se acerca.
            gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
          }`,
      fragmentShader: /* glsl */ `
          varying vec3 vDirection;
          uniform float time, detail;
          uniform sampler2D veilMap;
          ${ATMOSPHERE_GLSL}
          ${CLOUD_GLSL}
          float lobe(float mu, float g) {
            return (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .0796;
          }
          void main() {
            vec3 dir = normalize(vDirection), color = skyColor(dir);
            float mu = dot(dir, sun);
            float high = smoothstep(.2, .45, sun.y);
            // Filtro polarizador: arriba el azul se hace profundo.
            color *= mix(vec3(1.), vec3(.42, .68, .98), smoothstep(.02, .30, dir.y) * high);
            vec2 at = mat2(.80, -.60, .60, .80) * dir.xz / (dir.y + .24) + vec2(time * .003, 0.);
            float veil = texture2D(veilMap, at / ${VEIL_SPAN.toFixed(1)} + .5, log2(detail)).r;
            veil *= smoothstep(.02, .12, dir.y) * smoothstep(.36, .22, dir.y);
            vec3 ice = sunlight * mix(.9 + 2.4 * pow(max(mu, 0.), 4.), 1.7, high) * mix(.05, 1., day);
            color = mix(color, ice, clamp(veil * mix(.45, .95, high), 0., 1.));

            // El disco se apaga hacia el borde, como el de verdad.
            float disc = smoothstep(.99993, .999955, mu);
            color += vec3(1., .72, .44) * disc * mix(14., 46., smoothstep(.99993, 1., mu)) * day;

            vec4 cloud = cloudsAt(dir);
            float glow = lobe(mu, .72) * .5 + lobe(mu, .25) * .9 + lobe(mu, -.2) * .25;
            vec3 lit = sunlight * vec3(1., .93, .86) * cloud.r * glow * mix(.3, mix(7., 23., high), day);
            lit += skyBase(normalize(vec3(dir.x, .55, dir.z))) * cloud.g * mix(1.15, 2.2, high);
            vec3 air = skyBase(normalize(vec3(dir.x, max(dir.y, .05), dir.z)));
            color = color * cloud.a + mix(air * (1. - cloud.a), lit, cloud.b);
            gl_FragColor = vec4(color, 1.);
          }`,
    },
    { side: THREE.BackSide, depthWrite: false },
  );
  material.uniforms["veilMap"] = { value: veil };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), material);
  // De último: así solo se pinta donde nada lo tapa.
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return mesh;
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
