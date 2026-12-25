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

/** Cartón de una caja de envío, con su cinta. */
export function cardboard(): THREE.CanvasTexture {
  const random = seededRandom(3);
  return canvasTexture(256, 256, (canvas, width, height) => {
    canvas.fillStyle = "#c1905c";
    canvas.fillRect(0, 0, width, height);
    for (let i = 0; i < 900; i++) {
      canvas.fillStyle = random() > 0.5 ? "rgb(255 235 205 / 0.07)" : "rgb(70 40 15 / 0.08)";
      canvas.fillRect(random() * width, random() * height, 8 + random() * 26, 1);
    }
    canvas.fillStyle = "rgb(236 214 178 / 0.85)";
    canvas.fillRect(width * 0.41, 0, width * 0.18, height);
  });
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
