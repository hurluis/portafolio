import { describe, expect, it } from "vitest";

import { currentHour, ordersSoFar } from "./orders-by-hour";

const DAY = [2, 3, 1];

describe("pedidos por hora", () => {
  it("llena una hora antes de pasar a la siguiente", () => {
    expect([0, 1, 4, 6].map((arrived) => ordersSoFar(DAY, arrived))).toEqual([
      [0, 0, 0],
      [1, 0, 0],
      [2, 2, 0],
      DAY,
    ]);
  });

  it("la hora que corre es la del último pedido", () => {
    expect([0, 2, 3, 6].map((arrived) => currentHour(ordersSoFar(DAY, arrived)))).toEqual([
      0, 0, 1, 2,
    ]);
  });
});
