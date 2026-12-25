import * as THREE from "three";

import { clamp, damping, lerp } from "@/shared/kernel/interpolation";

import type { OpenScene, SceneFrame, StageEngine } from "../../application/ports";
import type { SceneName } from "../../domain/scene";
import { disposeScene } from "./dispose";
import { createOpticalCamera, type Sun } from "./optical-camera";
import type { SceneBuilder, SceneView } from "./scene-view";
import { installSoftShadows } from "./soft-shadows";

/** Cada escena llega aparte, cuando hace falta: la portada no espera a las demás. */
const BUILDERS: Readonly<Record<SceneName, () => Promise<SceneBuilder>>> = {
  wall: async () => (await import("./scenes/wall/wall-scene")).buildWall,
  portrait: async () => (await import("./scenes/portrait/portrait-scene")).buildPortrait,
  store: async () => (await import("./scenes/store/store-scene")).buildStore,
  footprint: async () => (await import("./scenes/footprint/footprint-scene")).buildFootprint,
  systems: async () => (await import("./scenes/systems/systems-scene")).buildSystems,
};

const CANVAS_FONTS = ["600 40px Geist", '500 40px "Geist Mono"'];
const DEFAULT_SWAY = 0.55;
const UP = new THREE.Vector3(0, 1, 0);

export interface ThreeEngineOptions {
  readonly canvas: HTMLCanvasElement;
  readonly compact: boolean;
  readonly still: boolean;
  onPartTapped(part: number): void;
}

/** Adaptador de Three.js para el puerto `StageEngine`. Lanza un error si el equipo no tiene WebGL. */
export function createThreeEngine(options: ThreeEngineOptions): StageEngine {
  const { canvas, compact, still } = options;
  installSoftShadows();
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const optics = createOpticalCamera(renderer, compact);
  const loader = new THREE.TextureLoader();
  const viewport = { width: 1, height: 1 };

  async function loadTexture(url: string): Promise<THREE.Texture> {
    const texture = await loader.loadAsync(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  /** Compila los materiales por adelantado para que la escena no entre a tirones. */
  async function warmUp(scene: THREE.Scene, camera: THREE.PerspectiveCamera): Promise<void> {
    renderer.setRenderTarget(optics.target);
    const compiled = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    await compiled;
  }

  return {
    resize({ width, height, pixelRatio }) {
      Object.assign(viewport, { width, height });
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      optics.resize(width, height, pixelRatio);
    },

    async open(name, sceneOptions) {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, viewport.width / viewport.height, 0.1, 400);
      try {
        const [build] = await Promise.all([
          BUILDERS[name](),
          ...CANVAS_FONTS.map((font) => document.fonts.load(font)),
        ]);
        const view = await build({
          ...sceneOptions,
          scene,
          camera,
          renderer,
          compact,
          still,
          finish: optics.finish,
          loadTexture,
          onPartTapped: options.onPartTapped,
          setCursor: (cursor) => {
            document.documentElement.style.cursor = cursor;
          },
        });
        await warmUp(scene, camera);
        return openScene(scene, camera, view);
      } catch (error) {
        disposeScene(scene);
        throw error;
      }
    },
  };

  function openScene(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    view: SceneView,
  ): OpenScene {
    const direction = new THREE.Vector3();
    const side = new THREE.Vector3();
    const sway = { x: 0, y: 0 };

    function frameCamera({ progress, pointer, elapsed, panelTop }: SceneFrame): void {
      const { width, height } = viewport;
      const aspect = width / height;
      const { position, target, fov } = view.pose(progress, aspect);

      const amount = view.sway ?? DEFAULT_SWAY;
      const following = pointer.inside && !compact && !still;
      const k = damping(4, elapsed);
      sway.x = lerp(sway.x, following ? pointer.x : 0, k);
      sway.y = lerp(sway.y, following ? pointer.y : 0, k);
      side.crossVectors(UP, direction.copy(position).sub(target)).normalize();
      camera.position.copy(position).addScaledVector(side, sway.x * amount);
      camera.position.y += sway.y * amount * 0.6;
      camera.lookAt(target);

      const [offsetX, ownOffsetY] = view.offset?.(aspect) ?? [0, 0];
      let offsetY = ownOffsetY;
      camera.zoom = 1;
      // Con un panel fijo en pantalla vertical, el objeto se acomoda en el espacio que queda libre.
      if (panelTop !== null && !offsetX) {
        const ceiling = 64 / height;
        offsetY = 0.5 - (ceiling + panelTop) / 2;
        camera.zoom = clamp((panelTop - ceiling) / 0.51, 0.5, 1.2);
      }
      camera.fov = fov;
      camera.aspect = aspect;
      camera.setViewOffset(width, height, offsetX * width, offsetY * height, width, height);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    }

    return {
      animated: view.animated,
      enter() {
        sway.x = sway.y = 0;
        view.enter?.();
      },
      render(frame) {
        frameCamera(frame);
        view.update(frame);
        optics.finish.fade.value = frame.fade;
        optics.shoot(scene, camera, frame.now, scene.userData["sun"] as Sun | undefined);
      },
      receive: (signal) => view.receive?.(signal),
      tap: (pointer) => view.tap?.(pointer),
      close() {
        view.dispose?.();
        disposeScene(scene);
      },
    };
  }
}
