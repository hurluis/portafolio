import * as THREE from "three";

import { easeBetween, lerp, progressIn } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { cameraPath } from "../../camera-path";
import { dustCloud } from "../../dust";
import type { SceneBuilder } from "../../scene-view";
import { BOARD, discPortrait } from "./disc-portrait";

const TOUCH_RADIUS = 0.62;
const TAP_RADIUS = 2.6;
const TOUCH_SPACING = 0.38;
const SECONDS_BETWEEN_TOUCHES = 0.09;
/** El fondo de la página (#0b0c0d), compensado para que el revelado lo deje igual. */
const BACKDROP = new THREE.Color().setRGB(0.0231, 0.0234, 0.0236, THREE.LinearSRGBColorSpace);

const TRAVEL = {
  landscape: cameraPath([
    [0, [4.6, -1.3, 20.5], [0, 0.1, 0], 30],
    [0.4, [1.7, 0.2, 18.8], [0, 0.1, 0], 30],
    [0.8, [-1.5, 0.5, 18.2], [0, 0.1, 0], 30],
    [1, [-3, 0.8, 19.5], [0, 0.6, 0], 30],
  ]),
  upright: cameraPath([
    [0, [3.2, -1.2, 30], [0, 0.2, 0], 30],
    [0.4, [1.2, 0.2, 28], [0, 0.2, 0], 30],
    [0.46, [0.9, 0.2, 28.5], [0, 0.2, 0], 30],
    [0.56, [0.4, 0.3, 40], [0, 0.2, 0], 30],
    [0.8, [-1, 0.4, 40], [0, 0.2, 0], 30],
    [1, [-2, 0.6, 41], [0, 0.4, 0], 30],
  ]),
};

/** Mi retrato, hecho con los mismos discos del muro: llegan volando, se voltean y forman la foto. */
export const buildPortrait: SceneBuilder = async (context) => {
  const { scene, camera, finish, compact, upright, still, loadTexture } = context;
  const [photo, relief] = await Promise.all([
    loadTexture("images/portrait.jpg"),
    loadTexture("images/portrait-relief.jpg"),
  ]);
  relief.colorSpace = THREE.NoColorSpace;
  const random = seededRandom(12);
  scene.background = BACKDROP;

  const portrait = discPortrait({ photo, relief, compact, random });
  const dust = dustCloud({
    finish,
    count: compact ? 36 : 150,
    place: () => [(random() - 0.5) * 24, (random() - 0.5) * 13, 2 + random() * 7],
    drift: 0.6,
    size: 0.022,
    power: 0.35,
  });
  scene.add(portrait.mesh, dust.points);
  const { time, reveal, merge, leave } = portrait.uniforms;

  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.6);
  const pointed = new THREE.Vector3();
  const lastTouch = new THREE.Vector3(Infinity, 0, 0);
  let lastTouchAt = 0;
  function pointAt(pointer: { x: number; y: number }): boolean {
    raycaster.setFromCamera(cursor.set(pointer.x, pointer.y), camera);
    if (!raycaster.ray.intersectPlane(plane, pointed)) return false;
    return Math.abs(pointed.x) < BOARD.width / 2 && Math.abs(pointed.y) < BOARD.height / 2;
  }

  const travel = TRAVEL[upright ? "upright" : "landscape"];
  let progress = 0;

  return {
    animated: !still,
    sway: 1.5,
    pose: travel,
    // En una pantalla vertical la cara va arriba y deja libre la mitad del texto.
    offset: (aspect) =>
      aspect > 1.15 ? [-0.2, 0] : [0, lerp(0.13, 0.225, easeBetween(progress, 0.44, 0.58))],

    // El retrato se vuelve a armar cada vez que la persona llega desde arriba.
    enter() {
      if (progress < 0.15) reveal.value = 0;
    },

    update({ progress: next, elapsed, pointer }) {
      progress = next;
      time.value += elapsed;
      dust.clock.value = time.value;
      reveal.value = still ? 99 : reveal.value + elapsed;
      merge.value = still ? 1 : easeBetween(progress, 0.08, 0.5);
      // Al irse vuelve a ser puntos, sin perder la cara: la tapa la sección que sigue.
      leave.value = still ? 0 : progressIn(progress, 0.9, 1) * 0.2;

      finish.focus.value = camera.position.length() - 0.7;
      finish.aperture.value = compact ? 0.6 : lerp(1.5, 0.9, merge.value);
      finish.vignette.value = 0;
      finish.bloom.value = 0.035;
      finish.occlusion.value = 0;
      finish.exposure.value = 1;
      finish.filmic.value = 0;

      if (still || !pointer.inside || !pointAt(pointer)) return;
      const farEnough = pointed.distanceTo(lastTouch) > TOUCH_SPACING;
      if (!farEnough || time.value - lastTouchAt < SECONDS_BETWEEN_TOUCHES) return;
      portrait.touch(pointed.x, pointed.y, TOUCH_RADIUS);
      lastTouch.copy(pointed);
      lastTouchAt = time.value;
    },

    tap(pointer) {
      if (pointAt(pointer)) portrait.touch(pointed.x, pointed.y, TAP_RADIUS);
    },
  };
};
