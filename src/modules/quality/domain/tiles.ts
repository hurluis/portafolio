/** Medidas de una ficha de dominó vista desde arriba y del espacio que ocupa. */
const TILE = { width: 7, height: 12 } as const;
const CELL = { width: 10, height: 15 } as const;

/** Tamaño del tablero donde caben todas las fichas, en columnas de `rows`. */
export const boardSize = (total: number, rows: number) => ({
  width: Math.ceil(total / rows) * CELL.width - (CELL.width - TILE.width),
  height: rows * CELL.height - (CELL.height - TILE.height),
});

/** Trazo de un grupo de fichas seguidas. Se llenan de arriba hacia abajo y luego a la derecha. */
export const tilesPath = (start: number, count: number, rows: number): string =>
  Array.from({ length: count }, (_, index) => {
    const tile = start + index;
    const x = Math.floor(tile / rows) * CELL.width;
    const y = (tile % rows) * CELL.height;
    return `M${x} ${y}h${TILE.width}v${TILE.height}h-${TILE.width}z`;
  }).join("");
