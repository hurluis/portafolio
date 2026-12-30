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
  STEADY,
  SUN_RAYS,
  VERTEX,
} from "./optics.glsl";

/** Tiempo de obturador del cine: 24 cuadros por segundo a 180 grados. */
const SHUTTER_SECONDS = 1 / 48;
/** Obturador corto para un vuelo largo: se siente el movimiento y las cosas se siguen viendo nítidas. */
const CRISP_SHUTTER_SECONDS = 1 / 500;
/** Cuántos corrimientos distintos, menores que un píxel, se reparten entre cuadros. */
const JITTERS = 32;
/** Al juntar cuadros no hace falta dibujar todos los puntos: los demás los ponen los cuadros anteriores. */
const GATHERED_SHARE = 0.85;
/** Si pasó más tiempo entre dos cuadros, la cámara no se movió: cambió de escena o estaba quieta. */
const LONGEST_SWEEP = 0.12;

/** Secuencia de Halton: números bien repartidos entre 0 y 1, sin huecos ni montones. */
function halton(index: number, base: number): number {
  let sum = 0;
  for (let left = index, part = 1 / base; left > 0; left = Math.floor(left / base), part /= base)
    sum += (left % base) * part;
  return sum;
}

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
  /** Etalonaje de atardecer: sombras rojizas, luces doradas y verdes tostados. */
  readonly warmth: THREE.IUniform<number>;
  /**
   * 1: junta varios cuadros en uno. La imagen sale más nítida que lo que se dibuja, los bordes no
   * titilan y aguanta el movimiento. Es para paisajes con mucho detalle fino.
   */
  readonly steady: THREE.IUniform<number>;
  /** Cuánto más fino hay que leer las texturas para que ese detalle aparezca. Lo pone la cámara. */
  readonly detail: THREE.IUniform<number>;
  readonly fade: THREE.IUniform<number>;
}

export interface Sun {
  readonly direction: THREE.Vector3;
  strength: number;
}

