import * as THREE from "three";

import { lerp, progressIn } from "@/shared/kernel/interpolation";

import type { ProductId } from "../../../../application/ports";
import { castAndReceive } from "../../geometry";
import { aluminium } from "../../textures";

/** Silueta de un envase, del piso hacia arriba: [radio, renglón], en los píxeles de su foto. */
type Outline = readonly (readonly [radius: number, row: number])[];

interface Part {
  readonly outline: Outline;
  /** Sin material, la pieza lleva la etiqueta de la foto. */
  readonly material?: () => THREE.Material;
  /** Qué tan aplanada está abajo y arriba: 1 es redonda. */
  readonly depth?: readonly [bottom: number, top: number];
}

interface Packaging {
  /** El renglón de la foto donde el envase toca la mesa. */
  readonly floor: number;
  /** Alto en la escena, contando la tapa. */
  readonly height: number;
  readonly gloss: number;
  readonly parts: readonly Part[];
}

const plastic = (color: string, roughness: number, clearcoat = 0.3) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.35 });

/** Los envases reales del catálogo, medidos sobre las fotos de la tienda. */
const PACKAGING: Readonly<Record<ProductId, Packaging>> = {
  spray: {
    floor: 1236,
    height: 2.1,
    gloss: 0.7,
    parts: [
      {
        outline: [
          [0, 1236],
          [100, 1236],
          [112, 1231],
          [117, 1214],
          [117, 474],
          [113, 444],
          [103, 420],
          [94, 402],
        ],
      },
      {
        material: () => plastic("#c39bf0", 0.36),
        outline: [
          [94, 402],
          [98, 399],
          [98, 349],
          [95, 345],
          [89, 344],
          [89, 307],
          [86, 302],
          [79, 300],
          [76, 286],
          [66, 271],
          [48, 262],
          [28, 259],
          [0, 258],
        ],
      },
    ],
  },
  collagen: {
    floor: 1072,
    height: 1.08,
    gloss: 0.35,
    parts: [
      {
        material: () => plastic("#121213", 0.42),
        outline: [
          [0, 1072],
          [346, 1072],
          [365, 1062],
          [371, 1042],
          [371, 1000],
        ],
      },
      {
        outline: [
          [371, 1000],
          [371, 326],
        ],
      },
      {
        material: () => plastic("#121213", 0.42),
        outline: [
          [371, 326],
          [369, 316],
          [358, 308],
          [358, 301],
          [370, 299],
          [374, 293],
          [374, 202],
          [370, 189],
          [355, 183],
          [0, 181],
        ],
      },
    ],
  },
  gel: {
    floor: 957,
    height: 1.5,
    gloss: 0.5,
    parts: [
      {
        material: () => plastic("#e9eaec", 0.4),
        depth: [0.74, 0.74],
        outline: [
          [0, 957],
          [130, 957],
          [141, 950],
          [144, 936],
          [144, 797],
          [140, 789],
          [128, 786],
        ],
      },
      {
        depth: [0.74, 0.05],
        outline: [
          [140, 786],
          [149, 778],
          [172, 510],
          [196, 210],
          [196, 100],
          [189, 82],
          [170, 73],
          [0, 72],
        ],
      },
    ],
  },
  serum: {
    floor: 925,
    height: 1.46,
    gloss: 1,
    parts: [
      {
        outline: [
          [0, 925],
          [148, 925],
          [163, 918],
          [169, 902],
          [169, 502],
          [164, 488],
          [148, 480],
          [106, 478],
        ],
      },
      {
        material: () => aluminium("#cfd1d3", { roughness: 0.24 }),
        outline: [
          [104, 478],
          [108, 474],
          [110, 468],
          [110, 304],
          [107, 298],
          [66, 296],
        ],
      },
      {
        material: () => plastic("#e6dfcf", 0.5, 0.15),
        outline: [
          [66, 296],
          [69, 284],
          [61, 262],
          [57, 235],
          [55, 180],
          [55, 150],
          [50, 122],
          [38, 102],
          [20, 93],
          [0, 91],
        ],
      },
    ],
  },
  vitamins: {
    floor: 1124,
    height: 1.62,
    gloss: 1,
    parts: [
      {
        outline: [
          [0, 1124],
          [133, 1124],
          [147, 1113],
          [152, 1092],
          [152, 612],
          [146, 580],
          [126, 548],
          [102, 524],
          [84, 504],
          [76, 484],
        ],
      },
      {
        material: () => plastic("#3a1705", 0.15, 1),
        outline: [
          [76, 484],
          [76, 438],
        ],
      },
      {
        material: () => plastic("#141312", 0.55),
        outline: [
          [80, 440],
          [95, 438],
          [96, 432],
          [96, 322],
          [92, 315],
          [46, 313],
          [46, 290],
          [40, 255],
          [42, 215],
          [38, 188],
          [24, 173],
          [0, 169],
        ],
      },
    ],
  },
  mask: {
    floor: 893,
    height: 1.42,
    gloss: 0.5,
    parts: [
      {
        material: () => plastic("#ef7f90", 0.4),
        depth: [0.76, 0.76],
        outline: [
          [0, 893],
          [104, 893],
          [112, 887],
          [115, 874],
          [115, 746],
          [111, 738],
          [100, 734],
        ],
      },
      {
        depth: [0.76, 0.04],
        outline: [
          [113, 733],
          [129, 555],
          [169, 180],
          [182, 108],
          [182, 100],
          [0, 99],
        ],
      },
    ],
  },
};

/**
 * Una pieza de torno. La foto se proyecta de frente, y otra vez por detrás: así la etiqueta se lee
 * derecha desde los dos lados.
 */
function turned({ outline, depth }: Part, floor: number, scale: number): THREE.BufferGeometry {
  const profile = outline.map(([r, row]) => new THREE.Vector2(r * scale, (floor - row) * scale));
  const [bottom, top] = [profile[0]?.y ?? 0, profile.at(-1)?.y ?? 1];
  const geometry = new THREE.LatheGeometry(profile, 72, -Math.PI / 2);
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) {
    const halves = uv.getX(i) * 2;
    const back = halves > 1 ? 1 : 0;
    const height = progressIn(position.getY(i), bottom, top);
    uv.setXY(i, back + (1 - Math.cos((halves - back) * Math.PI)) / 2, height);
    if (depth) position.setZ(i, position.getZ(i) * lerp(...depth, height));
  }
  if (depth) geometry.computeVertexNormals();
  return geometry;
}

/** Un producto de la tienda, de pie sobre el origen y con la etiqueta hacia +z. */
export function shopProduct(id: ProductId, label: THREE.Texture): THREE.Group {
  const { floor, height, gloss, parts } = PACKAGING[id];
  const cap = parts.at(-1)?.outline.at(-1)?.[1] ?? 0;
  const scale = height / (floor - cap);
  label.wrapS = THREE.RepeatWrapping;
  const group = new THREE.Group();
  group.userData["height"] = height;
  for (const part of parts) {
    const material =
      part.material?.() ??
      new THREE.MeshPhysicalMaterial({
        map: label,
        roughness: 0.42,
        clearcoat: gloss,
        clearcoatRoughness: 0.18,
      });
    group.add(castAndReceive(new THREE.Mesh(turned(part, floor, scale), material)));
  }
  if (id === "spray") {
    const nozzle = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 20, 14),
      new THREE.MeshStandardMaterial({ color: "#a3123f", roughness: 0.4 }),
    );
    nozzle.position.set(0, (floor - 270) * scale, 0.125);
    group.add(nozzle);
  }
  return group;
}
