import type { BoardSize } from "../../../../domain/flip-board";

/** Un disco por cada prueba de la tienda: más de 1.400. */
export const DISC_COUNT = 1400;
const PANEL_GAP = 0.07;

export interface BoardLayout extends BoardSize {
  readonly width: number;
  readonly xOf: (disc: number) => number;
  readonly yOf: (disc: number) => number;
}

/** El tablero se arma con paneles, como los de verdad: entre uno y otro queda una junta. */
export function boardLayout(upright: boolean): BoardLayout {
  const columns = upright ? 40 : 56;
  const panel = upright ? 10 : 14;
  const rows = DISC_COUNT / columns;
  const lastPanel = columns / panel - 1;
  return {
    columns,
    rows,
    width: columns + lastPanel * PANEL_GAP,
    xOf(disc) {
      const column = disc % columns;
      const gap = (Math.floor(column / panel) - lastPanel / 2) * PANEL_GAP;
      return column - columns / 2 + 0.5 + gap;
    },
    yOf: (disc) => rows / 2 - 0.5 - Math.floor(disc / columns),
  };
}
