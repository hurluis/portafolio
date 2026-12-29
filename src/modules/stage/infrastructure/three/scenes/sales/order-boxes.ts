import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { clamp, damping, lerp } from "@/shared/kernel/interpolation";
import type { Random } from "@/shared/kernel/random";

import { canvasTexture, cardboard, labelTexture } from "../../textures";
import { drawBox, write } from "./screen-canvas";

const BOX = { width: 0.39, height: 0.2, depth: 0.39 } as const;
const COLUMN_STEP = 0.46;
const DROP_HEIGHT = 9;
/** Segundos que tarda en caer una caja, y hasta que deja de rebotar. */
const FALL = 0.5;
const SETTLED = FALL + 0.45;
/** Segundos que se mueve una pila cuando la tocan. */
const POKE = 1.1;
/** Brillo de una pila señalada y de las demás. */
const LIT = 1.75;
const DIMMED = 0.38;
/** El azul de la ventana apaga el cartón: se entibia un poco. */
const CARTON = new THREE.Color(1.1, 1, 0.86);

export interface OrderBoxes {
  readonly group: THREE.Group;
  /** Deja caer las cajas de los pedidos que ya entraron e ilumina la hora señalada. */
  update(frame: { arrived: number; hour: number | null; elapsed: number }): void;
  /** La pila da un saltito. */
  poke(hour: number): void;
  /** La hora de la pila que toca este rayo. */
  hourUnder(ray: THREE.Ray): number | null;
}

/** Tarjetas dobladas sobre la mesa con la primera hora, la del medio y la última. */
function hourCards(hours: readonly string[], columnX: (hour: number) => number) {
  const last = hours.length - 1;
  return [0, Math.round(last / 2), last].map((hour) => {
    const card = new THREE.Mesh(
      new RoundedBoxGeometry(1.2, 0.3, 0.02, 2, 0.008),
      new THREE.MeshStandardMaterial({ color: "#e9e4da", roughness: 0.85 }),
    );
    const text = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.28),
      new THREE.MeshStandardMaterial({
        map: labelTexture(hours[hour] ?? "", { weight: 600, fontSize: 200 }),
        transparent: true,
        roughness: 0.85,
      }),
    );
    text.position.z = 0.012;
    card.add(text);
    card.castShadow = card.receiveShadow = true;
    card.rotation.x = -0.45;
    // Un poco hacia adentro, para que la última no se salga del cuadro.
    card.position.set(columnX(hour) * 0.9, 0.14, 0.62);
    card.scale.y = 0.001;
    card.visible = false;
    return { card, hour };
  });
}

/** La etiqueta que aparece encima de la pila señalada: la hora y cuántos pedidos entraron. */
function hourTag() {
  const map = canvasTexture(384, 216, () => {});
  const canvas = map.image.getContext("2d");
  // Escribe profundidad para que el lente la vea a la distancia de las cajas y no la desenfoque.
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.765),
    new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4 }),
  );
  tag.visible = false;
  return {
    tag,
    say(hour: string, orders: number) {
      if (!canvas) return;
      canvas.clearRect(0, 0, 384, 216);
      drawBox(canvas, [4, 4, 376, 208], 36, { fill: "#f6f6f7" });
      write(canvas, String(orders), 192, 82, { size: 112, weight: 700, align: "center" });
      const quiet = { size: 50, weight: 550, color: "#4a4f54", align: "center" } as const;
      write(canvas, hour, 192, 168, quiet);
      map.needsUpdate = true;
    },
  };
}

