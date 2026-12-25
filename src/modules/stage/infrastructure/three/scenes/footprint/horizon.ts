import * as THREE from "three";

import { clamp, lerp, progressIn } from "@/shared/kernel/interpolation";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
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
          void main() {
            vec3 dir = normalize(vDirection);
            vec3 color = skyColor(dir);
            vec2 at = dir.xz / (dir.y + .12);
            float toSun = pow(max(dot(dir, sun), 0.), 4.), light = mix(.35, 1., day);

            float high = smoothstep(.46, .86, fbm(at * vec2(.55, 1.5) + vec2(time * .004, 3.)));
            high *= smoothstep(.03, .2, dir.y);
            float bank = smoothstep(.5, .78, fbm(at * vec2(.22, .9) + 11.));
            bank *= smoothstep(.015, .06, dir.y) * smoothstep(.34, .1, dir.y);
            vec3 highColor = mix(vec3(.11, .12, .17), vec3(.95, .50, .30), toSun);
            vec3 bankColor = mix(vec3(.05, .06, .09), vec3(.75, .33, .18), toSun);
            color = mix(color, highColor * light, high * .42);
            color = mix(color, bankColor * light, bank * .65);

            color += SUNLIGHT * smoothstep(.99986, .99993, dot(dir, sun)) * 26. * day;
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
        ${NOISE_GLSL}
        ${ATMOSPHERE_GLSL}
        void main() {
          vec2 at = vWorld.xz * 1.1;
          vec3 bumps = vec3(noise(at), noise(at + 9.), noise(at + 5.)) - .5;
          vec3 n = normalize(vNormal_ + bumps * .7);
          float forest = fbm(vWorld.xz * .5);
          vec3 color = mix(vec3(.010, .028, .017), vec3(.055, .085, .032), forest * n.y);
          color *= SUNLIGHT * 6. * max(dot(n, sun) + .12, 0.) * day
            + vec3(.24, .32, .45) * (.5 + .5 * n.y);

          vec3 dir = vWorld - cameraPosition;
          float distance_ = length(dir);
          dir /= distance_;
          vec3 air = skyBase(normalize(vec3(dir.x, .035, dir.z)));
          float mist = 1. - exp(-(distance_ - 20.) * .0072);
          float low = vWorld.y + (fbm(vWorld.xz * .06) - .5) * 6.;
          mist = max(mist, (1. - smoothstep(-1.5, 6.5, low)) * .9);
          gl_FragColor = vec4(mix(color, air * vec3(.72, .82, .88), mist), 1.);
        }`,
    }),
  );
}
