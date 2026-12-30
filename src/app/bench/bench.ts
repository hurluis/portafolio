// Banco de escenas: abre una sola, en un punto del recorrido y después de unos segundos simulados.
// Solo existe en desarrollo. Ejemplo: /bench.html?scene=store&p=0.42&seconds=3&lang=es
import { loadThreeEngine, type SceneName } from "@/modules/stage";
import { languageFrom } from "@/shared/kernel/language";

import { sceneLabels } from "../mount-stage";

const FRAME = 1 / 60;
const query = new URLSearchParams(location.search);
const number = (name: string, fallback = 0) => Number(query.get(name) ?? fallback);
const canvas = document.querySelector("canvas");
if (!canvas) throw new Error("Falta el lienzo");

const { innerWidth: width, innerHeight: height } = window;
const compact = query.has("compact");
const engine = await loadThreeEngine({ canvas, compact, still: false });
engine.resize({
  width,
  height,
  pixelRatio: devicePixelRatio,
  drawnRatio: number("ratio", devicePixelRatio),
});

const scene = await engine.open((query.get("scene") ?? "wall") as SceneName, {
  upright: width / height < 0.85,
  closing: query.has("closing"),
  labels: sceneLabels(languageFrom(location.search)),
});

if (query.has("write")) scene.receive({ type: "write", text: query.get("write") ?? "" });
const pointer = { x: number("x"), y: number("y"), inside: query.has("x") };

let now = 0;
const step = () => {
  now += FRAME;
  scene.render({
    // Con `speed` llega a ese punto en movimiento, para ver la imagen como se ve al bajar.
    progress: number("p") + number("speed") * Math.min(now - number("seconds", 3), 0),
    now,
    elapsed: FRAME,
    pointer,
    fade: number("fade"),
    panelTop: null,
  });
};
scene.enter();
while (now < number("seconds", 3)) step();
if (query.has("tap")) scene.tap(pointer);

let frames = 0;
let startedAt = 0;
requestAnimationFrame(function draw(at) {
  step();
  frames++;
  if (frames === 12) startedAt = at;
  if (frames === number("frames", 14)) {
    document.title = `ready ${Math.round(((frames - 12) * 1000) / (at - startedAt))} fps`;
    if (!query.has("keep")) return;
  }
  requestAnimationFrame(draw);
});
