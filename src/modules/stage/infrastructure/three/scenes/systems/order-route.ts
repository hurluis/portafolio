import { CatmullRomCurve3, Vector3 } from "three";

import { progressIn, smootherstep } from "@/shared/kernel/interpolation";

import { PHONE } from "../../phone";
import type { SystemsLayout } from "./systems-layout";

/** Módulos por los que pasa un pedido, según su lugar en la caja. */
export const CATALOG = 0;
export const ORDERS = 2;
/** El que falla cuando el pedido ya llegó. */
export const FAULTY_MODULE = 3;

/** Dónde quedan los dos teléfonos: a la izquierda el del cliente y a la derecha el del dueño. */
export const CUSTOMER = new Vector3(-5.3, 0.09, 0.5);
export const OWNER = new Vector3(5.3, 0.09, 0.5);

export const PHONE_SCALE = 1.75;
/** Cuánto gira cada teléfono sobre la mesa. */
export const PHONE_TURN = 0.12;

const ON_BLOCK = 1.24;
/** La caja se para detrás del nombre del bloque, para que se pueda leer. */
const BEHIND_LABEL = 0.42;
const ON_CABLE = 0.32;
const TRAY_EDGE = 1.95;

/** Cuándo empieza y termina cada tramo, en avance del recorrido. */
export const TIMES = {
  departs: 0.08,
  ordersReceives: 0.225,
  catalogAnswers: 0.36,
  ordersWrites: 0.475,
  delivered: 0.6,
  fails: 0.665,
  splits: [0.79, 0.88],
  serviceFails: 0.95,
} as const;

const cable = (...points: readonly (readonly [number, number, number])[]) =>
  new CatmullRomCurve3(points.map((point) => new Vector3(...point)));

/** El puerto del teléfono, en la mitad del borde de abajo, y un punto derecho hacia afuera. */
function port(at: Vector3, turn: number, away: number): readonly [number, number, number] {
  const reach = (PHONE.height * PHONE_SCALE) / 2 + away;
  return [at.x + Math.sin(turn) * reach, 0.08, at.z + Math.cos(turn) * reach];
}

/** Los cables salen del puerto de cada teléfono y entran a la caja de la tienda. */
export const CABLES = {
  in: cable(
    port(CUSTOMER, PHONE_TURN, 0),
    port(CUSTOMER, PHONE_TURN, 0.45),
    [-4.1, 0.05, 2.75],
    [-3.1, 0.05, 1.5],
    [-2.3, 0.12, 0.86],
    [-1.9, 0.16, 0.81],
  ),
  out: cable(
    [1.9, 0.16, 0.81],
    [2.3, 0.12, 0.86],
    [3.1, 0.05, 1.5],
    [4.1, 0.05, 2.75],
    port(OWNER, -PHONE_TURN, 0.45),
    port(OWNER, -PHONE_TURN, 0),
  ),
} as const;

export interface OrderRoute {
  /** Deja en `position` el lugar del pedido. */
  place(progress: number, position: Vector3): void;
}

/** El camino del pedido: por el cable, de módulo en módulo a saltos, y por el otro cable. */
export function orderRoute(layout: SystemsLayout): OrderRoute {
  const onBlock = (part: number) => {
    const shelf = layout.shelf(part);
    return shelf.setY(ON_BLOCK).setZ(shelf.z - BEHIND_LABEL);
  };
  const orders = onBlock(ORDERS);
  const catalog = onBlock(CATALOG);
  const enter = new Vector3(-TRAY_EDGE, ON_CABLE, 0.81);
  const leave = new Vector3(TRAY_EDGE, ON_CABLE, 0.81);

  type Step = (amount: number, position: Vector3) => void;
  const ride =
    (path: CatmullRomCurve3): Step =>
    (amount, position) => {
      path.getPointAt(smootherstep(amount), position);
      position.y += ON_CABLE - 0.13;
    };
  const hop =
    (from: Vector3, to: Vector3, height: number): Step =>
    (amount, position) => {
      position.lerpVectors(from, to, amount);
      position.y += Math.sin(amount * Math.PI) * height;
    };
  const steps: readonly (readonly [start: number, end: number, step: Step])[] = [
    [TIMES.departs, 0.195, ride(CABLES.in)],
    [0.195, TIMES.ordersReceives, hop(enter, orders, 0.7)],
    [0.33, TIMES.catalogAnswers, hop(orders, catalog, 0.8)],
    [0.445, TIMES.ordersWrites, hop(catalog, orders, 0.8)],
    [0.5, 0.535, hop(orders, leave, 1.5)],
    [0.535, TIMES.delivered, ride(CABLES.out)],
  ];

  return {
    place(progress, position) {
      const [start, end, move] =
        steps.findLast(([from]) => progress >= from) ?? (steps[0] as (typeof steps)[number]);
      move(progressIn(progress, start, end), position);
    },
  };
}
