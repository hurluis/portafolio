import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

import { progressIn } from "@/shared/kernel/interpolation";

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;

// Desenfoque de lente real: crece con la distancia al plano enfocado.
const DEPTH_GLSL = /* glsl */ `
  uniform sampler2D depthMap;
  uniform float near, far, focus, aperture;
  float metres(vec2 uv) {
    float d = texture2D(depthMap, uv).r;
    return near * far / (far - d * (far - near));
  }
  float circleOfConfusion(float z) {
    return clamp(aperture * (z - focus) / max(z, .001), -1., 1.);
  }`;

const DOWNSAMPLE = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D sharp;
  ${DEPTH_GLSL}
  void main() {
    vec3 color = min(texture2D(sharp, vUv).rgb, vec3(24.));
    gl_FragColor = vec4(color, circleOfConfusion(metres(vUv)));
  }`;

// Un solo recorrido en espiral (Gustafsson): lo cercano desborda sobre lo nítido y lo nítido no
// mancha el fondo.
const BLUR = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D half_;
  uniform vec2 size;
  uniform float blurRadius;
  void main() {
    vec4 center = texture2D(half_, vUv);
    float own = abs(center.a) * blurRadius, r = STEP, front = 0., n = 1., angle = 0.;
    vec3 sum = center.rgb;
    vec2 pixel = 2. / size;
    for (int i = 0; i < 160; i++) {
      if (r >= blurRadius) break;
      angle += 2.39996323;
      vec4 tap = texture2D(half_, vUv + vec2(cos(angle), sin(angle)) * pixel * r);
      float reach = abs(tap.a) * blurRadius;
      if (tap.a > center.a) reach = min(reach, own * 2.);
      float m = smoothstep(r - .7, r + .7, reach);
      sum += mix(sum / n, tap.rgb, m);
      front += m * step(tap.a, center.a - .03) * step(tap.a, 0.);
      n += 1.;
      r += STEP / r;
    }
    gl_FragColor = vec4(sum / n, max(smoothstep(.35, 1.5, own), clamp(front / n * 2.4, 0., 1.)));
  }`;

const SUN_RAYS = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D blurred, depthMap;
  uniform vec3 sun;
  void main() {
    vec3 color = texture2D(blurred, vUv).rgb, rays = vec3(0.);
    if (sun.z > .001) {
      vec2 stride = (sun.xy - vUv) / 28. * .9;
      vec2 at = vUv + stride * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      float fade = 1.;
      for (int i = 0; i < 28; i++) {
        float sky = step(.99999, texture2D(depthMap, at).r);
        rays += min(texture2D(blurred, at).rgb, vec3(6.)) * sky * fade;
        fade *= .955;
        at += stride;
      }
      rays *= sun.z / 28.;
    }
    gl_FragColor = vec4(color + rays * 6., 1.);
  }`;

const DEVELOP = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D sharp, blurred, glow;
  uniform vec2 size;
  uniform vec3 sun;
  uniform float time, vignette, grain, bloom, exposure, filmic, aperture, fade;
  #include <tonemapping_pars_fragment>
  float random(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
  vec3 expose(vec2 uv) {
    vec3 color = texture2D(sharp, uv).rgb;
    if (aperture > .0001) {
      vec4 soft = texture2D(blurred, uv);
      color = mix(color, soft.rgb, soft.a);
    }
    return color;
  }
  void main() {
    vec2 e = vUv - .5;
    vec3 color = expose(vUv);

    // Aberración cromática: solo en las esquinas, como en un lente de verdad.
    float edge = dot(e, e) * .0032;
    color.r = expose(vUv + e * edge).r;
    color.b = expose(vUv - e * edge).b;

    vec3 halo = vec3(0.);
    float turn = random(vUv) * 6.283;
    for (int i = 0; i < 5; i++) {
      float level = 1.5 + float(i);
      vec2 r = vec2(cos(turn + level * 2.4), sin(turn + level * 2.4)) * exp2(level) * 2. / size;
      halo += textureLod(glow, vUv + r, level).rgb + textureLod(glow, vUv - r, level).rgb;
    }
    color = mix(color, halo * .1, bloom + sun.z * .22);

    vec2 q = e * vec2(min(size.x / size.y, 1.7), 1.);
    color *= (1. - vignette * smoothstep(.2, 1.05, length(q))) * exposure;
    color = filmic > .5 ? ACESFilmicToneMapping(color) : NeutralToneMapping(color);
    color = linearToOutputTexel(vec4(color, 1.)).rgb;
    float speck = random(vUv * 1.7) + random(vUv * 2.3 + .7) - 1.;
    color += speck * grain * (1. - .6 * dot(color, vec3(.333)));
    gl_FragColor = vec4(mix(color, PAGE, fade), 1.);
  }`;

