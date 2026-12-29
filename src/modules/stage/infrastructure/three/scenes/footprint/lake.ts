import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";

const WATER_LEVEL = -0.2;

/** Dónde termina el campo y empieza el agua. */
export const shoreAt = (x: number): number =>
  -13 + 1.5 * Math.sin(x * 0.21 + 1) + 0.8 * Math.sin(x * 0.53);
export const SHORE_GLSL = /* glsl */ `
  float shoreAt(float x) { return -13. + 1.5 * sin(x * .21 + 1.) + .8 * sin(x * .53); }`;

interface Wave {
  readonly turn: number;
  readonly length: number;
  /** Qué tan empinada es la cresta. */
  readonly steep: number;
}
/** Olas de lago: unas pocas largas que mueven la malla y otras cortas que solo cambian el brillo. */
const WAVES: readonly Wave[] = [
  { turn: 1.25, length: 5.2, steep: 0.03 },
  { turn: 1.9, length: 3.1, steep: 0.034 },
  { turn: 0.7, length: 1.9, steep: 0.036 },
  { turn: 1.55, length: 1.13, steep: 0.04 },
  { turn: 2.35, length: 0.71, steep: 0.044 },
  { turn: 0.95, length: 0.43, steep: 0.046 },
  { turn: 1.75, length: 0.27, steep: 0.05 },
];

/** Suma de olas de Gerstner: el agua gira en círculos y por eso las crestas salen afiladas. */
const waves = (count: number): string =>
  WAVES.slice(0, count)
    .map(({ turn, length, steep }) => {
      const k = (2 * Math.PI) / length;
      const speed = Math.sqrt(9.8 * k) * 0.55;
      const [x, z] = [Math.cos(turn), Math.sin(turn)];
      return `wave(vec2(${x.toFixed(4)}, ${z.toFixed(4)}), ${k.toFixed(4)}, ${speed.toFixed(4)}, ${steep.toFixed(4)}, at, shift, slope);`;
    })
    .join("\n    ");
const GERSTNER_GLSL = /* glsl */ `
  void wave(vec2 dir, float k, float speed, float steep, vec2 at, inout vec3 shift, inout vec3 slope) {
    float phase = k * dot(dir, at) - speed * time, c = cos(phase), s = sin(phase);
    shift += vec3(dir.x * c, s, dir.y * c) * steep / k;
    slope += vec3(dir * c, s) * steep;
  }`;

/**
 * El lago: olas de Gerstner, reflejo plano del cielo y las montañas, y el camino de sol sobre el agua.
 * `near` es lo que no hace falta reflejar.
 */
export function lake(
  uniforms: FieldUniforms,
  compact: boolean,
  near: readonly THREE.Object3D[],
): THREE.Mesh {
  const resolution = compact ? 512 : 1024;
  const water = new Reflector(
    new THREE.PlaneGeometry(150, 42, compact ? 150 : 320, compact ? 60 : 130),
    { textureWidth: resolution, textureHeight: resolution / 2, clipBias: 0.003, multisample: 0 },
  );
  const mirror = water.getRenderTarget().texture;
  mirror.generateMipmaps = true;
  mirror.minFilter = THREE.LinearMipmapLinearFilter;
  const plain = water.material as THREE.ShaderMaterial;
  const textureMatrix = plain.uniforms["textureMatrix"]?.value as THREE.Matrix4;
  plain.dispose();

  const material = fieldMaterial(uniforms, {
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      uniform float time;
      varying vec4 vMirror;
      varying vec3 vWorld;
      ${GERSTNER_GLSL}
      void main() {
        vMirror = textureMatrix * vec4(position, 1.);
        vWorld = (modelMatrix * vec4(position, 1.)).xyz;
        vec2 at = vWorld.xz;
        vec3 shift = vec3(0.), slope = vec3(0.);
        ${waves(4)}
        vWorld += shift;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D mirror;
      uniform float time;
      varying vec4 vMirror;
      varying vec3 vWorld;
      ${NOISE_GLSL}
      ${ATMOSPHERE_GLSL}
      ${GERSTNER_GLSL}
      ${SHORE_GLSL}
      void main() {
        vec2 at = vWorld.xz;
        vec3 shift = vec3(0.), slope = vec3(0.);
        ${waves(WAVES.length)}
        float distance_ = length(vWorld - cameraPosition), calm = smoothstep(.30, .62, fbm(at * vec2(.09, .22) + time * .02));
        vec2 ripple = vec2(noise(at * 7. + time * .9), noise(at * 7. - time * .8 + 31.)) - .5;
        slope.xy = (slope.xy * mix(.2, .8, calm) + ripple * .10 * calm) / (1. + distance_ * .03);
        vec3 n = normalize(vec3(-slope.x, 1. - slope.z, -slope.y));
        vec3 view = normalize(cameraPosition - vWorld);

        float facing = max(dot(n, view), 0.), fresnel = .02 + .98 * pow(1. - facing, 5.);
        vec2 spot = vMirror.xy / vMirror.w + n.xz * vec2(.05, .16);
        vec3 seen = textureLod(mirror, spot, calm * 1.4).rgb;
        vec3 deep = mix(vec3(.004, .010, .013), vec3(.020, .040, .036), day);
        vec3 color = mix(deep, seen, clamp(fresnel * 1.3, 0., 1.));

        // Camino de sol: miles de crestas que por un instante quedan mirando a la cámara.
        float a = .045 + .03 * calm, high = max(dot(n, normalize(view + sun)), 0.);
        float lobe = a / max(high * high * (a * a - 1.) + 1., 1e-5);
        float glint = noise(at * vec2(8., 15.) + time * 1.3) * noise(at * vec2(13., 21.) - time * 1.7);
        color += SUNLIGHT * min(lobe * lobe * .022, 7.) * (.12 + 5. * smoothstep(.30, .62, glint)) * day;

        float inside = shoreAt(at.x) - at.y;
        color = mix(vec3(.030, .024, .018) * mix(.4, 1., day), color, smoothstep(.9, 2.2, inside));
        // El reflejo ya trae la bruma de lo que refleja: aquí solo falta la que hay hasta el agua.
        gl_FragColor = vec4(mix(color, throughAir(color, vWorld), .35), 1.);
      }`,
  });
  material.uniforms["mirror"] = { value: mirror };
  material.uniforms["textureMatrix"] = { value: textureMatrix };
  water.material = material;

  // El reflejo solo dibuja lo lejano: el pasto no alcanza a verse en el agua.
  const reflect = water.onBeforeRender.bind(water);
  water.onBeforeRender = (...frame) => {
    for (const mesh of near) mesh.visible = false;
    reflect(...frame);
    for (const mesh of near) mesh.visible = true;
  };
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_LEVEL, -32);
  water.frustumCulled = false;
  return water;
}
