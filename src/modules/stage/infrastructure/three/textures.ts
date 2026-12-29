import * as THREE from "three";

import { seededRandom } from "@/shared/kernel/random";

type Draw = (canvas: CanvasRenderingContext2D, width: number, height: number) => void;

export function canvasTexture(width: number, height: number, draw: Draw): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Este navegador no puede dibujar texturas");
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function repeating<T extends THREE.Texture>(texture: T): T {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Texto centrado que se achica hasta caber en su letrero. */
export function labelTexture(
  text: string,
  { color = "#0b0c0e", weight = 650, fontSize = 208 } = {},
): THREE.CanvasTexture {
  return canvasTexture(1024, 256, (canvas, width, height) => {
    let size = fontSize;
    do {
      canvas.font = `${weight} ${size}px Geist, sans-serif`;
      size -= 4;
    } while (canvas.measureText(text).width > width * 0.92);
    canvas.fillStyle = color;
    canvas.textAlign = "center";
    canvas.textBaseline = "middle";
    canvas.fillText(text, width / 2, height / 2 + 6);
  });
}

/** Grano fino para que el metal y el plástico no se vean perfectos. */
export function grainTexture(): THREE.DataTexture {
  const random = seededRandom(7);
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const value = 150 + random() * 105;
    pixels.set([value, value, value, 255], i * 4);
  }
  const grain = repeating(new THREE.DataTexture(pixels, size, size));
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.repeat.set(9, 9);
  grain.needsUpdate = true;
  return grain;
}

/** Cartón de una caja de envío: fibras, las ondas que se marcan por debajo y la cinta. */
export function cardboard(): THREE.MeshPhysicalMaterial {
  const random = seededRandom(3);
  const map = canvasTexture(512, 512, (canvas, width, height) => {
    canvas.fillStyle = "#b98a58";
    canvas.fillRect(0, 0, width, height);
    for (let y = 0; y < height; y += 8) {
      canvas.fillStyle = `rgb(60 34 12 / ${0.05 + random() * 0.05})`;
      canvas.fillRect(0, y, width, 3);
    }
    for (let i = 0; i < 3200; i++) {
      canvas.fillStyle = random() > 0.5 ? "rgb(255 235 205 / 0.09)" : "rgb(70 40 15 / 0.11)";
      canvas.fillRect(random() * width, random() * height, 6 + random() * 40, 1);
    }
    // La cinta tapa las ondas y deja ver su borde.
    canvas.fillStyle = "rgb(228 205 168 / 0.9)";
    canvas.fillRect(width * 0.41, 0, width * 0.18, height);
    canvas.fillStyle = "rgb(90 60 30 / 0.35)";
    for (const edge of [0.41, 0.587]) canvas.fillRect(width * edge, 0, 2, height);
  });
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: map,
    bumpScale: 1.4,
    roughness: 0.78,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color("#f0d3ab"),
  });
}

/** Parte un texto en renglones que caben en `width`, con la letra que tenga puesta el lienzo. */
export function wrapText(
  canvas: CanvasRenderingContext2D,
  text: string,
  width: number,
): readonly string[] {
  return text.split(" ").reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    const next = last === undefined ? word : `${last} ${word}`;
    if (last !== undefined && canvas.measureText(next).width <= width)
      return [...lines.slice(0, -1), next];
    return last === undefined ? [word] : [...lines, word];
  }, []);
}

export function aluminium(
  color = "#d3d6d9",
  overrides: THREE.MeshPhysicalMaterialParameters = {},
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 1,
    roughness: 0.42,
    roughnessMap: grainTexture(),
    ...overrides,
  });
}
