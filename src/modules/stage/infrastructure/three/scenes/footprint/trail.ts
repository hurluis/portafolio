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

export const STEPS: readonly Step[] = Array.from({ length: STEP_COUNT }, (_, i) => {
  const left = i % 2 === 1;
  return {
    x: left ? -0.42 : 0.42,
    z: 1.1 - i * 1.45,
    turn: left ? 0.12 : -0.12,
    left,
    at: i ? 0.03 + i * 0.075 : -0.3,
  };
});

export const stepAt = (index: number): Step => {
  const step = STEPS[index % STEP_COUNT];
  if (!step) throw new Error("No hay huellas");
  return step;
};

const TOES = [
  [-0.155, 0.9, 0.08, 0.096],
  [0.005, 0.925, 0.048, 0.06],
  [0.108, 0.892, 0.043, 0.053],
  [0.198, 0.838, 0.04, 0.048],
  [0.275, 0.765, 0.036, 0.042],
] as const;

/** Planta de un pie derecho, con el talón en el origen y los dedos hacia arriba. */
function drawFoot(canvas: CanvasRenderingContext2D, size: number): void {
  const oval = (x: number, y: number, rx: number, ry: number, tilt: number) => {
    canvas.beginPath();
    canvas.ellipse(x * size, -y * size, rx * size, ry * size, tilt, 0, 7);
    canvas.fill();
  };
  oval(0, 0.15, 0.155, 0.155, 0);
  oval(0.01, 0.63, 0.235, 0.135, 0.16);
  for (const [x, y, rx, ry] of TOES) oval(x, y, rx, ry, 0.1);

  const s = size;
  canvas.beginPath();
  canvas.moveTo(-0.15 * s, -0.17 * s);
  canvas.bezierCurveTo(-0.13 * s, -0.34 * s, -0.02 * s, -0.4 * s, -0.2 * s, -0.6 * s);
  canvas.lineTo(0.235 * s, -0.6 * s);
  canvas.bezierCurveTo(0.24 * s, -0.42 * s, 0.17 * s, -0.3 * s, 0.155 * s, -0.15 * s);
  canvas.fill();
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
  canvas.fillStyle = "#fff";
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
  const edge = boxBlur(foot, width, height, 4);
  const pressure = boxBlur(foot, width, height, 15);
  const heights = Uint16Array.from({ length: width * height }, (_, i) => {
    const [near, wide] = [edge[i] ?? 0, pressure[i] ?? 0];
    const sunk = -near * (0.03 + 0.055 * wide);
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
      return (foot[row * width + column] ?? 0) > 0.5;
    },
  };
}
