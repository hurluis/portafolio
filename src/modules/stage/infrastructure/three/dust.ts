import * as THREE from "three";

/** Polvo suspendido en la luz. */
export function dustCloud(options: {
  count: number;
  place: () => readonly [x: number, y: number, z: number];
  color?: readonly [number, number, number];
  drift?: number;
  size?: number;
}): { points: THREE.Points; clock: THREE.IUniform<number> } {
  const { count, place, color = [1, 0.86, 0.68], drift = 1, size = 95 } = options;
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
        tint: { value: new THREE.Vector3(...color) },
        drift: { value: drift },
        size: { value: size },
      },
      vertexShader: /* glsl */ `
        uniform float time, drift, size;
        varying float vAlpha;
        void main() {
          vec3 at = position;
          at.x += sin(time * .13 + position.z) * 1.6 * drift;
          at.y += sin(time * .17 + position.x * 2.) * 1.1 * drift;
          vec4 view = modelViewMatrix * vec4(at, 1.);
          vAlpha = smoothstep(1., 8., -view.z) * (.5 + .5 * sin(time * .7 + position.x * 9.));
          gl_PointSize = clamp(size / -view.z, 1.5, 9.);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 tint;
        varying float vAlpha;
        void main() {
          float speck = smoothstep(.5, .1, length(gl_PointCoord - .5));
          gl_FragColor = vec4(tint * speck * vAlpha * .22, 1.);
        }`,
    }),
  );
  points.frustumCulled = false;
  return { points, clock };
}
