import * as THREE from "three";

import { castAndReceive, roundedPlate } from "../../geometry";
import { canvasTexture } from "../../textures";
import {
  BAR_PARTS,
  CARD_PARTS,
  CODE,
  CUTOUTS,
  SCREEN,
  SCREENSHOT,
  TABLES,
  type Cutout,
} from "./store-content";

export interface Layer {
  readonly group: THREE.Group;
  /** Animación propia de la capa, entre 0 y 1. */
  play?(amount: number): void;
}

const slab = (map: THREE.Texture, clearcoat = 0.7) =>
  new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat, clearcoatRoughness: 0.18 });

function sheet(texture: THREE.Texture, thickness = 0.045, bevel = 0.01): THREE.Mesh {
  const plate = roundedPlate(SCREEN.width, SCREEN.height, 0.045, thickness, { bevel });
  return castAndReceive(new THREE.Mesh(plate, slab(texture)));
}

function layerOf(...parts: THREE.Object3D[]): THREE.Group {
  const group = new THREE.Group();
  group.add(...parts);
  return group;
}

/** La portada real, cortada en piezas que se separan. */
export function interfaceLayer(screenshot: THREE.Texture<HTMLImageElement>): Layer {
  const { width, height } = SCREENSHOT;
  // Debajo de cada pieza se borra el original para que no se vea doble cuando flota.
  const without = (parts: readonly Cutout[]) =>
    canvasTexture(width, height, (canvas) => {
      canvas.drawImage(screenshot.image, 0, 0, width, height);
      for (const part of parts) {
        const sample = [Math.min(part.x + part.width + 3, width - 2), part.y + 2] as const;
        const [r, g, b] = canvas.getImageData(...sample, 1, 1).data;
        canvas.fillStyle = `rgb(${r},${g},${b})`;
        canvas.fillRect(part.x - 1, part.y - 1, part.width + 2, part.height + 2);
      }
    });
  const skins = { bar: without(BAR_PARTS), card: without(CARD_PARTS) };
  const paper = canvasTexture(8, 8, (canvas) => {
    canvas.fillStyle = "#eef0f2";
    canvas.fillRect(0, 0, 8, 8);
  });

  const pieces = CUTOUTS.map((part) => {
    const w = (part.width / width) * SCREEN.width;
    const h = (part.height / height) * SCREEN.height;
    const radius = Math.max(0.004, Math.min((part.radius / width) * SCREEN.width, h / 2 - 0.001));
    const plate = roundedPlate(w, h, radius, 0.014, {
      bevel: 0.003,
      bevelSegments: 2,
      uvRect: [
        part.x / width,
        1 - (part.y + part.height) / height,
        (part.x + part.width) / width,
        1 - part.y / height,
      ],
    });
    const mesh = castAndReceive(
      new THREE.Mesh(plate, slab(part.skin ? skins[part.skin] : screenshot, 0.35)),
    );
    mesh.position.x = ((part.x + part.width / 2) / width - 0.5) * SCREEN.width;
    mesh.position.y = (0.5 - (part.y + part.height / 2) / height) * SCREEN.height;
    return { mesh, lift: part.lift };
  });

  return {
    group: layerOf(sheet(paper, 0.02, 0.005), ...pieces.map(({ mesh }) => mesh)),
    play(amount) {
      for (const { mesh, lift } of pieces) mesh.position.z = 0.012 + lift * (0.06 + amount * 1.7);
    },
  };
}

const TOKENS = /(\b(?:export|function|const|return)\b|`[^`]*`?|\d+|[{}()[\]=>;,.:+*$]+)/;
const INK = {
  comment: "#7f8d86",
  keyword: "#a6e34d",
  literal: "#ffd08a",
  symbol: "#8fa3a0",
  name: "#eef3ee",
};

function inkFor(token: string): string {
  if (token.startsWith("//")) return INK.comment;
  if (/^(export|function|const|return)$/.test(token)) return INK.keyword;
  if (/^[`\d]/.test(token)) return INK.literal;
  return /^[{}()[\]=>;,.:+*$]+$/.test(token) ? INK.symbol : INK.name;
}

