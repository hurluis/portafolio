import { describe, expect, it, vi } from "vitest";

import type { OpenScene, SceneLabels, StageEngine, StageSection } from "./ports";
import { createStageDirector } from "./stage-director";

const VIEWPORT = { width: 1200, height: 1000 };
const LABELS: SceneLabels = {
  greetings: ["HOLA"],
  thanks: "GRACIAS",
  tests: { count: 0 },
  sales: {
    ad: [],
    sponsored: "",
    product: {
      name: "",
      price: "",
      reasons: [],
      option: { name: "", values: [] },
      addToCart: "",
      buyNow: "",
    },
    buy: "",
    store: "",
    shopifyIcon: "",
    seller: { orders: "", newOrder: "", wholeDay: "", pickHour: "", busiest: "", axis: [] },
    ordersPerHour: [],
    hours: [],
  },
  systems: { modules: [], services: [], messages: "", chat: { sender: "", message: [] } },
};

function setup({ animated = true, still = false, compact = false } = {}) {
  const opened: Record<string, OpenScene> = {};
  const engine: StageEngine = {
    resize: vi.fn(),
    open: vi.fn(async (name) => {
      opened[name] = {
        animated,
        enter: vi.fn(),
        render: vi.fn(),
        receive: vi.fn(),
        tap: vi.fn(),
        close: vi.fn(),
      };
      return opened[name];
    }),
  };
  let scroll = 0;
  const section = (scene: StageSection["scene"], start: number, length: number) => ({
    scene,
    closing: false,
    captions: [
      { from: 0, to: 0.4 },
      { from: 0.5, to: 2 },
    ],
    bounds: () => ({ top: start - scroll, bottom: start + length - scroll }),
    panelTop: () => null,
    showCaptions: vi.fn(),
    setStatus: vi.fn(),
  });
  const sections = [
    section("wall", 0, 2000),
    section("store", 4000, 3000),
    section("systems", 9000, 1000),
  ] as const;
  const onError = vi.fn();
  const director = createStageDirector({
    engine,
    sections,
    labels: LABELS,
    maxPixelRatio: 2,
    still,
    compact,
    onError,
  });
  let now = 0;
  const run = async (frames: number, at = scroll) => {
    scroll = at;
    for (let i = 0; i < frames; i++) {
      director.tick((now += 16), VIEWPORT);
      await Promise.resolve();
      await Promise.resolve();
    }
  };
  return { director, engine, opened, sections, run, onError };
}

describe("director del escenario", () => {
  it("abre la escena que se ve y la dibuja", async () => {
    const { engine, opened, sections, run } = setup();
    await run(4);
    expect(engine.open).toHaveBeenCalledTimes(1);
    expect(sections[0].setStatus.mock.calls.flat()).toEqual(["waiting", "ready"]);
    expect(opened.wall?.enter).toHaveBeenCalledTimes(1);
    expect(opened.wall?.render).toHaveBeenCalled();
  });

  it("prepara la vecina con calma, antes de que la persona llegue", async () => {
    const { engine, run } = setup();
    await run(30);
    expect(engine.open).toHaveBeenCalledTimes(1);
    await run(60);
    expect(engine.open).toHaveBeenCalledTimes(2);
  });

  it("sigue el scroll con suavidad", async () => {
    const { opened, run } = setup();
    await run(4);
    await run(1, 500);
    const first = vi.mocked(opened.wall!.render).mock.lastCall?.[0].progress ?? 0;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(0.5);
    await run(200);
    expect(vi.mocked(opened.wall!.render).mock.lastCall?.[0].progress).toBeCloseTo(0.5);
  });

  it("con movimiento reducido va directo al texto más cercano", async () => {
    const { sections, run } = setup({ still: true });
    await run(3, 700);
    expect(sections[0].showCaptions).toHaveBeenLastCalledWith(1);
  });

  it("deja descansar a una escena quieta", async () => {
    const { opened, run } = setup({ animated: false });
    await run(300);
    const drawn = vi.mocked(opened.wall!.render).mock.calls.length;
    await run(50);
    expect(opened.wall?.render).toHaveBeenCalledTimes(drawn);
    await run(1, 10);
    expect(opened.wall?.render).toHaveBeenCalledTimes(drawn + 1);
  });

  it("no dibuja cuando ninguna escena está a la vista", async () => {
    const { opened, run } = setup();
    await run(4);
    const drawn = vi.mocked(opened.wall!.render).mock.calls.length;
    await run(20, 2500);
    expect(opened.wall?.render).toHaveBeenCalledTimes(drawn);
  });

  it("le cuenta a una escena que abre tarde lo que pasó antes", async () => {
    const { director, opened, run } = setup();
    director.send({ type: "write", text: "Ana" });
    await run(4);
    expect(opened.wall?.receive).toHaveBeenCalledWith({ type: "write", text: "Ana" });
  });

  it("pasa el toque solo a la escena activa", async () => {
    const { director, opened, run } = setup();
    director.tap();
    await run(4);
    director.point({ x: 0.2, y: 0, inside: true });
    director.tap();
    expect(opened.wall?.tap).toHaveBeenCalledExactlyOnceWith({ x: 0.2, y: 0, inside: true });
  });

  it("si una escena falla, queda su foto y no se reintenta", async () => {
    const { engine, sections, run, onError } = setup();
    vi.mocked(engine.open).mockRejectedValueOnce(new Error("sin memoria"));
    await run(20);
    expect(sections[0].setStatus).toHaveBeenLastCalledWith("failed");
    expect(onError).toHaveBeenCalledTimes(1);
    expect(engine.open).toHaveBeenCalledTimes(1);
  });

  it("al cerrar suelta todo, incluso lo que venía en camino", async () => {
    const { director, opened, run } = setup();
    director.tick(16, VIEWPORT);
    director.close();
    await run(0);
    await Promise.resolve();
    expect(opened.wall?.close).toHaveBeenCalledTimes(1);
    expect(opened.wall?.enter).not.toHaveBeenCalled();
  });
});