export interface OpticalCamera {
  readonly finish: FinishUniforms;
  /** Compila los materiales de una escena y la dibuja en chiquito, para que no entre a tirones. */
  rehearse(scene: THREE.Scene, camera: THREE.Camera, steady: boolean): Promise<void>;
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
  /** Los bordes también salen de juntar cuadros: suavizarlos dos veces es trabajo perdido. */
  const samplesFor = (steady: boolean) => (steady ? 0 : compact ? 2 : 4);
  const plate = (steady: boolean) =>
    new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: samplesFor(steady),
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    });
  const exposure = plate(false);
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

  // Lo que se ha juntado hasta ahora, al tamaño del lienzo: uno se lee mientras el otro se escribe.
  const memory = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, light)) as [
    THREE.WebGLRenderTarget,
    THREE.WebGLRenderTarget,
  ];

  const uniforms = {
    sharp: { value: exposure.texture },
    depthMap: { value: exposure.depthTexture },
    film: { value: film.texture },
    tDiffuse: { value: developed.texture },
    past: { value: memory[0].texture },
    present: { value: memory[1].texture },
    paper: { value: new THREE.Vector2(1, 1) },
    jitter: { value: new THREE.Vector2() },
    fresh: { value: 1 },
    steady: { value: 0 },
    detail: { value: 1 },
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
    warmth: { value: 0 },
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
  const gather = pass(STEADY);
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
  let shots = 0;
  let remembered = false;
  /** Compara la cámara con la del cuadro anterior: de ahí sale cuánto se barre cada punto. */
  function openShutter(camera: THREE.PerspectiveCamera, now: number): void {
    const elapsed = now - lastShot;
    const moving = camera === lastCamera && elapsed > 0 && elapsed < LONGEST_SWEEP;
    seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const open = uniforms.steady.value > 0 ? CRISP_SHUTTER_SECONDS : SHUTTER_SECONDS;
    uniforms.shutter.value = moving && !still ? open / elapsed : 0;
    uniforms.fresh.value = remembered && camera === lastCamera ? 0 : 1;
    uniforms.before.value.copy(seen).invert().premultiply(lastSeen);
    lastSeen.copy(seen);
    lastCamera = camera;
    lastShot = now;
  }

  /** Corre la imagen menos de un píxel: cada cuadro ve un punto distinto de lo mismo. */
  function shiftLens(camera: THREE.PerspectiveCamera): void {
    const turn = (shots++ % JITTERS) + 1;
    uniforms.jitter.value.set(halton(turn, 2) - 0.5, halton(turn, 3) - 0.5);
    const { jitter, size } = uniforms;
    const lens = camera.projectionMatrix.elements;
    lens[8] = (lens[8] ?? 0) - (2 * jitter.value.x) / size.value.x;
    lens[9] = (lens[9] ?? 0) - (2 * jitter.value.y) / size.value.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  const asked = new THREE.Vector2(1, 1);
  /** Ajusta los lienzos internos a lo que pide el equipo y a si la escena junta cuadros. */
  function fit(): void {
    const steady = uniforms.steady.value > 0;
    const share = steady ? GATHERED_SHARE : 1;
    const [w, h] = [Math.round(asked.x * share), Math.round(asked.y * share)];
    if (uniforms.size.value.x === w && uniforms.size.value.y === h) return;
    exposure.samples = samplesFor(steady);
    for (const target of [exposure, film, developed]) target.setSize(w, h);
    for (const target of [shade, corners, half, soft]) target.setSize(w >> 1, h >> 1);
    glow.setSize(w >> 2, h >> 2);
    uniforms.size.value.set(w, h);
    uniforms.blurRadius.value = Math.max(3, h * 0.5 * (compact ? 0.013 : 0.017));
  }

  return {
    finish: uniforms,
    async rehearse(scene, camera, steady) {
      const target = plate(steady);
      renderer.setRenderTarget(target);
      const compiled = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await compiled;
      // Lo que aparece a mitad del recorrido también se dibuja una vez, para que ya esté en la tarjeta.
      const waiting: (readonly [THREE.Object3D, visible: boolean, culled: boolean])[] = [];
      scene.traverse((piece) => {
        waiting.push([piece, piece.visible, piece.frustumCulled]);
        piece.visible = true;
        piece.frustumCulled = false;
      });
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      for (const [piece, visible, culled] of waiting)
        Object.assign(piece, { visible, frustumCulled: culled });
      target.dispose();
    },
    resize(width, height, pixelRatio) {
      asked.set(width, height).multiplyScalar(pixelRatio);
      const { x, y } = uniforms.paper.value;
      const { value: paper } = uniforms.paper;
      renderer.getDrawingBufferSize(paper);
      if (paper.x !== x || paper.y !== y) {
        for (const target of memory) target.setSize(paper.x, paper.y);
        remembered = false;
      }
      fit();
    },
    shoot(scene, camera, now, sun) {
      uniforms.time.value = now % 10;
      uniforms.near.value = camera.near;
      uniforms.far.value = camera.far;
      placeSun(sun, camera);
      // Sin animación solo se dibuja un cuadro, y no hay con qué juntarlo.
      if (still) uniforms.steady.value = 0;
      const steady = uniforms.steady.value > 0;
      fit();
      uniforms.detail.value = steady ? (0.7 * uniforms.size.value.y) / uniforms.paper.value.y : 1;
      openShutter(camera, now);
      if (steady) shiftLens(camera);
      renderer.setRenderTarget(exposure);
      renderer.render(scene, camera);
      uniforms.lens.value.copy(camera.projectionMatrix);
      paint(occlude, shade);
      paint(smoothOcclusion, corners);
      const sharpEverywhere = uniforms.aperture.value <= 0.0001;
      paint(downsample, sharpEverywhere ? soft : half);
      if (!sharpEverywhere) paint(blur, soft);
      paint(sunRays, glow);
      paint(expose, film);
      paint(develop, developed);
      if (steady) {
        memory.reverse();
        uniforms.past.value = memory[0].texture;
        uniforms.present.value = memory[1].texture;
        paint(gather, memory[1]);
      }
      remembered = steady;
      paint(print, null);
    },
  };
}
