import * as THREE from "three";

import type { FinishUniforms } from "./optical-camera";

/**
 * Polvo suspendido en la luz. Todo el movimiento ocurre en la tarjeta gráfica: cada mota sigue un
 * remolino sin fuentes ni sumideros, y las que están fuera de foco se abren como en un lente.
 */
export function dustCloud(options: {
  finish: FinishUniforms;
  count: number;
  place: () => readonly [x: number, y: number, z: number];
  color?: readonly [number, number, number];
  drift?: number;
  size?: number;
  power?: number;
}): { points: THREE.Points; clock: THREE.IUniform<number> } {
  const { finish, count, place, color = [1, 0.86, 0.68] } = options;
  const { drift = 1, size = 1, power = 1 } = options;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) positions.set(place(), i * 3);
  const clock: THREE.IUniform<number> = { value: 0 };
  const points = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(positions, 3)),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        time: clock,
        focus: finish.focus,
        aperture: finish.aperture,
        tint: { value: new THREE.Vector3(...color).multiplyScalar(power) },
        drift: { value: drift },
        size: { value: size },
        screen: { value: 900 },
      },
      vertexShader: /* glsl */ `
        uniform float time, drift, size, focus, aperture, screen;
        varying float vAlpha, vOpen;
        vec3 swirl(vec3 p) {
          return vec3(sin(p.z) + cos(p.y), sin(p.x) + cos(p.z), sin(p.y) + cos(p.x));
        }
        void main() {
          float seed = fract(position.x * 7.13 + position.y * 3.71 + position.z * 1.37);
          vec3 at = position / (drift * 2.4);
          vec3 path = swirl(at + time * .055) + .45 * swirl(at * 2.3 - time * .09 + seed * 6.);
          vec4 view = modelViewMatrix * vec4(position + path * drift * .7, 1.);
          float away = max(-view.z, .01);

          float grain = size * (.35 + seed * seed) * projectionMatrix[1][1] * screen * .5 / away;
          vOpen = abs(aperture * (away - focus) / away) * screen * .02;
          float drawn = clamp(grain + vOpen, 1.4, 46.);
          float faint = min(1., pow((grain + 1.) / drawn, 1.55));
          float twinkle = .55 + .45 * sin(time * (.4 + seed) + seed * 40.);
          vAlpha = faint * twinkle * smoothstep(.05, .3, away / max(focus, .01));
          gl_PointSize = drawn;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 tint;
        varying float vAlpha, vOpen;
        void main() {
          float r = length(gl_PointCoord - .5) * 2.;
          float speck = mix(exp(-r * r * 5.), smoothstep(1., .82, r) * (.7 + .3 * r), smoothstep(2., 9., vOpen));
          gl_FragColor = vec4(tint * speck * vAlpha, 1.);
        }`,
    }),
  );
  const { uniforms } = points.material as THREE.ShaderMaterial;
  points.onBeforeRender = (renderer) => {
    if (uniforms["screen"]) uniforms["screen"].value = renderer.domElement.height;
  };
  points.frustumCulled = false;
  return { points, clock };
}
