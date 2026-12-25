import { Vector3 } from "three";

import { clamp } from "@/shared/kernel/interpolation";

export const BLOCK_SIDE = 1.42;
export const BLOCK_HEIGHT = 0.66;
export const BLOCK_GAP = 0.2;
/** Altura a la que corren los tubos. */
export const TUBE_HEIGHT = 0.33;

const FULL_TURN = Math.PI * 2;

/** El camino más corto entre dos ángulos, con signo. */
export const shortestTurn = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export interface SystemsLayout {
  /** Velocidad angular equivalente a una unidad por segundo sobre el anillo. */
  readonly meanRadius: number;
  onRing(angle: number, target?: Vector3): Vector3;
  /** Lugar de un servicio alrededor del anillo. */
  seat(part: number): Vector3;
  /** Lugar de un módulo dentro de la caja del monolito. */
  shelf(part: number): Vector3;
  /** Ángulo del anillo donde se conecta un servicio. */
  mouth(part: number): number;
  /** Punto donde el tubo entra al bloque. */
  door(part: number): Vector3;
}

export function systemsLayout(parts: number, upright: boolean): SystemsLayout {
  const ring = upright ? { x: 1.65, z: 2.75 } : { x: 2.15, z: 2 };
  const orbit = upright ? { x: 3.05, z: 5.1 } : { x: 4.35, z: 4.1 };

  const onRing = (angle: number, target = new Vector3()) =>
    target.set(Math.cos(angle) * ring.x, TUBE_HEIGHT, Math.sin(angle) * ring.z);

  const seats = Array.from({ length: parts }, (_, part) => {
    const angle = (part / parts) * FULL_TURN - Math.PI / 2;
    return new Vector3(Math.cos(angle) * orbit.x, BLOCK_HEIGHT / 2, Math.sin(angle) * orbit.z);
  });

  const mouths = seats.map((seat) => {
    const probe = new Vector3();
    const angles = Array.from({ length: 720 }, (_, k) => (k / 720) * FULL_TURN - Math.PI);
    const distance = (angle: number) => onRing(angle, probe).distanceTo(seat);
    return angles.reduce((best, angle) => (distance(angle) < distance(best) ? angle : best));
  });

  const doors = seats.map((seat, part) => {
    const toRing = onRing(mouths[part] ?? 0)
      .sub(seat)
      .setY(0);
    const reach = (BLOCK_SIDE / 2 - 0.03) / Math.max(Math.abs(toRing.x), Math.abs(toRing.z));
    return seat.clone().addScaledVector(toRing, reach).setY(TUBE_HEIGHT);
  });

  const pick = <T>(list: readonly T[], part: number): T => {
    const item = list[clamp(part, 0, list.length - 1)];
    if (item === undefined) throw new Error("La escena necesita al menos una pieza");
    return item;
  };
  const step = (BLOCK_SIDE + BLOCK_GAP) / 2;

  return {
    meanRadius: (ring.x + ring.z) / 2,
    onRing,
    seat: (part) => pick(seats, part),
    shelf: (part) => new Vector3(part % 2 ? step : -step, 0.42, part < 2 ? -step : step),
    mouth: (part) => pick(mouths, part),
    door: (part) => pick(doors, part),
  };
}
