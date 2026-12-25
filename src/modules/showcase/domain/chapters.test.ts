import { describe, expect, it } from "vitest";

import { chapterAt, chapterProgress, formatTime } from "./chapters";

const chapters = [
  { at: 0, title: "a" },
  { at: 10, title: "b" },
  { at: 30, title: "c" },
];

describe("capítulos", () => {
  it("sabe cuál suena", () => {
    expect([0, 9.9, 10, 99].map((second) => chapterAt(chapters, second))).toEqual([0, 0, 1, 2]);
    expect(chapterAt([], 5)).toBe(0);
  });

  it("llena los anteriores, avanza el actual y deja vacíos los que faltan", () => {
    expect(chapterProgress(chapters, 20, 50)).toEqual([1, 0.5, 0]);
    expect(chapterProgress(chapters, 40, 50)).toEqual([1, 1, 0.5]);
  });

  it("escribe el tiempo como un reproductor", () => {
    expect([0, 8, 72.6].map(formatTime)).toEqual(["0:00", "0:08", "1:12"]);
  });
});
