import { describe, expect, it } from "vitest";

import { drawOnBoard, toBoardText, writeOnBoard, type BoardPattern } from "./flip-board";

const BOARD = { columns: 56, rows: 25 };
const rowsOf = (pattern: BoardPattern, columns = BOARD.columns) =>
  Array.from({ length: pattern.length / columns }, (_, y) =>
    [...pattern.slice(y * columns, (y + 1) * columns)].map((on) => (on ? "#" : ".")).join(""),
  );
const litRows = (pattern: BoardPattern) => rowsOf(pattern).filter((row) => row.includes("#"));

describe("textos del tablero", () => {
  it("pasa a mayúsculas sin tildes, pero respeta la eñe", () => {
    expect(toBoardText("Escríbeme, ñoño ¿sí? 🙂")).toBe("ESCRIBEME, ÑOÑO SI? ");
  });

  it("deja el tablero apagado si no queda nada que escribir", () => {
    expect(writeOnBoard("🙂", BOARD).every((disc) => disc === 0)).toBe(true);
  });

  it("usa la letra más grande que cabe", () => {
    expect(litRows(writeOnBoard("LUIS", BOARD))).toHaveLength(14);
    expect(litRows(writeOnBoard("ESCRIBEME", BOARD))).toHaveLength(7);
  });

  it("parte el texto en renglones antes que hacerlo ilegible", () => {
    const rows = rowsOf(writeOnBoard("SOY LUIS", { columns: 26, rows: 25 }), 26);
    expect(rows.filter((row) => row.includes("#"))).toHaveLength(14);
  });

  it("nunca se sale del tablero, ni con una palabra enorme", () => {
    const pattern = writeOnBoard("X".repeat(200), BOARD);
    expect(pattern).toHaveLength(1400);
    expect(pattern.some((disc) => disc === 1)).toBe(true);
  });

  it("centra los dibujos", () => {
    const rows = rowsOf(drawOnBoard(["##", "##"], { columns: 6, rows: 4 }), 6);
    expect(rows).toEqual(["......", "..##..", "..##..", "......"]);
  });
});
