import { PHONE_SCREEN } from "../../phone";

/** Tamaño del lienzo de la pantalla: el doble de los puntos de un teléfono común. */
export const WIDTH = 720;
export const HEIGHT = Math.round((WIDTH * PHONE_SCREEN.height) / PHONE_SCREEN.width);

/** Dibujos de una línea, en una cuadrícula de 24 × 24. */
export const LINES = {
  menu: "M4 7h16M4 12h16M4 17h16",
  search: "M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.4 15.4 20 20",
  cart: "M3 5h2.2l2.4 10.5h9.8L20 8H6M9 19.4v.1M16.5 19.4v.1",
  check: "M5 12.5l4.5 4.5L19 7.5",
  bell: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2.2H4.4zM10 21h4",
  home: "M4 11.2 12 4l8 7.2V19a1 1 0 0 1-1 1h-4.6v-5.6H9.6V20H5a1 1 0 0 1-1-1z",
  orders:
    "M4 13.5 6 5h12l2 8.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13.5h4.6a3.4 3.4 0 0 0 6.8 0H20",
  product: "M4 5a1 1 0 0 1 1-1h7l8.2 8.2-8 8L4 12zM8.2 8.1v.1",
  chart: "M5 20v-8M12 20V4M19 20v-11",
} as const;

interface Ink {
  readonly size: number;
  readonly weight?: number;
  readonly color?: string;
  readonly align?: CanvasTextAlign;
  readonly family?: string;
}

/** Un renglón, con `y` en la mitad de su altura. */
export function write(
  canvas: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { size, weight = 450, color = "#1a1a1a", align = "left", family = "Geist" }: Ink,
): void {
  canvas.font = `${weight} ${size}px ${family}, Geist, sans-serif`;
  canvas.textAlign = align;
  canvas.textBaseline = "middle";
  canvas.fillStyle = color;
  canvas.fillText(text, x, y);
}

/** Un trazo de 24 × 24 llevado a `size`, centrado en el punto. */
export function drawIcon(
  canvas: CanvasRenderingContext2D,
  path: string,
  x: number,
  y: number,
  size: number,
  { color = "#1a1a1a", filled = false } = {},
): void {
  const shape = new Path2D(path);
  canvas.save();
  canvas.translate(x - size / 2, y - size / 2);
  canvas.scale(size / 24, size / 24);
  canvas.strokeStyle = canvas.fillStyle = color;
  canvas.lineWidth = 1.7;
  canvas.lineCap = canvas.lineJoin = "round";
  if (filled) canvas.fill(shape);
  else canvas.stroke(shape);
  canvas.restore();
}

export function drawBox(
  canvas: CanvasRenderingContext2D,
  [x, y, width, height]: readonly [number, number, number, number],
  radius: number,
  { fill, line }: { fill?: string; line?: string },
): void {
  canvas.beginPath();
  canvas.roundRect(x, y, width, height, radius);
  if (fill) {
    canvas.fillStyle = fill;
    canvas.fill();
  }
  if (line) {
    canvas.strokeStyle = line;
    canvas.lineWidth = 2;
    canvas.stroke();
  }
}
