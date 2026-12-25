import type { Text } from "@/shared/kernel/language";
import { progressIn } from "@/shared/kernel/interpolation";

export interface Chapter {
  /** Segundo en que empieza. */
  readonly at: number;
  readonly title: Text;
}

/** Cuánto va de cada capítulo, entre 0 y 1, en este segundo del video. */
export function chapterProgress(
  chapters: readonly Chapter[],
  seconds: number,
  duration: number,
): readonly number[] {
  return chapters.map(({ at }, index) =>
    progressIn(seconds, at, chapters[index + 1]?.at ?? duration),
  );
}

export function chapterAt(chapters: readonly Chapter[], seconds: number): number {
  return Math.max(
    0,
    chapters.findLastIndex(({ at }) => at <= seconds),
  );
}

/** 72 → "1:12" */
export const formatTime = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
