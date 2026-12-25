import { clamp } from "@/shared/kernel/interpolation";

/** Medidas de una ficha y distancia entre una y la siguiente. */
export const DOMINO = { height: 0.5, thickness: 0.075, width: 0.22, pitch: 0.3 } as const;
export const FIELD = { columns: 24, rows: 23 } as const;

const MIDDLE_ROW = (FIELD.rows - 1) / 2;
/** Cuánto tarda la caída en abrirse a cada fila vecina, en fichas. */
const SPREAD = 0.4;
/** El visto bueno que dibujan las fichas caídas: columna y fila de sus tres puntas. */
const CHECK_MARK = [
  [5.5, 12],
  [10, 17],
  [18.5, 5.5],
] as const;
const CHECK_WIDTH = 1.45;

export interface DominoRow {
  /** Columna de la primera ficha. La fila del medio empieza antes, con las que sobran. */
  readonly firstColumn: number;
  readonly count: number;
  /** Fichas que deben caer antes de que empiece esta fila. */
  readonly delay: number;
}

/** Reparte las fichas: el campo completo y, delante de la fila del medio, las que sobran. */
export function dominoRows(total: number): readonly DominoRow[] {
  const { columns, rows } = FIELD;
  const lead = total - columns * rows;
  if (lead < 1) throw new Error("Faltan fichas para llenar el campo");
  return Array.from({ length: rows }, (_, row) =>
    row === MIDDLE_ROW
      ? { firstColumn: -lead, count: columns + lead, delay: 0 }
      : { firstColumn: 0, count: columns, delay: lead + Math.abs(row - MIDDLE_ROW) * SPREAD },
  );
}

/** Avance con el que ya cayeron todas. */
export const fullWave = (rows: readonly DominoRow[]): number =>
  Math.max(...rows.map(({ count, delay }) => count + delay));

/** Cuántas fichas ya tumbaron a la siguiente. */
export const fallenCount = (rows: readonly DominoRow[], wave: number): number =>
  rows.reduce((sum, { count, delay }) => sum + Math.floor(clamp(wave - delay, 0, count)), 0);

/** Inclinación de una ficha recostada sobre la siguiente, según lo inclinada que esté esa. */
export function leanOn(next: number): number {
  const { height, thickness, pitch } = DOMINO;
  return next + Math.asin((pitch * Math.cos(next) - thickness) / height);
}

/** Inclinación de cada ficha de una fila, de 0, de pie, a un cuarto de vuelta, acostada. */
export function rowAngles({ count, delay }: DominoRow, wave: number, angles: Float32Array): void {
  const reached = clamp(wave - delay, 0, count);
  const front = Math.min(Math.floor(reached), count - 1);
  const isLast = front === count - 1;
  angles.fill(0, front + 1);
  // La última no tiene en qué apoyarse: cae hasta el piso.
  let angle = (reached - front) * (isLast ? Math.PI / 2 : leanOn(0));
  angles[front] = angle;
  for (let i = front - 1; i >= 0; i--) {
    angle = leanOn(angle);
    angles[i] = angle;
  }
}

export function isInCheckMark(column: number, row: number): boolean {
  const distanceTo = (
    [ax, ay]: readonly [number, number],
    [bx, by]: readonly [number, number],
  ): number => {
    const [dx, dy] = [bx - ax, by - ay];
    const along = clamp(((column - ax) * dx + (row - ay) * dy) / (dx * dx + dy * dy));
    return Math.hypot(column - ax - along * dx, row - ay - along * dy);
  };
  const [start, corner, end] = CHECK_MARK;
  return Math.min(distanceTo(start, corner), distanceTo(corner, end)) < CHECK_WIDTH;
}
