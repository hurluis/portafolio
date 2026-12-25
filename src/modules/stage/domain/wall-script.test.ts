import { describe, expect, it } from "vitest";

import { writeOnBoard } from "./flip-board";
import { wallPattern, wavePattern, type WallScript } from "./wall-script";

const BOARD = { columns: 56, rows: 25 };
const script = (changes: Partial<WallScript> = {}): WallScript => ({
  closing: false,
  greetings: ["HOLA", "SOY LUIS", "1.400"],
  thanks: "GRACIAS",
  pinned: "",
  visitor: "",
  ...changes,
});

describe("guion del muro", () => {
  it("saluda, se presenta y vuelve a empezar", () => {
    expect(wallPattern(script(), 0, BOARD)).toEqual(writeOnBoard("HOLA", BOARD));
    expect(wallPattern(script(), 1, BOARD)).toEqual(writeOnBoard("SOY LUIS", BOARD));
    expect(wallPattern(script(), 3, BOARD)).toEqual(writeOnBoard("1.400", BOARD));
    expect(wallPattern(script(), 5, BOARD)).toEqual(wallPattern(script(), 0, BOARD));
  });

  it("intercala dos dibujos entre los textos", () => {
    const [check, cart] = [2, 4].map((turn) => wallPattern(script(), turn, BOARD));
    expect(check).toContain(1);
    expect(cart).toContain(1);
    expect(check).not.toEqual(cart);
  });

  it("responde a lo que la persona señala, sin importar el turno", () => {
    const pointing = script({ pinned: "escríbeme" });
    expect(wallPattern(pointing, 2, BOARD)).toEqual(writeOnBoard("ESCRIBEME", BOARD));
    expect(wallPattern(pointing, 3, BOARD)).toEqual(writeOnBoard("ESCRIBEME", BOARD));
  });

  it("al cierre agradece, y alterna con el nombre si lo sabe", () => {
    const closing = script({ closing: true });
    expect(wallPattern(closing, 3, BOARD)).toEqual(writeOnBoard("GRACIAS", BOARD));
    const known = script({ closing: true, visitor: "Ana" });
    expect(wallPattern(known, 0, BOARD)).toEqual(writeOnBoard("ANA", BOARD));
    expect(wallPattern(known, 1, BOARD)).toEqual(writeOnBoard("GRACIAS", BOARD));
  });

  it("ignora un nombre que no se puede escribir", () => {
    const closing = script({ closing: true, visitor: "🙂" });
    expect(wallPattern(closing, 0, BOARD)).toEqual(writeOnBoard("GRACIAS", BOARD));
  });

  it("la ola cambia en cada turno y mezcla las dos caras", () => {
    const [first, second] = [wavePattern(0, BOARD), wavePattern(1, BOARD)];
    expect(first).not.toEqual(second);
    expect(new Set(first)).toEqual(new Set([0, 1]));
  });
});
