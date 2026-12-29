import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import { FJORD_GLSL, WATER_LEVEL } from "./fjord";

/** Dónde termina la pradera y empieza la bajada al agua. */
export const shoreAt = (x: number): number =>
  -15 + 1.5 * Math.sin(x * 0.21 + 1) + 0.8 * Math.sin(x * 0.53);
export const SHORE_GLSL = /* glsl */ `
  float shoreAt(float x) { return -15. + 1.5 * sin(x * .21 + 1.) + .8 * sin(x * .53); }`;

interface Wave {
  readonly turn: number;
  readonly length: number;
  /** Qué tan empinada es la cresta. */
  readonly steep: number;
}
/** Oleaje de fiordo: mar de fondo largo y encima el rizo que levanta la brisa. */
const WAVES: readonly Wave[] = [
  { turn: 1.25, length: 7.4, steep: 0.02 },
  { turn: 1.9, length: 4.3, steep: 0.026 },
  { turn: 0.7, length: 2.6, steep: 0.032 },
  { turn: 1.55, length: 1.6, steep: 0.04 },
  { turn: 2.35, length: 1, steep: 0.046 },
  { turn: 0.95, length: 0.6, steep: 0.05 },
  { turn: 1.75, length: 0.37, steep: 0.054 },
  { turn: 1.3, length: 0.21, steep: 0.05 },
  { turn: 2.05, length: 0.13, steep: 0.045 },
];

/** Pendiente de una suma de olas de Gerstner; las que ya no se alcanzan a ver se borran. */
const GERSTNER_GLSL = /* glsl */ `
  vec3 wave(vec2 dir, float k, float speed, float steep, vec2 at, float distance_) {
    float phase = k * dot(dir, at) - speed * time, tiny = distance_ * k * .0035;
    return vec3(dir * cos(phase), sin(phase)) * steep / (1. + tiny * tiny);
  }
  vec3 waves(vec2 at, float distance_) {
    return ${WAVES.map(({ turn, length, steep }) => {
      const k = (2 * Math.PI) / length;
      const [x, z] = [Math.cos(turn), Math.sin(turn)];
      const speed = Math.sqrt(9.8 * k) * 0.4;
      return `wave(vec2(${x.toFixed(4)}, ${z.toFixed(4)}), ${k.toFixed(4)}, ${speed.toFixed(4)}, ${steep.toFixed(4)}, at, distance_)`;
    }).join("\n      + ")};
  }`;

/**
 * El fiordo: olas de Gerstner, reflejo plano del cielo y las montañas, bajíos claros junto a la orilla y
 * el camino de sol. `near` es lo que no hace falta reflejar.
 */
export function lake(
  uniforms: FieldUniforms,
  compact: boolean,
  near: readonly THREE.Object3D[],
): THREE.Mesh {
  const resolution = compact ? 896 : 1536;
  const water = new Reflector(new THREE.PlaneGeometry(520, 300), {
    textureWidth: resolution,
    textureHeight: resolution / 2,
    clipBias: 0.003,
    multisample: 0,
  });
  const mirror = water.getRenderTarget().texture;
  mirror.generateMipmaps = true;
  mirror.minFilter = THREE.LinearMipmapLinearFilter;
  const plain = water.material as THREE.ShaderMaterial;
  const textureMatrix = plain.uniforms["textureMatrix"]?.value as THREE.Matrix4;
  plain.dispose();

  const material = fieldMaterial(uniforms, {
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vMirror;
      varying vec3 vWorld;
      void main() {
        vMirror = textureMatrix * vec4(position, 1.);
        vWorld = (modelMatrix * vec4(position, 1.)).xyz;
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
      ${FJORD_GLSL}
      void main() {
        vec2 at = vWorld.xz;
        float distance_ = length(vWorld - cameraPosition);
        // La brisa pasa por franjas: unas partes quedan de espejo y otras se rizan.
        float breeze = smoothstep(.36, .64, fbm(at * vec2(.035, .10) + time * .01));
        vec3 slope = waves(at, distance_) * mix(.16, .9, breeze);
        vec3 n = normalize(vec3(-slope.x, 1. - slope.z, -slope.y));
        vec3 view = normalize(cameraPosition - vWorld);

        float facing = max(dot(n, view), 0.), fresnel = .02 + .98 * pow(1. - facing, 5.);
        vec2 spot = vMirror.xy / vMirror.w + n.xz * vec2(.05, .20);
        // El agua quieta estira el reflejo hacia abajo: cinco lecturas en vertical.
        vec3 seen = vec3(0.);
        float stretch = (.0012 + breeze * .009) * (.6 + .4 * noise(at * 9.));
        for (float i = -2.; i <= 2.; i++) seen += textureLod(mirror, spot + vec2(0., i * stretch), breeze * 1.1).rgb * .2;

        vec2 uv = fjordUv(at);
        bool mapped = uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.;
        float depth = mapped ? max(-textureLod(fjord, uv, 1.).b, 0.) : 1.;
        vec3 body = mix(vec3(.030, .150, .140), vec3(.006, .034, .052), smoothstep(.0, .75, depth));
        body *= skyBase(vec3(0., 1., 0.)) * 5. + sunlight * day * .9 * max(sun.y, 0.);
        vec3 color = mix(body, seen, clamp(fresnel * 1.12 + .10, 0., 1.));

        // Camino de sol: miles de crestas que por un instante quedan mirando a la cámara.
        float a = .05 + .05 * breeze, high = max(dot(n, normalize(view + sun)), 0.);
        float lobe = a / max(high * high * (a * a - 1.) + 1., 1e-5);
        float glint = noise(at * vec2(2.4, 5.) + time * 1.3) * noise(at * vec2(4.1, 7.) - time * 1.7);
        color += sunlight * min(lobe * lobe * .020, 7.) * (.12 + 5. * smoothstep(.30, .62, glint)) * day;

        // Espuma donde el agua toca la piedra.
        float foam = smoothstep(.10, .0, depth + (noise(at * 5. + time * .4) - .5) * .09);
        color = mix(color, vec3(.72, .78, .80) * (skyBase(vec3(0., 1., 0.)) * 2.4 + sunlight * day), foam * .55);
        gl_FragColor = vec4(mix(color, throughAir(color, vWorld), .4), 1.);
      }`,
  });
  material.uniforms["mirror"] = { value: mirror };
  material.uniforms["textureMatrix"] = { value: textureMatrix };
  water.material = material;

  // El reflejo solo dibuja lo lejano, porque el pasto no alcanza a verse en el agua, y se refresca un
  // cuadro sí y otro no: con las olas encima no se nota.
  const reflect = water.onBeforeRender.bind(water);
  let fresh = false;
  water.onBeforeRender = (...frame) => {
    fresh = !fresh;
    if (!fresh) return;
    for (const mesh of near) mesh.visible = false;
    reflect(...frame);
    for (const mesh of near) mesh.visible = true;
  };
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_LEVEL, -164);
  water.frustumCulled = false;
  return water;
}
