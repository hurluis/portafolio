export interface Device {
  /** Celular o tableta: escenas más livianas. Una ventana angosta en un computador no cuenta. */
  readonly compact: boolean;
  readonly touch: boolean;
  /** La persona pidió menos movimiento en su sistema. */
  readonly still: boolean;
  readonly maxPixelRatio: number;
}

export function readDevice(): Device {
  const touch = matchMedia("(pointer: coarse)").matches;
  return {
    touch,
    compact: touch,
    still: matchMedia("(prefers-reduced-motion: reduce)").matches,
    maxPixelRatio: Math.min(window.devicePixelRatio, touch ? 1.75 : 2),
  };
}
