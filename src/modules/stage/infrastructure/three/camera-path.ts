import { MathUtils, Vector3 } from "three";

import { clamp, lerp, progressIn, smootherstep } from "@/shared/kernel/interpolation";

import type { CameraPose } from "./scene-view";

type Point = readonly [number, number, number];
export type CameraKey = readonly [progress: number, position: Point, target: Point, fov: number];

/** Recorrido de cámara por fotogramas clave. */
export function cameraPath(keys: readonly [CameraKey, ...CameraKey[]]) {
  const position = new Vector3();
  const target = new Vector3();
  const from = new Vector3();
  const to = new Vector3();
  const last = keys.at(-1) ?? keys[0];

  return (progress: number): CameraPose => {
    const next = keys.findIndex(([at]) => at > progress);
    const end = keys[next] ?? last;
    const start = next === -1 ? last : (keys[next - 1] ?? keys[0]);
    const k = start === end ? 0 : smootherstep(progressIn(progress, start[0], end[0]));
    position.lerpVectors(from.fromArray(start[1]), to.fromArray(end[1]), k);
    target.lerpVectors(from.fromArray(start[2]), to.fromArray(end[2]), k);
    return { position, target, fov: lerp(start[3], end[3], k) };
  };
}

/** Vuelo que pasa por los fotogramas clave sin frenar en ninguno: solo arranca y llega en calma. */
export function glidePath(keys: readonly [CameraKey, ...CameraKey[]]) {
  const stops = keys.map(([at, position, target, fov]) => ({
    at,
    pose: [...position, ...target, fov],
  }));
  const paces = stops.map(({ pose }, i) => {
    const [before, after] = [stops[i - 1], stops[i + 1]];
    if (!before || !after) return pose.map(() => 0);
    return pose.map((_, axis) => {
      const gap = (after.pose[axis] ?? 0) - (before.pose[axis] ?? 0);
      return gap / (after.at - before.at);
    });
  });
  const position = new Vector3();
  const target = new Vector3();

  return (progress: number): CameraPose => {
    const next = Math.max(
      1,
      stops.findIndex(({ at }) => at > progress),
    );
    const i = progress >= (stops.at(-1)?.at ?? 1) ? stops.length - 1 : next;
    const [from, to] = [stops[i - 1], stops[i]];
    if (!from || !to) throw new Error("Un vuelo necesita al menos dos fotogramas");
    const span = to.at - from.at;
    const k = clamp((progress - from.at) / span, 0, 1);
    const pose = to.pose.map((end, axis) => {
      const [start, leave, arrive] = [
        from.pose[axis] ?? 0,
        paces[i - 1]?.[axis] ?? 0,
        paces[i]?.[axis] ?? 0,
      ];
      // Hermite cúbico: respeta la velocidad con la que sale de un punto y la que trae al otro.
      return (
        start * (1 + 2 * k) * (1 - k) ** 2 +
        leave * span * k * (1 - k) ** 2 +
        end * k * k * (3 - 2 * k) -
        arrive * span * k * k * (1 - k)
      );
    });
    position.fromArray(pose, 0);
    target.fromArray(pose, 3);
    return { position, target, fov: pose[6] ?? 40 };
  };
}

/** Proporción de pantalla para la que se dibujaron los recorridos horizontales. */
const DRAWN_FOR = 1.6;

/** En una pantalla menos ancha abre el lente, para que el objeto no se meta debajo del texto. */
export function openLens(pose: CameraPose, aspect: number): CameraPose {
  const narrower = Math.max(1, DRAWN_FOR / aspect) ** 1.35;
  const half = MathUtils.degToRad(pose.fov / 2);
  return { ...pose, fov: MathUtils.radToDeg(2 * Math.atan(Math.tan(half) * narrower)) };
}
