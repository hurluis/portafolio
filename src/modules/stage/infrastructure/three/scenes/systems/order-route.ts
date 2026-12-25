import { CatmullRomCurve3, Vector3 } from "three";

import { progressIn, smootherstep } from "@/shared/kernel/interpolation";

import type { SystemsLayout } from "./systems-layout";

/** Módulos por los que pasa un pedido, según su lugar en la caja. */
export const CATALOG = 0;
export const ORDERS = 2;
/** El que falla cuando el pedido ya llegó. */
export const FAULTY_MODULE = 3;

/** Dónde quedan los dos teléfonos: a la izquierda el del cliente y a la derecha el del dueño. */
export const CUSTOMER = new Vector3(-5.3, 0.09, 0.5);
export const OWNER = new Vector3(5.3, 0.09, 0.5);

const ON_BLOCK = 1.24;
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

export const CABLES = {
  in: cable([-4.5, 0.12, 0.55], [-3.7, 0.12, 0.95], [-2.8, 0.13, 0.62], [-1.72, 0.16, 0.81]),
  out: cable([1.72, 0.16, 0.81], [2.8, 0.13, 1.05], [3.7, 0.12, 0.62], [4.5, 0.12, 0.6]),
} as const;

export interface OrderRoute {
  /** Deja en `position` el lugar del pedido. */
  place(progress: number, position: Vector3): void;
}

/** El camino del pedido: por el cable, de módulo en módulo a saltos, y por el otro cable. */
export function orderRoute(layout: SystemsLayout): OrderRoute {
  const onBlock = (part: number) => layout.shelf(part).setY(ON_BLOCK);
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
