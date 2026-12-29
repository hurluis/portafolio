import * as THREE from "three";

import {
  clamp,
  damping,
  easeBetween,
  lerp,
  progressIn,
  smootherstep,
} from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { wallPattern, wavePattern, type WallScript } from "../../../../domain/wall-script";
import type { SceneBuilder } from "../../scene-view";
import { boardLayout, DISC_COUNT } from "./board-layout";
import { createDiscMotion } from "./disc-motion";
import { buildWallSet } from "./wall-set";

const TURN_SECONDS = 4.2;
const WAVE_SECONDS = 1.25;
const ENTRANCE_SECONDS = 3.4;
const FLIP_AXIS = new THREE.Vector3(1, 1, 0).normalize();
const FORWARD = new THREE.Vector3(0, 0, 1);

// Portada: el muro entero en la sala. Al bajar, la cámara se mete hasta ver el mecanismo.
const SHOTS = {
  landscape: {
    wide: { position: [-27, -8.5, 76], target: [0.6, -6.6, 0], fov: 31 },
    macro: { position: [-6.6, -2.2, 5], target: [1.6, 0.4, 0], fov: 30 },
  },
  upright: {
    wide: { position: [-15, -9, 92], target: [0, -13, 0], fov: 38 },
    macro: { position: [-3.4, -3.2, 6.4], target: [1.2, 0.6, 0], fov: 34 },
  },
} as const;

