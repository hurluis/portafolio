import * as THREE from "three";

import { damping, easeBetween, lerp, progressIn } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { DOMINO, dominoRows, fallenCount, fullWave } from "../../../../domain/domino-run";
import { cameraPath, openLens } from "../../camera-path";
import { castAndReceive } from "../../geometry";
import { addDomeLights, studioEnvironment } from "../../lighting";
import { mirrorFloor } from "../../mirror-floor";
import type { SceneBuilder, SceneContext } from "../../scene-view";
import { aluminium } from "../../textures";
import { counter } from "./counter";
import { columnX, dominoes, FIELD_DEPTH } from "./dominoes";

const BALL = 0.24;
/** Columna de la prueba que falla. Hace parte del visto bueno, que sin ella queda incompleto. */
const FAULTY_COLUMN = 14;
const TIMES = {
  hit: 0.12,
  fails: 0.47,
  fixed: [0.66, 0.7],
  resumes: 0.71,
  done: 0.9,
} as const;

/** La cámara espera el primer golpe, acompaña la caída, se acerca a la falla y sube a ver el dibujo. */
const TRAVEL = {
  landscape: cameraPath([
    [0, [-9.5, 1.5, 3.7], [-6.35, 0.25, 0], 28],
    [0.13, [-9.2, 1.5, 3.9], [-6.15, 0.25, 0], 28],
    [0.29, [-4.6, 6.6, 12.6], [-0.5, 0, 1.1], 28],
    [0.39, [-1.8, 7.6, 12.8], [-0.2, 0, 1.1], 28],
    [0.5, [3.1, 3.5, 2], [0.72, 0.2, 0], 28],
    [0.68, [2.7, 3.3, 1.7], [0.72, 0.2, 0], 28],
    [0.8, [0.9, 11.5, 11.4], [0, 0, 1], 28],
    [0.92, [0, 16.8, 5.4], [0, 0, 0.55], 28],
    [1, [0, 16.5, 5.1], [0, 0, 0.55], 28],
  ]),
  upright: cameraPath([
    [0, [-9.6, 2.6, 6.6], [-6.1, 0.25, 0], 30],
    [0.13, [-9.2, 2.6, 6.8], [-5.9, 0.25, 0], 30],
    [0.29, [-5, 13, 21], [-1.4, 0, 0.9], 30],
    [0.39, [-2.2, 15, 23], [-0.5, 0, 0.9], 30],
    [0.5, [3.5, 4.6, 2.6], [0.72, 0.2, 0], 30],
    [0.68, [3.1, 4.4, 2.3], [0.72, 0.2, 0], 30],
    [0.8, [0.9, 17, 14.6], [0, 0, 0.5], 30],
    [0.92, [0, 29.4, 9.4], [0, 0, 0.5], 30],
    [1, [0, 29, 9], [0, 0, 0.5], 30],
  ]),
};

function addStudio({ scene, renderer, compact }: SceneContext): void {
  scene.background = new THREE.Color("#050506");
  scene.environment = studioEnvironment(renderer, {
    background: "#0a0b0d",
    panels: [
      { at: [0, 15, -5], size: [18, 5], power: 6 },
      { at: [-15, 6, 5], size: [2.6, 14], power: 8, color: "#e8f0ff" },
      { at: [15, 6, -3], size: [2.6, 14], power: 7, color: "#fff1e2" },
      { at: [3, 5, 16], size: [14, 2.4], power: 3 },
    ],
  });
  scene.environmentIntensity = 0.9;
  scene.add(
    mirrorFloor({
      compact,
      width: 110,
      depth: 90,
      color: "#08090a",
      pool: { color: "#34363a", at: [0, 0], radius: 7 },
      strength: 0.45,
      blur: 1.2,
      falloff: 16,
    }),
  );
  addDomeLights(scene, {
    compact,
    power: 1.5,
    area: 7,
    radius: 18,
    far: 40,
    direction: [-5, 9, 6],
    softness: 8,
  });
}

/**
 * Una ficha por prueba. Un cambio en el código, la bola, empuja la primera; una que falla detiene a
 * todas las demás y, cuando se corrige, las caídas dibujan un visto bueno.
 */
export const buildTests: SceneBuilder = (context) => {
  const { scene, finish, upright, compact, still, labels } = context;
  const { count } = labels.tests;
  addStudio(context);

  const rows = dominoRows(count);
  const leadColumn = Math.min(...rows.map(({ firstColumn }) => firstColumn));
  const faultyIndex = FAULTY_COLUMN - leadColumn;
  const everyDomino = fullWave(rows);
  const run = dominoes(rows, { faulty: FAULTY_COLUMN, compact, random: seededRandom(4) });
  const result = counter(count);
  result.mesh.position.set(0, 0.012, FIELD_DEPTH / 2 + 0.75);
  const ball = castAndReceive(
    new THREE.Mesh(new THREE.SphereGeometry(BALL, 64, 40), aluminium("#eceef0")),
  );
  const contact = columnX(leadColumn) - DOMINO.thickness - BALL;
  const alarm = new THREE.PointLight("#ff3b20", 0, 3, 1.6);
  alarm.position.set(columnX(FAULTY_COLUMN) + 0.1, 0.85, 0);
  scene.add(run.group, result.mesh, ball, alarm);

  /** La caída avanza hasta la que falla, espera, y sigue cuando se corrige. */
  const waveAt = (progress: number): number =>
    progress < TIMES.resumes
      ? progressIn(progress, TIMES.hit, TIMES.fails) * faultyIndex
      : lerp(faultyIndex, everyDomino, progressIn(progress, TIMES.resumes, TIMES.done));

  const travel = TRAVEL[upright ? "upright" : "landscape"];
  let wave = 0;
  let distance = 5;
  let seconds = 0;

  return {
    animated: true,

    pose(progress, aspect) {
      const pose = travel(progress);
      distance = pose.position.distanceTo(pose.target);
      return upright ? pose : openLens(pose, aspect);
    },
    offset: (aspect) => (aspect > 1.15 ? [-0.17, 0] : [0, 0.17]),

    update({ progress, elapsed }) {
      seconds += elapsed;
      finish.focus.value = distance * 0.98;
      finish.aperture.value = upright ? 0.3 : 0.7;
      finish.vignette.value = 0.3;
      finish.bloom.value = 0.07;
      finish.exposure.value = 1;
      finish.filmic.value = 0;

      const target = waveAt(progress);
      wave = still ? target : lerp(wave, target, damping(10, elapsed));
      if (Math.abs(target - wave) < 1e-3) wave = target;
      run.fall(wave);
      // La bola llega con la velocidad que trae y se queda donde pegó.
      ball.position.set(lerp(contact - 0.8, contact, progressIn(progress, 0, TIMES.hit)), BALL, 0);

      const failing =
        easeBetween(progress, TIMES.fails, TIMES.fails + 0.02) *
        (1 - easeBetween(progress, ...TIMES.fixed));
      const passed = fallenCount(rows, wave);
      run.setGlow(easeBetween(progress, TIMES.done, 0.96) * 0.16);
      const blink = failing * (still ? 1 : 0.8 + Math.sin(seconds * 6) * 0.2);
      run.setFailure(blink);
      alarm.intensity = blink * 2.4;
      result.show(passed, failing > 0.5 ? "failed" : passed === count ? "passed" : "running");
    },
  };
};
