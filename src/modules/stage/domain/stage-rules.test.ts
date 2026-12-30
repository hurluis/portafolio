import { describe, expect, it } from "vitest";

import { captionVisibility, settleOnCaption } from "./captions";
import { focusOn, travelProgress } from "./focus";
import { planMounts, type SlotStatus } from "./mount-plan";
import { adjustPixelRatio, SLOWEST_FRAME, startingPixelRatio } from "./pixel-ratio";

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
  /** Un equipo al que cada cuadro le cuesta según cuántos píxeles dibuja. */
  const drawing =
    (atFull: number) =>
    (ratio: number): number =>
      atFull * (ratio / 2) ** 2;
  const after = (
    seconds: number,
    frame: number | ((ratio: number, now: number) => number),
    state = startingPixelRatio(2),
    slowest?: number,
  ) => {
    let next = state;
    for (let t = 0; t < seconds;) {
      const elapsed = typeof frame === "number" ? frame : frame(next.ratio, t);
      next = adjustPixelRatio(next, elapsed, 2, slowest);
      t += elapsed;
    }
    return next;
  };

  it("baja solo si el equipo va lento de forma sostenida", () => {
    expect(after(0.3, drawing(0.035)).ratio).toBe(2);
    expect(after(0.5, drawing(0.035)).ratio).toBeCloseTo(1.6);
    expect(after(40, drawing(1)).ratio).toBe(0.8);
    expect(after(20, drawing(0.09)).ratio).toBeLessThan(1.4);
    const hiccup = adjustPixelRatio(after(0.25, 0.016), 0.1, 2);
    expect(after(5, 0.016, hiccup).ratio).toBe(2);
  });

  it("si bajar no hizo más rápido al equipo, devuelve la nitidez", () => {
    expect(after(0.7, 0.037).ratio).toBeLessThan(2);
    expect(after(5, 0.037).ratio).toBe(2);
    expect(after(5, 0.042).ratio).toBe(2);
  });

  it("si lo que cambia es el paisaje, no concluye que bajar no sirve", () => {
    const heavier = (ratio: number, now: number) => drawing(0.036 + 0.02 * now)(ratio);
    for (const seconds of [1.5, 2, 2.5, 3]) expect(after(seconds, heavier).ratio).toBeLessThan(1.7);
  });

  it("un tirón suelto, como el de cargar otra escena, no le quita nitidez", () => {
    const stalled = adjustPixelRatio(startingPixelRatio(2), 0.3, 2);
    expect(after(5, 1 / 60, stalled)).toMatchObject({ ratio: 2, patience: 2 });
  });

  it("se recupera en una pantalla de 60 Hz, sin pasar del máximo", () => {
    expect(after(1, 1 / 60, startingPixelRatio(1)).ratio).toBeCloseTo(1.15);
    expect(after(20, 1 / 60, startingPixelRatio(1)).ratio).toBe(2);
    expect(after(20, 0.026, startingPixelRatio(1)).ratio).toBe(1);
  });

  it("si subió y no aguantó, espera más antes de volver a intentarlo", () => {
    const tired = after(0.7, drawing(0.05));
    expect(tired.patience).toBeGreaterThan(startingPixelRatio(2).patience);
    expect(after(1, 1 / 60, tired).ratio).toBe(tired.ratio);
  });

  it("en movimiento no sacrifica la definición mientras no vaya a tirones", () => {
    expect(after(5, drawing(0.053), startingPixelRatio(1.6)).ratio).toBe(1.6);
    expect(after(5, drawing(0.12), startingPixelRatio(1.6)).ratio).toBeLessThan(1.2);
  });

  it("con la página quieta acepta cuadros más lentos a cambio de nitidez", () => {
    const steady = drawing(0.034);
    expect(after(5, steady, startingPixelRatio(2), SLOWEST_FRAME.resting).ratio).toBe(2);
    expect(after(5, steady, startingPixelRatio(2), SLOWEST_FRAME.moving).ratio).toBeLessThan(2);
  });
});