/** Muro de 1.400 discos de tablero: escribe solo y responde a lo que la persona señala. */
export const buildWall: SceneBuilder = (context) => {
  const { camera, finish, upright, still, closing, labels } = context;
  const random = seededRandom(3);
  const layout = boardLayout(upright);
  const { columns, rows } = layout;
  const { discs, keyLight, dustClock } = buildWallSet(context, layout, random);
  const motion = createDiscMotion(layout, { random, still });
  // Ningún disco de verdad queda perfectamente derecho.
  const slant = Float32Array.from({ length: DISC_COUNT }, () => (random() - 0.5) * 0.13);
  const tilt = Float32Array.from({ length: DISC_COUNT }, () => (random() - 0.5) * 0.09);

  let script: WallScript = {
    closing,
    greetings: labels.greetings,
    thanks: labels.thanks,
    pinned: "",
    visitor: "",
  };
  let clock = 0;
  let turn = 0;
  let nextTurnAt = 0;
  let entrance = still || closing ? 1 : 0;

  function change(next: Partial<WallScript>): void {
    script = { ...script, ...next };
    turn = 0;
    nextTurnAt = clock;
    if (still) motion.show(wallPattern(script, turn, layout));
  }
  if (still) change({});

  function playScript(closeness: number): void {
    if (still || clock < nextTurnAt) return;
    const tooClose = closeness > 0.35;
    motion.show(tooClose ? wavePattern(turn, layout) : wallPattern(script, turn, layout));
    nextTurnAt = clock + (tooClose ? WAVE_SECONDS : TURN_SECONDS);
    turn++;
  }

  const raycaster = new THREE.Raycaster();
  const boardPlane = new THREE.Plane(FORWARD, 0);
  const pointed = new THREE.Vector3();
  const lastPointed = new THREE.Vector3();
  const lamp = new THREE.Vector3(-2, 1, 0);
  let pointing = false;

  /** Voltea los discos por donde pasa el puntero, sin saltarse los del camino. */
  function brush(pointer: { x: number; y: number }, elapsed: number): void {
    raycaster.setFromCamera(new THREE.Vector2(pointer.x, pointer.y), camera);
    if (!raycaster.ray.intersectPlane(boardPlane, pointed)) return;
    lamp.lerp(pointed, damping(3, elapsed));
    const from = pointing ? lastPointed : pointed;
    if (pointing && pointed.equals(lastPointed)) return;
    const steps = clamp(Math.ceil(from.distanceTo(pointed) / 1.5), 1, 12);
    for (let i = 1; i <= steps; i++)
      motion.touch(lerp(from.x, pointed.x, i / steps), lerp(from.y, pointed.y, i / steps));
    lastPointed.copy(pointed);
    pointing = true;
  }

  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const slope = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const SCALE = new THREE.Vector3(1, 1, 1);
  let restingFrames = 0;

  function placeDiscs(moved: boolean): void {
    restingFrames = moved ? 0 : restingFrames + 1;
    if (restingFrames > 2) return;
    for (let i = 0; i < DISC_COUNT; i++) {
      rotation.setFromAxisAngle(FLIP_AXIS, (motion.angles[i] ?? 0) + (slant[i] ?? 0));
      rotation.premultiply(slope.setFromAxisAngle(FORWARD, tilt[i] ?? 0));
      position.set(layout.xOf(i), layout.yOf(i), 0);
      discs.setMatrixAt(i, matrix.compose(position, rotation, SCALE));
    }
    discs.instanceMatrix.needsUpdate = true;
  }

  const { wide, macro } = SHOTS[upright ? "upright" : "landscape"];
  const widePosition = new THREE.Vector3(...wide.position);
  const wideTarget = new THREE.Vector3(...wide.target);
  const macroPosition = new THREE.Vector3(...macro.position);
  const macroTarget = new THREE.Vector3(...macro.target);
  const macroFocus = new THREE.Vector3(0.4, 0.2, 0);
  const cameraPosition = new THREE.Vector3();
  const target = new THREE.Vector3();

  return {
    animated: !still,
    sway: 5,

    pose(progress, aspect) {
      const dive = easeBetween(progress, 0, 0.8);
      const arrival = 1 - (1 - entrance) ** 4;
      cameraPosition.copy(widePosition).multiplyScalar(upright ? 1 : Math.max(1, 1.6 / aspect));
      cameraPosition.lerp(macroPosition, dive ** 0.62);
      target.lerpVectors(wideTarget, macroTarget, smootherstep(Math.min(1, dive * 1.25)));
      cameraPosition.lerp(target, (1 - arrival) * 0.42);
      cameraPosition.y += (1 - arrival) * 5;
      return { position: cameraPosition, target, fov: lerp(wide.fov, macro.fov, dive) };
    },

    update({ progress, elapsed, pointer }) {
      clock += elapsed;
      dustClock.value = clock;
      entrance = Math.min(1, entrance + elapsed / ENTRANCE_SECONDS);

      const closeness = easeBetween(progress, 0.25, 0.8);
      const distance = camera.position.distanceTo(target);
      const macroDistance = camera.position.distanceTo(macroFocus);
      finish.focus.value = lerp(distance * (upright ? 1 : 0.985), macroDistance, closeness);
      finish.aperture.value = lerp(upright ? 1.1 : 1.9, 1.75, closeness);
      finish.vignette.value = 0.42;
      finish.bloom.value = 0.1;
      finish.occlusion.value = 0.8;
      finish.exposure.value =
        lerp(0.5, 1, progressIn(entrance, 0, 0.35)) * lerp(1.12, 0.92, closeness);
      finish.filmic.value = 1;

      playScript(closeness);
      if (pointer.inside && progress < 0.98) brush(pointer, elapsed);
      else {
        pointing = false;
        lamp.lerp(position.set(-2 + Math.sin(clock * 0.21) * 5, 1, 0), damping(0.8, elapsed));
      }
      // La luz sigue a la persona.
      keyLight.target.position.set(
        clamp(lamp.x, -columns / 2, columns / 2) * 0.45,
        clamp(lamp.y, -rows, rows) * 0.3,
        0,
      );
      placeDiscs(motion.step(elapsed));
    },

    receive(signal) {
      if (signal.type === "write" && !closing) change({ pinned: signal.text });
      if (signal.type === "visitor" && closing) change({ visitor: signal.name });
    },
  };
};
