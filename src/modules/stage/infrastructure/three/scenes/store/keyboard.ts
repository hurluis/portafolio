import * as THREE from "three";

import { roundedPlate, roundedRectShape } from "../../geometry";
import { canvasTexture } from "../../textures";

type Key = string | readonly [label: string, width: number];

/** Teclado latinoamericano. Cada fila suma 14,5 teclas de ancho. */
const ROWS: readonly { readonly height: number; readonly keys: readonly Key[] }[] = [
  {
    height: 0.55,
    keys: ["esc", ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`), ""].map((label): Key => [
      label,
      14.5 / 14,
    ]),
  },
  { height: 1, keys: ["|", ..."1234567890", "'", "¿", ["⌫", 1.5]] },
  { height: 1, keys: [["⇥", 1.5], ..."QWERTYUIOP", "´", "+", "}"] },
  { height: 1, keys: [["⇪", 1.8], ..."ASDFGHJKLÑ", "{", ["↩", 1.7]] },
  { height: 1, keys: [["⇧", 1.3], "<", ..."ZXCVBNM", ",", ".", "-", ["⇧", 2.2]] },
  {
    height: 1,
    keys: ["fn", "⌃", "⌥", ["⌘", 1.25], ["", 5.05], ["⌘", 1.25], "⌥", "←", "↑", "→"],
  },
];

const UNIT = 0.181;
const GAP = 0.02;
const WIDTH = 14.5 * UNIT;
const HEIGHT = 5.55 * UNIT;

interface PlacedKey {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly x: number;
  readonly y: number;
}

function placeKeys(): readonly PlacedKey[] {
  let top = HEIGHT / 2;
  return ROWS.flatMap(({ height, keys }) => {
    let left = -WIDTH / 2;
    const y = top - (height * UNIT) / 2;
    top -= height * UNIT;
    return keys.map((key) => {
      const [label, width] = typeof key === "string" ? [key, 1] : key;
      const x = left + (width * UNIT) / 2;
      left += width * UNIT;
      return { label, width, height, x, y };
    });
  });
}

export function keyboard(compact: boolean): THREE.Group {
  const group = new THREE.Group();
  const well = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedRectShape(WIDTH + 0.04, HEIGHT + 0.04, 0.05), 8),
    new THREE.MeshStandardMaterial({ color: "#0b0c0d", roughness: 0.9 }),
  );
  well.receiveShadow = true;
  group.add(well);

  const keys = placeKeys();
  const plastic = new THREE.MeshPhysicalMaterial({
    color: "#17191b",
    roughness: 0.62,
    clearcoat: 0.15,
    clearcoatRoughness: 0.5,
  });
  const matrix = new THREE.Matrix4();
  // Las teclas del mismo tamaño se dibujan en una sola llamada.
  for (const same of Map.groupBy(keys, (key) => `${key.width.toFixed(2)}x${key.height}`).values()) {
    const [first] = same;
    if (!first) continue;
    const cap = roundedPlate(first.width * UNIT - GAP, first.height * UNIT - GAP, 0.022, 0.028, {
      bevel: 0.007,
      bevelSegments: compact ? 1 : 2,
    });
    const caps = new THREE.InstancedMesh(cap, plastic, same.length);
    same.forEach(({ x, y }, i) => caps.setMatrixAt(i, matrix.makeTranslation(x, y, 0.012)));
    caps.castShadow = caps.receiveShadow = true;
    group.add(caps);
  }
  group.add(legends(keys));
  return group;
}

function legends(keys: readonly PlacedKey[]): THREE.Mesh {
  const scale = 2048 / WIDTH;
  const print = canvasTexture(2048, Math.round(HEIGHT * scale), (canvas, width, height) => {
    canvas.fillStyle = "#e9ece8";
    canvas.textAlign = "center";
    canvas.textBaseline = "middle";
    for (const key of keys) {
      const size = key.height < 1 ? 20 : key.label.length > 1 ? 28 : 42;
      canvas.font = `500 ${size}px Geist, sans-serif`;
      canvas.fillText(key.label, key.x * scale + width / 2, height / 2 - key.y * scale);
    }
  });
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH, HEIGHT),
    new THREE.MeshBasicMaterial({
      map: print,
      transparent: true,
      depthWrite: false,
      color: "#c9cdc9",
    }),
  );
  sheet.position.z = 0.0275;
  return sheet;
}
