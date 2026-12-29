import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

import { progressIn } from "@/shared/kernel/interpolation";

import {
  BLUR,
  DEVELOP,
  DOWNSAMPLE,
  EXPOSE,
  OCCLUDE,
  PRINT,
  SMOOTH_OCCLUSION,
  SUN_RAYS,
  VERTEX,
} from "./optics.glsl";

/** Tiempo de obturador del cine: 24 cuadros por segundo a 180 grados. */
const SHUTTER_SECONDS = 1 / 48;
/** Si pasó más tiempo entre dos cuadros, la cámara no se movió: cambió de escena o estaba quieta. */
const LONGEST_SWEEP = 0.12;

/** Ajustes de revelado que cada escena mueve a su gusto. */
export interface FinishUniforms {
  readonly focus: THREE.IUniform<number>;
  readonly aperture: THREE.IUniform<number>;
  readonly vignette: THREE.IUniform<number>;
  readonly bloom: THREE.IUniform<number>;
  readonly exposure: THREE.IUniform<number>;
  /** Cuánto se oscurecen los rincones y los contactos entre piezas, entre 0 y 1. */
  readonly occlusion: THREE.IUniform<number>;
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

/**
 * La cámara: exposición en alto rango, rincones oscuros, desenfoque óptico y de movimiento, halo, rayos
 * de sol y revelado de película.
 */
export function createOpticalCamera(
  renderer: THREE.WebGLRenderer,
  { compact, still }: { compact: boolean; still: boolean },
): OpticalCamera {
  const light = { type: THREE.HalfFloatType, depthBuffer: false };
  const exposure = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: compact ? 2 : 4,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const film = new THREE.WebGLRenderTarget(1, 1, light);
  const developed = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const shade = new THREE.WebGLRenderTarget(1, 1, light);
  const corners = new THREE.WebGLRenderTarget(1, 1, light);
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
    film: { value: film.texture },
    tDiffuse: { value: developed.texture },
    shade: { value: shade.texture },
    corners: { value: corners.texture },
    half_: { value: half.texture },
    blurred: { value: soft.texture },
    glow: { value: glow.texture },
    lens: { value: new THREE.Matrix4() },
    before: { value: new THREE.Matrix4() },
    shutter: { value: 0 },
    near: { value: 0.1 },
    far: { value: 400 },
    focus: { value: 8 },
    aperture: { value: 0 },
    occlusion: { value: 0 },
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
  const occlude = pass(OCCLUDE, { SLICES: compact ? "1" : "2", STEPS: compact ? "4" : "6" });
  const smoothOcclusion = pass(SMOOTH_OCCLUSION);
  const downsample = pass(DOWNSAMPLE);
  const blur = pass(BLUR, { STEP: compact ? "2.2" : "1.25" });
  const sunRays = pass(SUN_RAYS);
  const expose = pass(EXPOSE, { SWEEP: compact ? "5" : "9" });
  const develop = pass(DEVELOP);
  // El cambio de escena termina en el color de fondo de la página, no en negro puro.
  const print = pass(PRINT, { PAGE: "vec3(.0431, .0471, .0510)" });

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

  const seen = new THREE.Matrix4();
  const lastSeen = new THREE.Matrix4();
  let lastCamera: THREE.Camera | null = null;
  let lastShot = 0;
  /** Compara la cámara con la del cuadro anterior: de ahí sale cuánto se barre cada punto. */
  function openShutter(camera: THREE.PerspectiveCamera, now: number): void {
    const elapsed = now - lastShot;
    const moving = camera === lastCamera && elapsed > 0 && elapsed < LONGEST_SWEEP;
    seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    uniforms.shutter.value = moving && !still ? SHUTTER_SECONDS / elapsed : 0;
    uniforms.before.value.copy(seen).invert().premultiply(lastSeen);
    lastSeen.copy(seen);
    lastCamera = camera;
    lastShot = now;
  }

  return {
    finish: uniforms,
    target: exposure,
    resize(width, height, pixelRatio) {
      const [w, h] = [Math.round(width * pixelRatio), Math.round(height * pixelRatio)];
      for (const target of [exposure, film, developed]) target.setSize(w, h);
      for (const target of [shade, corners, half, soft, glow]) target.setSize(w >> 1, h >> 1);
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
      uniforms.lens.value.copy(camera.projectionMatrix);
      openShutter(camera, now);
      paint(occlude, shade);
      paint(smoothOcclusion, corners);
      const sharpEverywhere = uniforms.aperture.value <= 0.0001;
      paint(downsample, sharpEverywhere ? soft : half);
      if (!sharpEverywhere) paint(blur, soft);
      paint(sunRays, glow);
      paint(expose, film);
      paint(develop, developed);
      paint(print, null);
    },
  };
}
