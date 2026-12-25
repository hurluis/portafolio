export const clamp = (value: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, amount: number): number =>
  from + (to - from) * amount;

/** Qué parte del tramo [start, end] ya se recorrió, entre 0 y 1. */
export const progressIn = (value: number, start: number, end: number): number =>
  clamp((value - start) / (end - start));

/** Curva suave de Perlin: arranca y termina sin velocidad ni aceleración. */
export const smootherstep = (x: number): number => x * x * x * (x * (x * 6 - 15) + 10);

export const easeBetween = (value: number, start: number, end: number): number =>
  smootherstep(progressIn(value, start, end));

/** Fracción que se acerca a su destino en un cuadro, igual a 30, 60 o 120 cuadros por segundo. */
export const damping = (speed: number, seconds: number): number => 1 - Math.exp(-seconds * speed);