/** Una caja por pedido, apilada en la hora en que entró: la pila es la gráfica del día. */
export function orderBoxes(
  ordersPerHour: readonly number[],
  hours: readonly string[],
  random: Random,
): OrderBoxes {
  const columns = ordersPerHour.length;
  const columnX = (hour: number) => (hour - (columns - 1) / 2) * COLUMN_STEP;
  // En el orden en que entraron: hora por hora y, dentro de cada una, de abajo hacia arriba.
  const boxes = ordersPerHour.flatMap((orders, hour) =>
    Array.from({ length: orders }, (_, level) => ({
      hour,
      level,
      x: columnX(hour) + (random() - 0.5) * 0.03,
      y: (level + 0.5) * BOX.height,
      z: (random() - 0.5) * 0.03,
      // Ninguna queda derecha, y la mitad mira para el otro lado: así no se repite la cinta.
      turn: (random() - 0.5) * 0.2 + (random() < 0.5 ? Math.PI : 0),
      tumble: (random() - 0.5) * 0.9,
      tint: 1.2 + random() * 0.3,
      /** Segundos desde que se soltó. */
      time: 0,
    })),
  );

  const mesh = new THREE.InstancedMesh(
    new RoundedBoxGeometry(BOX.width, BOX.height, BOX.depth, 2, 0.012),
    cardboard(),
    boxes.length,
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const { tag, say } = hourTag();
  const group = new THREE.Group();
  const cards = hourCards(hours, columnX);
  group.add(mesh, ...cards.map(({ card }) => card), tag);

  const light = ordersPerHour.map(() => 1);
  /** Segundos desde que tocaron cada pila. */
  const poked = ordersPerHour.map(() => POKE);
  const place = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const euler = new THREE.Euler();
  const rotation = new THREE.Quaternion();
  const full = new THREE.Vector3(1, 1, 1);
  const hidden = new THREE.Vector3(1e-4, 1e-4, 1e-4);
  const tint = new THREE.Color();
  const local = new THREE.Ray();
  const inverse = new THREE.Matrix4();
  const front = new THREE.Plane(new THREE.Vector3(0, 0, 1), -BOX.depth / 2);
  let tagged: number | null = null;

  function putBox(box: (typeof boxes)[number], i: number): void {
    const { hour, level, time } = box;
    const falling = clamp(time / FALL);
    const bounce = Math.max(0, time - FALL);
    const sinceTouch = poked[hour] ?? POKE;
    const shake = sinceTouch < POKE ? Math.exp(-sinceTouch * 4.5) : 0;
    const hop = Math.abs(Math.sin(sinceTouch * 12)) * shake * (level + 0.5) * BOX.height * 0.09;
    const y =
      box.y +
      (1 - falling * falling) * DROP_HEIGHT +
      Math.abs(Math.sin(bounce * 15)) * Math.exp(-bounce * 9) * 0.09 +
      hop;
    const twist = Math.sin(sinceTouch * 10) * shake * (level % 2 ? 0.3 : -0.3);
    euler.set(box.tumble * (1 - falling), box.turn + twist, box.tumble * (falling - 1));
    rotation.setFromEuler(euler);
    place.set(box.x, y, box.z);
    mesh.setMatrixAt(i, matrix.compose(place, rotation, time > 0 ? full : hidden));
  }

  boxes.forEach((box, i) => {
    putBox(box, i);
    mesh.setColorAt(i, tint.copy(CARTON).multiplyScalar(box.tint));
  });

  return {
    group,
    poke(hour) {
      poked[hour] = 0;
    },
    hourUnder(ray) {
      local.copy(ray).applyMatrix4(inverse.copy(group.matrixWorld).invert());
      if (!local.intersectPlane(front, place)) return null;
      const hour = Math.round(place.x / COLUMN_STEP + (columns - 1) / 2);
      const orders = ordersPerHour[hour];
      if (orders === undefined || place.y < 0) return null;
      return place.y < orders * BOX.height + 0.5 ? hour : null;
    },
    update({ arrived, hour, elapsed }) {
      const calm = poked.every((seconds) => seconds >= POKE);
      poked.forEach((seconds, i) => (poked[i] = Math.min(POKE, seconds + elapsed)));
      let moved = !calm;
      boxes.forEach((box, i) => {
        // Al devolverse, la caja sube por donde bajó.
        const time =
          i < arrived
            ? Math.min(SETTLED, box.time + elapsed)
            : Math.max(0, Math.min(FALL, box.time) - elapsed * 1.4);
        if (time === box.time && calm) return;
        box.time = time;
        putBox(box, i);
        moved = true;
      });
      if (moved) mesh.instanceMatrix.needsUpdate = true;

      const k = damping(9, elapsed);
      // Cada tarjeta se levanta con el primer pedido de su hora.
      const running = boxes[arrived - 1]?.hour ?? -1;
      for (const { card, hour: named } of cards) {
        const up = lerp(card.scale.y, named <= running ? 1 : 0.001, k);
        card.scale.y = up;
        card.visible = up > 0.01;
      }
      let changing = false;
      light.forEach((now, i) => {
        const goal = hour === null ? 1 : hour === i ? LIT : DIMMED;
        changing ||= Math.abs(goal - now) > 0.002;
        light[i] = lerp(now, goal, k);
      });
      if (changing) {
        boxes.forEach((box, i) =>
          mesh.setColorAt(i, tint.copy(CARTON).multiplyScalar(box.tint * (light[box.hour] ?? 1))),
        );
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      tag.visible = hour !== null;
      if (hour !== null && hour !== tagged) {
        const orders = ordersPerHour[hour] ?? 0;
        say(hours[hour] ?? "", orders);
        tag.position.set(columnX(hour), orders * BOX.height + 0.6, BOX.depth);
      }
      tagged = hour;
    },
  };
}
