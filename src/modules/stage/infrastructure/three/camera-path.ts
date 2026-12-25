import { MathUtils, Vector3 } from "three";

import { lerp, progressIn, smootherstep } from "@/shared/kernel/interpolation";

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

/** Proporción de pantalla para la que se dibujaron los recorridos horizontales. */
const DRAWN_FOR = 1.6;

/** En una pantalla menos ancha abre el lente, para que el objeto no se meta debajo del texto. */
export function openLens(pose: CameraPose, aspect: number): CameraPose {
  const narrower = Math.max(1, DRAWN_FOR / aspect) ** 1.35;
  const half = MathUtils.degToRad(pose.fov / 2);
  return { ...pose, fov: MathUtils.radToDeg(2 * Math.atan(Math.tan(half) * narrower)) };
}
