import * as THREE from "three";

import type { Random } from "@/shared/kernel/random";

import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";

// Media gaviota: cuerpo, ala hasta el codo y punta. La otra mitad es su espejo.
const HALF = [
  [0, 0, -0.34, 0, 0, 0.36, 0.09, 0, 0.02],
  [0.05, 0, -0.12, 0.05, 0, 0.13, 0.5, 0, -0.1],
  [0.05, 0, 0.13, 0.52, 0, 0.06, 0.5, 0, -0.1],
  [0.5, 0, -0.1, 0.52, 0, 0.06, 1.05, 0, 0.12],
].flat();
const GULL = [...HALF, ...HALF.map((value, i) => (i % 3 ? value : -value))];

/** Gaviotas que giran sobre el fiordo: planean y a ratos aletean. */
export function gulls(uniforms: FieldUniforms, random: Random, count: number): THREE.Mesh {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(GULL, 3));
  const flights = Array.from({ length: count }, () => {
    const away = 15 + random() * 26;
    const turn = -0.62 + random() * 0.6;
    const center = [Math.sin(turn) * away, 1.4 + random() * away * 0.13, -Math.cos(turn) * away];
    return [...center, 2 + random() * 5];
  });
  geometry.setAttribute(
    "flight",
    new THREE.InstancedBufferAttribute(new Float32Array(flights.flat()), 4),
  );
  geometry.instanceCount = count;
  const mesh = new THREE.Mesh(
    geometry,
    fieldMaterial(
      uniforms,
      {
        vertexShader: /* glsl */ `
          attribute vec4 flight;
          uniform float time;
          varying vec3 vWorld;
          varying float vSpan;
          void main() {
            float seed = fract(flight.x * 7.31), radius = flight.w;
            float turn = (time * (.55 + seed * .25) / radius + seed * 6.283) * (seed > .5 ? 1. : -1.);
            float flap = smoothstep(.1, .7, sin(time * .5 + seed * 30.)) * sin(time * (7. + seed * 2.));
            vec3 at = position;
            float span = abs(at.x);
            vSpan = span;
            at.y += span * (.16 + flap * .42) - span * span * (.12 - flap * .16);
            at.xz *= vec2(1. - abs(flap) * .12, 1.);
            // Se inclina hacia adentro de la curva.
            float way = seed > .5 ? 1. : -1., lean = .38 * way;
            at.xy = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * at.xy;
            float face = -turn + (way > 0. ? 0. : 3.1416);
            at.xz = mat2(cos(face), sin(face), -sin(face), cos(face)) * at.xz;
            vWorld = flight.xyz + vec3(cos(turn) * radius, sin(time * .3 + seed * 9.) * .4, sin(turn) * radius) + at * .30;
            gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vWorld;
          varying float vSpan;
          ${ATMOSPHERE_GLSL}
          void main() {
            vec3 feather = mix(vec3(.82, .84, .86), vec3(.07, .07, .08), smoothstep(.82, .98, vSpan));
            vec3 color = feather * (sunlight * 2.4 * day + skyBase(vec3(0., 1., 0.)) * 1.5);
            gl_FragColor = vec4(fjordAir(color, vWorld, 0.), 1.);
          }`,
      },
      { side: THREE.DoubleSide },
    ),
  );
  mesh.frustumCulled = false;
  return mesh;
}
