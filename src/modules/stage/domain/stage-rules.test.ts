import { describe, expect, it } from "vitest";

import { captionVisibility, settleOnCaption } from "./captions";
import { focusOn, travelProgress } from "./focus";
import { planMounts, type SlotStatus } from "./mount-plan";
import { adjustPixelRatio, startingPixelRatio } from "./pixel-ratio";

describe("textos que acompañan la escena", () => {
  it("muestra el primero desde el comienzo y lo apaga al terminar su tramo", () => {
    const first = { from: 0, to: 0.3 };
    expect([0, 0.2, 0.3].map((p) => captionVisibility(first, p))).toEqual([1, 1, 0]);
  });

  it("enciende los demás solo dentro de su tramo", () => {
    const second = { from: 0.4, to: 2 };
    expect([0.4, 0.45, 1].map((p) => captionVisibility(second, p))).toEqual([0, 1, 1]);
  });

  it("con movimiento reducido salta al texto más cercano", () => {
    const ranges = [
      { from: 0, to: 0.3 },
      { from: 0.4, to: 0.6 },
      { from: 0.7, to: 2 },
    ];
    expect([0.1, 0.4, 0.9].map((p) => settleOnCaption(ranges, p))).toEqual([0, 0.5, 1]);
    expect(settleOnCaption(ranges.slice(0, 1), 0.37)).toBe(0.37);
  });
});

describe("sección que manda", () => {
  it("elige la que cubre el centro y recuerda la más cercana", () => {
    const sections = [
      { top: -900, bottom: 400 },
      { top: 400, bottom: 2400 },
    ];
    expect(focusOn(sections, 1000).current).toBe(1);
  });

  it("si nadie cubre el centro, manda la primera visible", () => {
    const sections = [
      { top: -900, bottom: 200 },
      { top: 900, bottom: 2400 },
    ];
    expect(focusOn(sections, 1000)).toMatchObject({ current: 0, nearest: 0, fade: 0 });
  });

  it("sin escenas a la vista no dibuja nada", () => {
    expect(focusOn([{ top: 1500, bottom: 3000 }], 1000)).toEqual({
      current: null,
      nearest: 0,
      fade: 0,
    });
  });

  it("pasa por negro entre dos escenas seguidas, con el cambio en el centro", () => {
    const at = (edge: number) =>
      focusOn(
        [
          { top: edge - 2000, bottom: edge },
          { top: edge, bottom: edge + 2000 },
        ],
        1000,
      ).fade;
    expect(at(500)).toBe(1);
    expect(at(700)).toBeGreaterThan(0);
    expect(at(700)).toBeLessThan(1);
    expect(at(950)).toBe(0);
  });

  it("mide el recorrido desde que la sección se fija hasta que se suelta", () => {
    expect(
      [100, -500, -5000].map((top) => travelProgress({ top, bottom: top + 2000 }, 1000)),
    ).toEqual([0, 0.5, 1]);
    expect(travelProgress({ top: 0, bottom: 1000 }, 1000)).toBe(0);
  });
});

describe("escenas abiertas", () => {
  const slot = (status: Partial<SlotStatus> = {}): SlotStatus => ({
    open: false,
    failed: false,
    outdated: false,
    ...status,
  });
  const base = { nearest: 1, current: 1, compact: false, idle: true };

  it("abre primero la que se ve y deja las vecinas para después", () => {
    expect(planMounts([slot(), slot(), slot()], { ...base, idle: false }).open).toBe(1);
    expect(planMounts([slot(), slot({ open: true }), slot()], { ...base, idle: false }).open).toBe(
      null,
    );
    expect(planMounts([slot(), slot({ open: true }), slot()], base).open).toBe(2);
  });

  it("no insiste con una que falló", () => {
    expect(planMounts([slot({ failed: true })], { ...base, nearest: 0 }).open).toBe(null);
  });

  it("en equipos pequeños suelta las lejanas", () => {
    const open = [0, 1, 2, 3].map(() => slot({ open: true }));
    expect(planMounts(open, { ...base, nearest: 0, compact: true }).close).toEqual([2, 3]);
    expect(planMounts(open, base).close).toEqual([]);
  });

  it("al girar la pantalla suelta las que quedaron con la otra forma, menos la que se ve", () => {
    const open = [0, 1].map(() => slot({ open: true, outdated: true }));
    expect(planMounts(open, base).close).toEqual([0]);
  });
});

describe("resolución", () => {
  const run = (frames: number, elapsed: number, ratio = 2) => {
    let state = startingPixelRatio(ratio);
    for (let i = 0; i < frames; i++) state = adjustPixelRatio(state, elapsed, 2);
    return state.ratio;
  };

  it("baja solo si el equipo va lento de forma sostenida", () => {
    expect(run(20, 0.03)).toBe(2);
    expect(run(26, 0.03)).toBeCloseTo(1.7);
    expect(run(2000, 0.05)).toBe(0.8);
  });

  it("se recupera cuando sobra tiempo, sin pasar del máximo", () => {
    expect(run(502, 0.008, 1)).toBeCloseTo(1.1);
    expect(run(9000, 0.008, 1)).toBe(2);
    expect(run(600, 0.016, 1)).toBe(1);
  });
});
