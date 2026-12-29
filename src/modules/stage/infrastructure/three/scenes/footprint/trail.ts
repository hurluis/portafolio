import * as THREE from "three";

/** El camino de huellas: dónde está cada una y en qué momento del recorrido se pisa. */
export const STEP_COUNT = 6;
const FOOT_LENGTH = 1.4;
/** Zona del suelo que ocupan las huellas, y píxeles por unidad de la imagen donde se dibujan. */
export const TRAIL = { x: -1.6, z: -8.4, width: 3.2, length: 10.8 } as const;
const PIXELS_PER_UNIT = 190;

export interface Step {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly left: boolean;
  /** Avance en que el pie toca el suelo. La primera ya está puesta al llegar. */
  readonly at: number;
}

/** Nadie camina parejo: a cada paso el pie cae un poco corrido y girado. */
const WOBBLE = [0.01, -0.03, 0.035, 0.015, -0.03, 0.02] as const;

export const STEPS: readonly Step[] = WOBBLE.map((wobble, i) => {
  const left = i % 2 === 1;
  const side = left ? -1 : 1;
  return {
    x: side * 0.37 + wobble,
    z: 1.1 - i * 1.45 + wobble * 1.4,
    // La punta mira un poco hacia afuera, como al andar.
    turn: side * 0.11 + wobble,
    left,
    at: i ? 0.03 + i * 0.075 : -0.3,
  };
});

export const stepAt = (index: number): Step => {
  const step = STEPS[index % STEP_COUNT];
  if (!step) throw new Error("No hay huellas");
  return step;
};

type Spot = readonly [x: number, y: number];

/** Contorno de una planta derecha: talón en el origen, dedos hacia arriba y el arco a la izquierda. */
const SOLE: readonly Spot[] = [
  [0.01, 0],
  [0.105, 0.03],
  [0.132, 0.14],
  [0.118, 0.3],
  [0.142, 0.46],
  [0.186, 0.62],
  [0.165, 0.72],
  [0.06, 0.78],
  [-0.08, 0.8],
  [-0.185, 0.765],
  [-0.205, 0.68],
  [-0.15, 0.565],
  [-0.03, 0.475],
  [0.022, 0.38],
  [-0.01, 0.28],
  [-0.092, 0.2],
  [-0.115, 0.11],
  [-0.08, 0.025],
];
/** Donde el pie carga el peso: talón, base del dedo gordo y borde de afuera. */
const LOADS = [
  [0.008, 0.12, 0.15],
  [-0.1, 0.69, 0.14],
  [0.085, 0.655, 0.14],
] as const;
const TOES = [
  [-0.138, 0.91, 0.06, 0.074, -0.08],
  [-0.026, 0.945, 0.034, 0.046, 0.02],
  [0.054, 0.918, 0.031, 0.041, 0.12],
  [0.126, 0.872, 0.029, 0.037, 0.24],
  [0.186, 0.808, 0.028, 0.034, 0.38],
] as const;

/** Un pie derecho descalzo: gris donde apenas toca, blanco donde pesa. */
function drawFoot(canvas: CanvasRenderingContext2D, size: number): void {
  const press = (x: number, y: number, radius: number, edge: number) => {
    const glow = canvas.createRadialGradient(
      x * size,
      -y * size,
      0,
      x * size,
      -y * size,
      radius * size,
    );
    glow.addColorStop(0, "#fff");
    glow.addColorStop(1, `rgb(255 255 255 / ${edge})`);
    canvas.fillStyle = glow;
  };
  canvas.beginPath();
  SOLE.forEach(([x, y], i) => {
    const [nextX, nextY] = SOLE[(i + 1) % SOLE.length] ?? [x, y];
    const middle = [((x + nextX) / 2) * size, (-(y + nextY) / 2) * size] as const;
    canvas.quadraticCurveTo(x * size, -y * size, ...middle);
  });
  canvas.closePath();
  canvas.fillStyle = "rgb(255 255 255 / 0.58)";
  canvas.fill();
  for (const [x, y, radius] of LOADS) {
    press(x, y, radius, 0);
    canvas.fill();
  }
  for (const [x, y, rx, ry, tilt] of TOES) {
    press(x, y, ry, 0.55);
    canvas.beginPath();
    canvas.ellipse(x * size, -y * size, rx * size, ry * size, tilt, 0, 7);
    canvas.fill();
  }
}

/** Promedio de los vecinos en un cuadrado, hecho dos veces: se parece a un desenfoque suave. */
function boxBlur(source: Float32Array, width: number, height: number, radius: number) {
  const window = radius * 2 + 1;
  const result = source.slice();
  const buffer = new Float32Array(source.length);
  const sweep = (
    from: Float32Array,
    to: Float32Array,
    line: number,
    step: number,
    size: number,
  ) => {
    let sum = 0;
    for (let i = -radius; i < size; i++) {
      if (i + radius < size) sum += from[line + (i + radius) * step] ?? 0;
      if (i - radius - 1 >= 0) sum -= from[line + (i - radius - 1) * step] ?? 0;
      if (i >= 0) to[line + i * step] = sum / window;
    }
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < height; y++) sweep(result, buffer, y * width, 1, width);
    for (let x = 0; x < width; x++) sweep(buffer, result, x, width, height);
  }
  return result;
}

export interface Footprints {
  /** Cuánto baja o sube el suelo en cada punto. */
  readonly depth: THREE.DataTexture;
  contains(x: number, z: number): boolean;
}

/** El pie hundido, con el borde de tierra que se levanta alrededor. */
export function footprints(): Footprints {
  const width = Math.round(TRAIL.width * PIXELS_PER_UNIT);
  const height = Math.round(TRAIL.length * PIXELS_PER_UNIT);
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  const canvas = element.getContext("2d", { willReadFrequently: true });
  if (!canvas) throw new Error("Este navegador no puede dibujar las huellas");
  canvas.fillStyle = "#000";
  canvas.fillRect(0, 0, width, height);
  for (const step of STEPS) {
    canvas.save();
    canvas.translate(
      (step.x - TRAIL.x) * PIXELS_PER_UNIT,
      (step.z + 0.65 - TRAIL.z) * PIXELS_PER_UNIT,
    );
    canvas.rotate(step.turn);
    if (step.left) canvas.scale(-1, 1);
    drawFoot(canvas, FOOT_LENGTH * PIXELS_PER_UNIT);
    canvas.restore();
  }

  const pixels = canvas.getImageData(0, 0, width, height).data;
  const foot = Float32Array.from({ length: width * height }, (_, i) => (pixels[i * 4] ?? 0) / 255);
  const edge = boxBlur(foot, width, height, 3);
  const pressure = boxBlur(foot, width, height, 15);
  const heights = Uint16Array.from({ length: width * height }, (_, i) => {
    const [near, wide] = [edge[i] ?? 0, pressure[i] ?? 0];
    const sunk = -near * (0.04 + 0.06 * wide);
    return THREE.DataUtils.toHalfFloat(sunk + Math.max(0, wide - near) * 0.05);
  });
  const depth = new THREE.DataTexture(heights, width, height, THREE.RedFormat, THREE.HalfFloatType);
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  depth.needsUpdate = true;

  return {
    depth,
    contains(x, z) {
      const column = Math.floor((x - TRAIL.x) * PIXELS_PER_UNIT);
      const row = Math.floor((z - TRAIL.z) * PIXELS_PER_UNIT);
      if (column < 0 || column >= width || row < 0 || row >= height) return false;
      return (foot[row * width + column] ?? 0) > 0.3;
    },
  };
}
