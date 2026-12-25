import type { Random } from "@/shared/kernel/random";

import type { BoardPattern } from "../../../../domain/flip-board";
import type { BoardLayout } from "./board-layout";

const STIFFNESS = 230;
const DAMPING = 13;
const BOUNCE = 0.36;
const SUBSTEPS = 3;
const LONGEST_STEP = 1 / 30;
const TOUCH_RADIUS = 2.1;

export interface DiscMotion {
  readonly angles: Float32Array;
  show(pattern: BoardPattern): void;
  touch(x: number, y: number): void;
  /** Avanza la física y dice si algún disco se movió. */
  step(elapsed: number): boolean;
}

/** Cada disco gira hasta topar con el imán y rebota un poco. El ángulo 0 muestra la cara clara. */
export function createDiscMotion(
  layout: BoardLayout,
  options: { random: Random; still: boolean },
): DiscMotion {
  const { random, still } = options;
  const { columns } = layout;
  const count = columns * layout.rows;
  const angles = new Float32Array(count).fill(Math.PI);
  const speeds = new Float32Array(count);
  const friction = Float32Array.from({ length: count }, () => 0.8 + random() * 0.4);
  const shown = new Uint8Array(count);
  const startsAt = new Float32Array(count);
  const touchedUntil = new Float32Array(count);
  let clock = 0;

  function spin(disc: number, goal: number, step: number): void {
    let angle = angles[disc] ?? goal;
    let speed = speeds[disc] ?? 0;
    for (let k = 0; k < SUBSTEPS; k++) {
      speed += ((goal - angle) * STIFFNESS - speed * DAMPING) * (friction[disc] ?? 1) * step;
      angle += speed * step;
      if (angle < 0 || angle > Math.PI) {
        angle = angle < 0 ? 0 : Math.PI;
        speed *= -BOUNCE;
      }
    }
    angles[disc] = angle;
    speeds[disc] = speed;
  }

  return {
    angles,

    // El tablero se refresca por columnas, como lo hace el controlador de uno real.
    show(pattern) {
      for (let disc = 0; disc < count; disc++) {
        const next = pattern[disc] ?? 0;
        if (shown[disc] === next) continue;
        shown[disc] = next;
        const column = disc % columns;
        const row = Math.floor(disc / columns);
        startsAt[disc] = still ? 0 : clock + column * 0.013 + row * 0.0035 + random() * 0.05;
      }
    },

    touch(x, y) {
      for (let disc = 0; disc < count; disc++) {
        const distance = Math.hypot(layout.xOf(disc) - x, layout.yOf(disc) - y);
        if (distance < TOUCH_RADIUS)
          touchedUntil[disc] = clock + 0.5 + (TOUCH_RADIUS - distance) * 0.16;
      }
    },

    step(elapsed) {
      clock += elapsed;
      const step = Math.min(elapsed, LONGEST_STEP) / SUBSTEPS;
      let moved = false;
      for (let disc = 0; disc < count; disc++) {
        const started = clock >= (startsAt[disc] ?? 0);
        const touched = (touchedUntil[disc] ?? 0) > clock;
        const light = (shown[disc] === 1) === started;
        const goal = light !== touched ? 0 : Math.PI;
        const resting =
          Math.abs(goal - (angles[disc] ?? 0)) < 0.002 && Math.abs(speeds[disc] ?? 0) < 0.02;
        if (still || resting) {
          moved ||= still && angles[disc] !== goal;
          angles[disc] = goal;
          speeds[disc] = 0;
        } else {
          moved = true;
          spin(disc, goal, step);
        }
      }
      return moved;
    },
  };
}
