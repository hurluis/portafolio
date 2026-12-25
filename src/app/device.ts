export interface Device {
  /** Pantalla táctil o pequeña: escenas más livianas. */
  readonly compact: boolean;
  readonly touch: boolean;
  /** La persona pidió menos movimiento en su sistema. */
  readonly still: boolean;
  readonly maxPixelRatio: number;
}

const COMPACT_WIDTH = 720;

export function readDevice(): Device {
  const touch = matchMedia("(pointer: coarse)").matches;
  const compact = touch || window.innerWidth < COMPACT_WIDTH;
  return {
    touch,
    compact,
    still: matchMedia("(prefers-reduced-motion: reduce)").matches,
    maxPixelRatio: Math.min(window.devicePixelRatio, compact ? 1.75 : 2),
  };
}
