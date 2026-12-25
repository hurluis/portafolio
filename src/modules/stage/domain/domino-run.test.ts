import { describe, expect, it } from "vitest";

import {
  DOMINO,
  dominoRows,
  fallenCount,
  FIELD,
  fullWave,
  isInCheckMark,
  leanOn,
  rowAngles,
} from "./domino-run";

const TOTAL = 561;
const rows = dominoRows(TOTAL);
const middle = rows.find(({ firstColumn }) => firstColumn < 0);

describe("fila de dominó", () => {
  it("usa todas las fichas, ni una más", () => {
    expect(rows.reduce((sum, { count }) => sum + count, 0)).toBe(TOTAL);
    expect(() => dominoRows(FIELD.columns * FIELD.rows)).toThrow("Faltan fichas");
  });

  it("empieza por la fila del medio y termina con todas en el piso", () => {
    expect(fallenCount(rows, 0)).toBe(0);
    expect(fallenCount(rows, 5)).toBe(5);
    expect(fallenCount(rows, fullWave(rows))).toBe(TOTAL);
  });

  it("deja de pie las que no se han tocado y nunca endereza una caída", () => {
    if (!middle) throw new Error("Falta la fila del medio");
    const before = new Float32Array(middle.count);
    const after = new Float32Array(middle.count);
    rowAngles(middle, 10.5, before);
    rowAngles(middle, 11.5, after);
    expect(before[11]).toBe(0);
    expect(after.every((angle, i) => angle >= (before[i] ?? 0) - 1e-6)).toBe(true);
  });

  it("recuesta cada ficha justo sobre la espalda de la siguiente", () => {
    const next = 0.6;
    const angle = leanOn(next);
    // Distancia de la esquina de arriba a la cara de atrás de la siguiente ficha.
    const x = DOMINO.height * Math.sin(angle) - DOMINO.pitch;
    const y = DOMINO.height * Math.cos(angle);
    expect(x * Math.cos(next) - y * Math.sin(next)).toBeCloseTo(-DOMINO.thickness);
  });

  it("acuesta del todo solo a la última", () => {
    if (!middle) throw new Error("Falta la fila del medio");
    const angles = new Float32Array(middle.count);
    rowAngles(middle, 1000, angles);
    expect(angles.at(-1)).toBeCloseTo(Math.PI / 2);
    expect(angles[0]).toBeCloseTo(Math.acos(DOMINO.thickness / DOMINO.pitch), 2);
  });

  it("dibuja el visto bueno dentro del campo", () => {
    expect(isInCheckMark(10, 17)).toBe(true);
    expect(isInCheckMark(14, 11)).toBe(true);
    expect(isInCheckMark(2, 2)).toBe(false);
  });
});
