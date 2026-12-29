import * as THREE from "three";

import { seededRandom } from "@/shared/kernel/random";

import { dustCloud } from "./dust";
import { addDomeLights, studioEnvironment } from "./lighting";
import { NOISE_GLSL } from "./noise.glsl";
import { polishedFloor, type FloorOptions } from "./polished-floor";
import type { SceneContext } from "./scene-view";

// El aire del estudio: oscuro arriba y con un resplandor bajo del lado de donde viene la luz.
const AIR_GLSL = /* glsl */ `
  uniform vec3 airTint, airFrom;
  vec3 airColor(vec3 dir) {
    float toward = dot(normalize(dir.xz + 1e-4), airFrom.xz) * .5 + .5;
    float low = exp(-pow(abs(dir.y) / .32, 1.5));
    return vec3(.0016, .0017, .0020) + airTint * pow(toward, 3.5) * low;
  }`;

export interface StudioOptions {
  readonly environment: Parameters<typeof studioEnvironment>[1] & { readonly intensity: number };
  readonly floor: Omit<FloorOptions, "width" | "depth">;
  readonly lights: Omit<Parameters<typeof addDomeLights>[1], "compact">;
  /** Resplandor del fondo: su color y de qué lado sale. */
  readonly air: {
    readonly color: string;
    readonly power: number;
    readonly from: readonly [number, number];
  };
  /** El haz que cae sobre el objeto: dónde pega, qué tan alto nace y qué tan ancho llega. */
  readonly beam: {
    readonly at: readonly [x: number, y: number, z: number];
    readonly height: number;
    readonly radius: number;
    readonly power: number;
  };
}

/** Haz de luz que se ve por el polvo del aire: más denso arriba, deshecho abajo. */
function lightBeam(
  { at, height, radius, power }: StudioOptions["beam"],
  color: THREE.Color,
  clock: THREE.IUniform<number>,
): THREE.Mesh {
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius, height, 64, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { time: clock, tint: { value: color.clone().multiplyScalar(power) } },
      vertexShader: /* glsl */ `
        varying vec3 vWorld, vNormal_;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vWorld = (modelMatrix * vec4(position, 1.)).xyz;
          vNormal_ = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float time;
        uniform vec3 tint;
        varying vec3 vWorld, vNormal_;
        varying vec2 vUv;
        ${NOISE_GLSL}
        void main() {
          vec3 view = normalize(cameraPosition - vWorld);
          float core = pow(abs(dot(normalize(vNormal_.xz), normalize(view.xz))), 3.);
          float smoke = fbm(vWorld.xy * .55 + vec2(time * .05, -time * .03) + vWorld.z * .4);
          float along = smoothstep(.02, .55, vUv.y) * smoothstep(1., .8, vUv.y);
          gl_FragColor = vec4(tint * core * along * (.35 + 1.1 * smoke), 1.);
        }`,
    }),
  );
  beam.position.set(at[0], at[1] + height / 2, at[2]);
  beam.frustumCulled = false;
  return beam;
}

/**
 * Un estudio de fotografía a oscuras: cajas de luz que se reflejan en el objeto, piso de hormigón
 * pulido, un fondo con aire y el haz de una luz alta. Devuelve el reloj del polvo.
 */
export function addStudio(context: SceneContext, options: StudioOptions): THREE.IUniform<number> {
  const { scene, renderer, finish, compact } = context;
  const { environment, floor, lights, air, beam } = options;
  scene.environment = studioEnvironment(renderer, environment);
  scene.environmentIntensity = environment.intensity;

  const color = new THREE.Color(air.color);
  const airUniforms = {
    airTint: { value: color.clone().multiplyScalar(air.power) },
    airFrom: { value: new THREE.Vector3(air.from[0], 0, air.from[1]).normalize() },
  };
  const backdrop = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: airUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        void main() {
          vWorld = (modelMatrix * vec4(position, 1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld;
        ${AIR_GLSL}
        void main() { gl_FragColor = vec4(airColor(normalize(vWorld - cameraPosition)), 1.); }`,
    }),
  );
  backdrop.renderOrder = -1;

  const random = seededRandom(31);
  const reach = floor.pool.reach;
  const dust = dustCloud({
    finish,
    count: compact ? 90 : 420,
    place: () => [
      beam.at[0] + (random() - 0.5) * reach * 1.5,
      random() ** 1.4 * beam.height * 0.75,
      beam.at[2] + (random() - 0.5) * reach * 1.5,
    ],
    drift: 0.35,
    size: 0.011,
    power: 0.5,
  });
  scene.add(
    backdrop,
    polishedFloor(
      renderer,
      compact,
      { width: 150, depth: 150, ...floor },
      { air: AIR_GLSL, airUniforms },
    ),
    lightBeam(beam, color, dust.clock),
    dust.points,
  );
  addDomeLights(scene, { compact, ...lights });
  return dust.clock;
}
