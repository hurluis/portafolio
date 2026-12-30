import { clamp } from "@/shared/kernel/interpolation";

/** Segundos que tarda en caer algo sobre la mesa, y hasta que deja de rebotar. */
export const FALL = 0.5;
export const SETTLED = FALL + 0.45;

/** Altura de algo que cae desde `from` y rebota, `time` segundos después de soltarlo. */
export function dropHeight(time: number, from: number): number {
  const falling = clamp(time / FALL);
  const bounce = Math.max(0, time - FALL);
  return (
    (1 - falling * falling) * from + Math.abs(Math.sin(bounce * 15)) * Math.exp(-bounce * 9) * 0.09
  );
}

/** Avanza el reloj de una caída. Al devolverse, sube por donde bajó. */
export const fallClock = (time: number, dropped: boolean, elapsed: number): number =>
  dropped ? Math.min(SETTLED, time + elapsed) : Math.max(0, Math.min(FALL, time) - elapsed * 1.4);
