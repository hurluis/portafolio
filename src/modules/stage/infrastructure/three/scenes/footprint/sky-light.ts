import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

const FULL_SCREEN = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

// Dispersión en el aire (Rayleigh, Mie y ozono), en kilómetros: el rayo cruza la atmósfera y en cada
// tramo suma la luz del sol que llega y se desvía hacia la cámara.
const SCATTER = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 sun;
  uniform float climb, ember;
  const float EARTH = 6360., EDGE = 6460., PI = 3.14159265;
  const vec3 RAYLEIGH = vec3(5.802, 13.558, 33.1) * 1e-3, OZONE = vec3(.650, 1.881, .085) * 1e-3;
  const float MIE = 6.5e-3;

  float exitAt(vec3 from, vec3 dir) {
    float b = dot(from, dir);
    return -b + sqrt(max(b * b - dot(from, from) + EDGE * EDGE, 0.));
  }
  vec3 airAt(float height) {
    return vec3(exp(-height / 8.), exp(-height / 1.2), max(0., 1. - abs(height - 25.) / 15.));
  }
  vec3 lost(vec3 air) { return RAYLEIGH * air.x + MIE * 1.11 * air.y + OZONE * air.z; }
  vec3 sunThrough(vec3 at, vec3 toSun) {
    float b = dot(at, toSun), under = EARTH - sqrt(max(dot(at, at) - b * b, 0.));
    float open = b > 0. ? 1. : smoothstep(6., -10., under);
    float stride = exitAt(at, toSun) / 10.;
    vec3 depth = vec3(0.);
    for (int i = 0; i < 10; i++)
      depth += lost(airAt(length(at + toSun * stride * (float(i) + .5)) - EARTH)) * stride;
    return exp(-depth) * open;
  }
  void main() {
    float turn = vUv.x * vUv.x * PI, up = vUv.y * vUv.y * 1.05 - .05;
    float flat_ = sqrt(1. - up * up);
    vec3 dir = vec3(sin(turn) * flat_, max(up, .004), cos(turn) * flat_);
    vec3 seen = normalize(vec3(0., sun.y, length(sun.xz)));
    vec3 toSun = vec3(0., climb, sqrt(1. - climb * climb));
    float mu = dot(normalize(dir), seen), g = .76;
    float rayleigh = 3. / (16. * PI) * (1. + mu * mu);
    float mie = 3. / (8. * PI) * (1. - g * g) * (1. + mu * mu)
      / ((2. + g * g) * pow(1. + g * g - 2. * g * mu, 1.5));

    vec3 from = vec3(0., EARTH + .4, 0.), through = vec3(1.), light = vec3(0.);
    float end = min(exitAt(from, dir), 420.), before = 0.;
    for (int i = 0; i < 36; i++) {
      float at_ = float(i + 1) / 36., next = end * at_ * at_, stride = next - before;
      vec3 at = from + dir * (before + stride * .5);
      before = next;
      vec3 air = airAt(length(at) - EARTH), sunny = sunThrough(at, toSun);
      vec3 stays = exp(-lost(air) * stride);
      // Lo que rebota más de una vez llega de todos lados: se aproxima como luz pareja.
      vec3 bounced = (RAYLEIGH * air.x + MIE * air.y) * (sunny + .035) * .055;
      light += through * stride * (sunny * (RAYLEIGH * air.x * rayleigh + MIE * air.y * mie) + bounced);
      through *= stays;
    }
    // Al amanecer, lejos del sol, el aire húmedo del mar lo vuelve todo verde azulado.
    float teal = smoothstep(.0, .10, climb) * smoothstep(.36, .16, climb) * smoothstep(1., .45, mu);
    light *= mix(vec3(1.), vec3(.50, 1.02, .98), teal * (1. - ember));
    // Al caer la tarde el polvo del aire tiñe el horizonte de rojo, y arriba queda un malva apagado.
    vec3 dusk = mix(vec3(2.05, .72, .40), vec3(1.62, .84, .64), smoothstep(.02, .42, up));
    light *= mix(vec3(1.), dusk, ember);
    gl_FragColor = vec4(light * 11. + vec3(.0045, .0075, .0150), 1.);
  }`;

export interface SkyLight {
  readonly map: THREE.Texture;
  /**
   * Vuelve a calcular el cielo si el sol cambió de altura (el seno; bajo cero es de noche). `ember` es
   * cuánto se enciende de rojo.
   */
  update(climb: number, ember: number): void;
  dispose(): void;
}

/** El color del cielo para cada dirección, calculado en la tarjeta gráfica solo cuando cambia. */
export function skyLight(renderer: THREE.WebGLRenderer, sun: THREE.Vector3): SkyLight {
  const target = new THREE.WebGLRenderTarget(192, 128, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  const climb = { value: Number.NaN };
  const ember = { value: 0 };
  const quad = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { sun: { value: sun }, climb, ember },
      vertexShader: FULL_SCREEN,
      fragmentShader: SCATTER,
    }),
  );
  return {
    map: target.texture,
    update(height, red) {
      if (Math.abs(height - climb.value) + Math.abs(red - ember.value) < 0.0004) return;
      climb.value = height;
      ember.value = red;
      renderer.setRenderTarget(target);
      quad.render(renderer);
    },
    dispose() {
      target.dispose();
      (quad.material as THREE.Material).dispose();
      quad.dispose();
    },
  };
}
