import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { progressIn } from "@/shared/kernel/interpolation";
import type { Random } from "@/shared/kernel/random";

import { cardboard, labelTexture } from "../../textures";

const BOX = { width: 0.39, height: 0.2, depth: 0.39 } as const;
const COLUMN_STEP = 0.46;
const DROP_HEIGHT = 9;
/** Parte de la caída que tarda cada caja. */
const FALL_TIME = 0.09;

export interface OrderBoxes {
  readonly group: THREE.Group;
  /** De 0, sin pedidos, a 1, el día completo. */
  fall(amount: number): void;
}

/** Las horas, como letreros delante de las cajas: la primera, la del medio y la última. */
function hourLabels(
  hours: readonly string[],
  columns: number,
): readonly THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] {
  return hours.map((hour, i) => {
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.375),
      new THREE.MeshBasicMaterial({
        map: labelTexture(hour, { color: "#d9d3cc", weight: 550, fontSize: 170 }),
        transparent: true,
        depthWrite: false,
      }),
    );
    label.rotation.x = -0.75;
    // Un poco hacia adentro, para que ninguna quede detrás del teléfono o de la lámpara.
    const place = (i / (hours.length - 1) - 0.5) * (columns - 1) * COLUMN_STEP;
    label.position.set(place * 0.88, 0.16, 1.5);
    return label;
  });
}

/** Una caja por pedido, apilada en la hora en que entró: la pila es la gráfica del día. */
export function orderBoxes(
  ordersPerHour: readonly number[],
  hours: readonly string[],
  random: Random,
): OrderBoxes {
  const columns = ordersPerHour.length;
  const tallest = Math.max(...ordersPerHour);
  const boxes = ordersPerHour.flatMap((orders, hour) =>
    Array.from({ length: orders }, (_, level) => ({
      position: new THREE.Vector3(
        (hour - (columns - 1) / 2) * COLUMN_STEP + (random() - 0.5) * 0.03,
        (level + 0.5) * BOX.height,
        (random() - 0.5) * 0.03,
      ),
      turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (random() - 0.5) * 0.12, 0)),
      startsAt: ((hour / columns) * 0.74 + (level / tallest) * 0.24) * (1 - FALL_TIME),
    })),
  );

  const mesh = new THREE.InstancedMesh(
    new RoundedBoxGeometry(BOX.width, BOX.height, BOX.depth, 2, 0.012),
    new THREE.MeshStandardMaterial({ map: cardboard(), roughness: 0.82 }),
    boxes.length,
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const tint = new THREE.Color();
  boxes.forEach((_, i) => mesh.setColorAt(i, tint.setScalar(0.95 + random() * 0.25)));

  const labels = hourLabels(hours, columns);
  const group = new THREE.Group();
  group.add(mesh, ...labels);
  const place = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const full = new THREE.Vector3(1, 1, 1);
  const hidden = new THREE.Vector3(1e-4, 1e-4, 1e-4);
  return {
    group,
    fall(amount) {
      group.visible = amount > 0;
      labels.forEach((label, i) => {
        label.material.opacity = progressIn(amount, i * 0.3 + 0.25, i * 0.3 + 0.35) * 0.9;
      });
      boxes.forEach(({ position, turn, startsAt }, i) => {
        const time = progressIn(amount, startsAt, startsAt + FALL_TIME);
        place.copy(position).setY(position.y + (1 - time * time) * DROP_HEIGHT);
        mesh.setMatrixAt(i, matrix.compose(place, turn, time > 0 ? full : hidden));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