export function codeLayer(): Layer {
  const page = canvasTexture(2048, 1280, (canvas, width, height) => {
    canvas.fillStyle = "#12171a";
    canvas.fillRect(0, 0, width, height);
    canvas.font = '500 50px "Geist Mono", monospace';
    canvas.textBaseline = "middle";
    CODE.forEach(({ text, indent }, line) => {
      const y = 205 + line * 98;
      canvas.fillStyle = "#4b5657";
      canvas.fillText(String(line + 1).padStart(2), 100, y);
      let x = 230 + indent * 62;
      for (const token of text.startsWith("//") ? [text] : text.split(TOKENS)) {
        canvas.fillStyle = inkFor(token);
        canvas.fillText(token, x, y);
        x += canvas.measureText(token).width;
      }
    });
  });
  return { group: layerOf(sheet(page)) };
}

const TABLE_SPOTS = [
  [-0.72, 0.42],
  [0.72, 0.42],
  [-0.72, -0.42],
  [0.72, -0.42],
] as const;
const RELATIONS = [
  [508, 340, 1540, 340],
  [508, 340, 508, 940],
  [508, 940, 1540, 940],
] as const;

export function dataLayer(): Layer {
  const board = canvasTexture(2048, 1280, (canvas, width, height) => {
    canvas.fillStyle = "#23282b";
    canvas.fillRect(0, 0, width, height);
    canvas.strokeStyle = "#8d979c";
    canvas.lineWidth = 9;
    canvas.lineJoin = "round";
    for (const [x1, y1, x2, y2] of RELATIONS) {
      canvas.beginPath();
      canvas.moveTo(x1, y1);
      canvas.lineTo(x2, y2);
      canvas.stroke();
    }
  });
  const tables = TABLES.map(({ name, fields }, i) => {
    const card = canvasTexture(1020, 640, (canvas, width, height) => {
      canvas.fillStyle = "#fbfdf8";
      canvas.fillRect(0, 0, width, height);
      canvas.fillStyle = "#17240c";
      canvas.fillRect(0, 0, width, 172);
      canvas.textBaseline = "middle";
      canvas.fillStyle = "#fff";
      canvas.font = "600 78px Geist, sans-serif";
      canvas.fillText(name, 56, 90);
      canvas.font = "450 68px Geist, sans-serif";
      fields.forEach((field, row) => {
        canvas.fillStyle = "#25311c";
        canvas.fillText(field, 56, 258 + row * 128);
        canvas.fillStyle = "#dfe7d6";
        canvas.fillRect(56, 318 + row * 128, 908, 4);
      });
    });
    const plate = roundedPlate(1.02, 0.64, 0.05, 0.05, { bevel: 0.012 });
    const table = castAndReceive(new THREE.Mesh(plate, slab(card)));
    const [x, y] = TABLE_SPOTS[i] ?? [0, 0];
    table.position.set(x, y, 0.05);
    return table;
  });
  return { group: layerOf(sheet(board), ...tables) };
}

const TEST_COUNT = 1400;
const TESTS_PER_ROW = 56;
const TEST_GAP = 0.0465;

/** Una luz por prueba: se encienden a medida que pasan. */
export function testsLayer(): Layer {
  const [waiting, passed] = [new THREE.Color("#1b3a25"), new THREE.Color("#a9ee3f")];
  const board = canvasTexture(2048, 1280, (canvas, width, height) => {
    canvas.fillStyle = "#101314";
    canvas.fillRect(0, 0, width, height);
    canvas.fillStyle = "#eef6e6";
    canvas.font = "600 96px Geist, sans-serif";
    canvas.textBaseline = "middle";
    canvas.fillText("Más de 1.400 pruebas", 100, 150);
    canvas.fillStyle = "#a9ee3f";
    canvas.fillRect(100, 226, 90, 8);
  });
  const lights = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.0155, 10, 6),
    new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 }),
    TEST_COUNT,
  );
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < TEST_COUNT; i++) {
    const x = -1.28 + (i % TESTS_PER_ROW) * TEST_GAP;
    const y = 0.42 - Math.floor(i / TESTS_PER_ROW) * TEST_GAP;
    lights.setMatrixAt(i, matrix.makeTranslation(x, y, 0.024));
    lights.setColorAt(i, waiting);
  }

  let lit = 0;
  return {
    group: layerOf(sheet(board), lights),
    play(amount) {
      const next = Math.round(amount * TEST_COUNT);
      if (next === lit) return;
      for (let i = Math.min(lit, next); i < Math.max(lit, next); i++)
        lights.setColorAt(i, next > lit ? passed : waiting);
      lit = next;
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    },
  };
}
