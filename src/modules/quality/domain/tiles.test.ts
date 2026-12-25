import { describe, expect, it } from "vitest";

import { boardSize, tilesPath } from "./tiles";

describe("tablero de fichas", () => {
  it("dibuja una ficha por prueba y sigue donde quedó el grupo anterior", () => {
    expect(tilesPath(0, 2, 2)).toBe("M0 0h7v12h-7zM0 15h7v12h-7z");
    expect(tilesPath(2, 1, 2)).toBe("M10 0h7v12h-7z");
  });

  it("mide lo justo para que quepan todas", () => {
    expect(boardSize(561, 17)).toEqual({ width: 327, height: 252 });
    expect(boardSize(18, 17).width).toBe(17);
  });
});