/** Ajustes de revelado que cada escena mueve a su gusto. */
export interface FinishUniforms {
  readonly focus: THREE.IUniform<number>;
  readonly aperture: THREE.IUniform<number>;
  readonly vignette: THREE.IUniform<number>;
  readonly bloom: THREE.IUniform<number>;
  readonly exposure: THREE.IUniform<number>;
  /** 1: película (ACES). 0: colores fieles, para capturas de pantalla. */
  readonly filmic: THREE.IUniform<number>;
  readonly fade: THREE.IUniform<number>;
}

export interface Sun {
  readonly direction: THREE.Vector3;
  strength: number;
}

export interface OpticalCamera {
  readonly finish: FinishUniforms;
  /** Destino con el que se compilan los materiales antes de mostrar una escena. */
  readonly target: THREE.WebGLRenderTarget;
  resize(width: number, height: number, pixelRatio: number): void;
  shoot(scene: THREE.Scene, camera: THREE.PerspectiveCamera, now: number, sun?: Sun): void;
}

/** La cámara: exposición en alto rango, desenfoque óptico, halo, rayos de sol y revelado de película. */
export function createOpticalCamera(
  renderer: THREE.WebGLRenderer,
  compact: boolean,
): OpticalCamera {
  const light = { type: THREE.HalfFloatType, depthBuffer: false };
  const exposure = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: compact ? 2 : 4,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const half = new THREE.WebGLRenderTarget(1, 1, light);
  const soft = new THREE.WebGLRenderTarget(1, 1, light);
  const glow = new THREE.WebGLRenderTarget(1, 1, {
    ...light,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });

  const uniforms = {
    sharp: { value: exposure.texture },
    depthMap: { value: exposure.depthTexture },
    half_: { value: half.texture },
    blurred: { value: soft.texture },
    glow: { value: glow.texture },
    near: { value: 0.1 },
    far: { value: 400 },
    focus: { value: 8 },
    aperture: { value: 0 },
    blurRadius: { value: 10 },
    size: { value: new THREE.Vector2(1, 1) },
    time: { value: 0 },
    vignette: { value: 0.3 },
    grain: { value: 0.03 },
    bloom: { value: 0.06 },
    exposure: { value: 1 },
    filmic: { value: 1 },
    fade: { value: 0 },
    sun: { value: new THREE.Vector3(0.5, 0.5, 0) },
    toneMappingExposure: { value: 1 },
  };

  const pass = (fragmentShader: string, defines: Record<string, string> = {}) =>
    new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms,
        defines,
        vertexShader: VERTEX,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
  const downsample = pass(DOWNSAMPLE);
  const blur = pass(BLUR, { STEP: compact ? "2.2" : "1.25" });
  const sunRays = pass(SUN_RAYS);
  // El cambio de escena termina en el color de fondo de la página, no en negro puro.
  const develop = pass(DEVELOP, { PAGE: "vec3(.0431, .0471, .0510)" });

  const paint = (quad: FullScreenQuad, target: THREE.WebGLRenderTarget | null) => {
    renderer.setRenderTarget(target);
    quad.render(renderer);
  };
  const projected = new THREE.Vector3();
  function placeSun(sun: Sun | undefined, camera: THREE.PerspectiveCamera): void {
    if (!sun) {
      uniforms.sun.value.z = 0;
      return;
    }
    projected.copy(sun.direction).multiplyScalar(100).add(camera.position).project(camera);
    const offscreen = Math.max(Math.abs(projected.x), Math.abs(projected.y));
    const strength = projected.z < 1 ? sun.strength * (1 - progressIn(offscreen, 0.9, 1.7)) : 0;
    uniforms.sun.value.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5, strength);
  }

  return {
    finish: uniforms,
    target: exposure,
    resize(width, height, pixelRatio) {
      const [w, h] = [Math.round(width * pixelRatio), Math.round(height * pixelRatio)];
      exposure.setSize(w, h);
      for (const target of [half, soft, glow]) target.setSize(w >> 1, h >> 1);
      uniforms.size.value.set(w, h);
      uniforms.blurRadius.value = Math.max(3, h * 0.5 * (compact ? 0.013 : 0.017));
    },
    shoot(scene, camera, now, sun) {
      uniforms.time.value = now % 10;
      uniforms.near.value = camera.near;
      uniforms.far.value = camera.far;
      placeSun(sun, camera);
      renderer.setRenderTarget(exposure);
      renderer.render(scene, camera);
      const sharpEverywhere = uniforms.aperture.value <= 0.0001;
      paint(downsample, sharpEverywhere ? soft : half);
      if (!sharpEverywhere) paint(blur, soft);
      paint(sunRays, glow);
      paint(develop, null);
    },
  };
}
