import { progressIn } from "@/shared/kernel/interpolation";

import type { CaptionRange } from "./scene";

const CROSSFADE = 0.03;

/** Qué tan visible está un texto en este punto del recorrido. El primero ya está puesto al llegar. */
export function captionVisibility({ from, to }: CaptionRange, progress: number): number {
  const entrance = from <= 0 ? 1 : progressIn(progress, from, from + CROSSFADE);
  return Math.min(entrance, 1 - progressIn(progress, to - CROSSFADE, to));
}

/** Punto donde un texto se lee completo. */
function restingPoint({ from, to }: CaptionRange): number {
  if (from <= 0) return 0;
  return to > 1 ? 1 : (from + to) / 2;
}

/** Con movimiento reducido no hay recorrido continuo: se salta al texto más cercano. */
export function settleOnCaption(ranges: readonly CaptionRange[], progress: number): number {
  if (ranges.length < 2) return progress;
  return ranges
    .map(restingPoint)
    .reduce((best, point) =>
      Math.abs(point - progress) < Math.abs(best - progress) ? point : best,
    );
}
