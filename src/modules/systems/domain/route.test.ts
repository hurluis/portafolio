import { describe, expect, it } from "vitest";

import { route, type Area } from "./route";

const piece: Area = [100, 100, 200, 50];

describe("trazo entre dos piezas", () => {
  it("baja o sube recto por la mitad de lo que comparten", () => {
    expect(route(piece, [200, 300, 200, 50])).toBe("M250 150V300");
    expect(route(piece, [200, 0, 200, 50])).toBe("M250 100V50");
  });

  it("va recto hacia un lado cuando están a la misma altura", () => {
    expect(route(piece, [400, 120, 100, 50])).toBe("M300 135H400");
    expect(route(piece, [0, 120, 50, 50])).toBe("M100 135H50");
  });

  it("dobla cuando no quedan de frente", () => {
    expect(route(piece, [500, 250, 100, 50])).toBe("M200 150V200H550V250");
  });
});
