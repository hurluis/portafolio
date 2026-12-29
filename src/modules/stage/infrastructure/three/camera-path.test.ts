import { describe, expect, it } from "vitest";

import { glidePath } from "./camera-path";

describe("vuelo de cámara", () => {
  const fly = glidePath([
    [0, [0, 0, 0], [0, 0, -1], 40],
    [0.5, [0, 2, -10], [0, 2, -11], 44],
    [1, [0, 0, -20], [0, 0, -21], 50],
  ]);
  const depth = (progress: number) => fly(progress).position.z;

  it("pasa por cada fotograma clave y no se sale por los extremos", () => {
    expect([-1, 0, 0.5, 1, 2].map((p) => Math.round(depth(p)) + 0)).toEqual([0, 0, -10, -20, -20]);
    expect(fly(0.5)).toMatchObject({ fov: 44 });
  });

  it("no frena en los puntos intermedios, y sí al salir y al llegar", () => {
    const pace = (progress: number) => Math.abs(depth(progress + 0.005) - depth(progress - 0.005));
    expect(pace(0.5)).toBeGreaterThan(0.15);
    expect(pace(0.005)).toBeLessThan(0.05);
    expect(pace(0.995)).toBeLessThan(0.05);
  });
});
