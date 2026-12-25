import { describe, expect, it } from "vitest";

import { countWorking, healthySystem, outcomeOf, togglePart } from "./failure";

describe("un solo programa", () => {
  const store = healthySystem("monolith");

  it("se detiene completo con una sola falla", () => {
    const failed = togglePart(store, 1);
    expect(outcomeOf(failed)).toBe("all-stopped");
    expect(countWorking(failed, 4)).toBe(0);
  });

  it("dañar otra parte cambia la culpable; repararla lo levanta", () => {
    const failed = togglePart(togglePart(store, 1), 2);
    expect(failed.broken).toEqual([2]);
    expect(outcomeOf(togglePart(failed, 2))).toBe("healthy");
  });
});

describe("servicios separados", () => {
  const insurer = healthySystem("services");

  it("pierde solo las partes que fallan", () => {
    const one = togglePart(insurer, 4);
    const two = togglePart(one, 7);
    expect([outcomeOf(one), countWorking(one, 9)]).toEqual(["one-down", 8]);
    expect([outcomeOf(two), countWorking(two, 9)]).toEqual(["some-down", 7]);
    expect(togglePart(two, 4).broken).toEqual([7]);
  });
});
