import { expect, test } from "vitest";

import { dropHeight, FALL, fallClock, SETTLED } from "./falling";

test("lo que cae sale de arriba, toca la mesa y nunca la atraviesa", () => {
  expect(dropHeight(0, 6)).toBe(6);
  expect(dropHeight(FALL, 6)).toBeCloseTo(0);
  expect(dropHeight(SETTLED, 6)).toBeLessThan(0.01);
  for (let time = 0; time < 2; time += 0.01) {
    expect(dropHeight(time, 6)).toBeGreaterThanOrEqual(0);
  }
});

test("al devolverse sube por donde bajó, sin volver a rebotar", () => {
  expect(fallClock(0, true, 9)).toBe(SETTLED);
  expect(fallClock(SETTLED, false, 0)).toBe(FALL);
  expect(fallClock(FALL, false, 9)).toBe(0);
});
