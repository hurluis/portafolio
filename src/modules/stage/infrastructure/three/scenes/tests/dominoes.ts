import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { progressIn } from "@/shared/kernel/interpolation";
import type { Random } from "@/shared/kernel/random";

import {
  DOMINO,
  FIELD,
  isInCheckMark,
  rowAngles,
  type DominoRow,
} from "../../../../domain/domino-run";
import { castAndReceive } from "../../geometry";

const ROW_STEP = 0.27;
const COLORS = {
  body: "#3b3e45",
  back: "#d3d6d8",
  passed: "#22c55e",
  failed: "#ff3b20",
} as const;

export const columnX = (column: number): number =>
  (column - (FIELD.columns - 1) / 2) * DOMINO.pitch;
export const FIELD_DEPTH = FIELD.rows * ROW_STEP;

/** La ficha gira sobre su filo de abajo, del lado hacia el que cae. */
const dominoShape = (segments: number) =>
  new RoundedBoxGeometry(DOMINO.thickness, DOMINO.height, DOMINO.width, segments, 0.012).translate(
    -DOMINO.thickness / 2,
    DOMINO.height / 2,
    0,
  );

function glaze(color: string): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  });
  // Visto de lejos, el filo mide menos de un píxel: sin tope, su brillo parpadea como una línea de puntos.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight = min(outgoingLight, vec3(1.4));\n#include <opaque_fragment>",
    );
  };
  return material;
}
/** Mate, para que el reflejo de las luces no lave el dibujo visto desde arriba. */
const matte = () => new THREE.MeshPhysicalMaterial({ roughness: 0.62, specularIntensity: 0.45 });

/** Una cara distinta atrás: es la que queda a la vista cuando la ficha cae. */
const dominoMaterials = (back: THREE.Material) => {
  const body = glaze(COLORS.body);
  return [body, back, body, body, body, body];
};

export interface Dominoes {
  readonly group: THREE.Group;
  fall(wave: number): void;
  /** Cuánto se nota la falla en la ficha dañada, entre 0 y 1. */
  setFailure(amount: number): void;
  /** Brillo del visto bueno, entre 0 y 1. */
  setGlow(amount: number): void;
}

/** Una ficha por prueba. `faulty` es la columna, en la fila del medio, de la que falla. */
export function dominoes(
  rows: readonly DominoRow[],
  options: { faulty: number; compact: boolean; random: Random },
): Dominoes {
  const { faulty, compact, random } = options;
  const shape = dominoShape(compact ? 1 : 2);
  const places = rows.flatMap((row, z) =>
    Array.from({ length: row.count }, (_, i) => {
      const column = row.firstColumn + i;
      return {
        position: new THREE.Vector3(columnX(column), 0, (z - (rows.length - 1) / 2) * ROW_STEP),
        turn: (random() - 0.5) * 0.035,
        inCheck: isInCheckMark(column, z),
        faulty: row.firstColumn < 0 && column === faulty,
      };
    }),
  );

  const back = new THREE.Color(COLORS.back);
  const passed = new THREE.Color(COLORS.passed);
  const checkFace = matte();
  checkFace.emissive.copy(passed);
  const batches = [
    { items: places.filter(({ inCheck }) => !inCheck), back: matte(), fallen: back },
    {
      items: places.filter((place) => place.inCheck && !place.faulty),
      back: checkFace,
      fallen: passed,
    },
  ].map(({ items, back, fallen }) => {
    const mesh = new THREE.InstancedMesh(shape, dominoMaterials(back), items.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return { items, mesh, fallen };
  });

  const broken = places.find((place) => place.faulty);
  if (!broken) throw new Error("La ficha que falla no está en la fila del medio");
  const brokenBody = glaze(COLORS.body);
  const brokenFace = checkFace.clone();
  const brokenMesh = castAndReceive(
    new THREE.Mesh(shape, [brokenBody, brokenFace, brokenBody, brokenBody, brokenBody, brokenBody]),
  );
  const group = new THREE.Group();
  group.add(brokenMesh, ...batches.map(({ mesh }) => mesh));

  const angles = rows.map(({ count }) => new Float32Array(count));
  const angleOf = new Map<(typeof places)[number], number>();
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const full = new THREE.Vector3(1, 1, 1);
  const [dark, failed] = [new THREE.Color(COLORS.body), new THREE.Color(COLORS.failed)];
  const tint = new THREE.Color();
  let glow = 0;
  let drawn = Number.NaN;
  /** Pasar la prueba le da su color a la cara: de pie, todas son iguales. */
  const faceColor = (fallen: THREE.Color, angle: number) =>
    tint.lerpColors(back, fallen, progressIn(angle, 0.3, 1.1));

  return {
    group,
    fall(wave) {
      if (wave === drawn) return;
      drawn = wave;
      let next = 0;
      rows.forEach((row, z) => {
        const rowOfAngles = angles[z] ?? new Float32Array(row.count);
        rowAngles(row, wave, rowOfAngles);
        for (const angle of rowOfAngles) {
          const place = places[next++];
          if (place) angleOf.set(place, angle);
        }
      });
      for (const { items, mesh, fallen } of batches) {
        items.forEach((place, i) => {
          const angle = angleOf.get(place) ?? 0;
          rotation.setFromEuler(euler.set(0, place.turn, -angle));
          mesh.setMatrixAt(i, matrix.compose(place.position, rotation, full));
          mesh.setColorAt(i, faceColor(fallen, angle));
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
      brokenMesh.position.copy(broken.position);
      brokenMesh.rotation.z = -(angleOf.get(broken) ?? 0);
    },
    setFailure(amount) {
      brokenBody.color.lerpColors(dark, failed, amount);
      brokenBody.emissive.copy(failed);
      brokenBody.emissiveIntensity = amount * 0.9;
      brokenFace.color.copy(faceColor(passed, angleOf.get(broken) ?? 0)).lerp(failed, amount);
      brokenFace.emissive.lerpColors(passed, failed, amount);
      brokenFace.emissiveIntensity = Math.max(amount * 0.9, glow);
    },
    setGlow(amount) {
      glow = amount;
      checkFace.emissiveIntensity = amount;
    },
  };
}
