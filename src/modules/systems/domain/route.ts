/** Lugar y tamaño de una pieza en el dibujo. */
export type Area = readonly [left: number, top: number, width: number, height: number];

/** Mitad del tramo que comparten dos lados, o nada si no quedan de frente. */
function facing(startA: number, sizeA: number, startB: number, sizeB: number): number | null {
  const start = Math.max(startA, startB);
  const end = Math.min(startA + sizeA, startB + sizeB);
  return end > start ? (start + end) / 2 : null;
}

/**
 * Trazo que une dos piezas: recto si quedan de frente y, si no, baja, cruza y vuelve a bajar.
 * Para cruzar así, la segunda pieza debe estar más abajo que la primera.
 */
export function route(from: Area, to: Area): string {
  const [left, top, width, height] = from;
  const [toLeft, toTop, toWidth, toHeight] = to;

  const x = facing(left, width, toLeft, toWidth);
  if (x !== null)
    return toTop > top ? `M${x} ${top + height}V${toTop}` : `M${x} ${top}V${toTop + toHeight}`;

  const y = facing(top, height, toTop, toHeight);
  if (y !== null)
    return toLeft > left ? `M${left + width} ${y}H${toLeft}` : `M${left} ${y}H${toLeft + toWidth}`;

  const middle = (top + height + toTop) / 2;
  return `M${left + width / 2} ${top + height}V${middle}H${toLeft + toWidth / 2}V${toTop}`;
}
