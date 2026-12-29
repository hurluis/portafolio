import { clamp } from "@/shared/kernel/interpolation";

/** Cuántos pedidos van en cada hora cuando ya entraron `arrived`, en el orden del día. */
export function ordersSoFar(ordersPerHour: readonly number[], arrived: number): readonly number[] {
  let left = arrived;
  return ordersPerHour.map((orders) => {
    const here = clamp(left, 0, orders);
    left -= here;
    return here;
  });
}

/** La hora que va corriendo: la del último pedido que entró. */
export const currentHour = (soFar: readonly number[]): number =>
  Math.max(
    0,
    soFar.findLastIndex((orders) => orders > 0),
  );
