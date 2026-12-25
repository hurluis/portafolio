// Banco de escenas: abre una sola, en un punto del recorrido y después de unos segundos simulados.
// Solo existe en desarrollo. Ejemplo: /bench.html?scene=store&p=0.42&seconds=3
import { loadThreeEngine, type SceneName, type SceneSignal } from "@/modules/stage";

const FRAME = 1 / 60;
const query = new URLSearchParams(location.search);
const number = (name: string, fallback = 0) => Number(query.get(name) ?? fallback);
const canvas = document.querySelector("canvas");
if (!canvas) throw new Error("Falta el lienzo");

const { innerWidth: width, innerHeight: height } = window;
const compact = width < 720;
const engine = await loadThreeEngine({ canvas, compact, still: false, onPartTapped: () => {} });
engine.resize({ width, height, pixelRatio: devicePixelRatio });

const scene = await engine.open((query.get("scene") ?? "wall") as SceneName, {
  upright: width / height < 0.85,
  closing: query.has("closing"),
  labels: {
    greetings: ["HOLA", "SOY LUIS", "1.400"],
    thanks: "GRACIAS",
    parts: {
      monolith: ["Catálogo", "Pedidos", "Cotizaciones", "Usuarios"],
      services: [
        "Productos",
        "Pólizas",
        "Cotizaciones",
        "Clientes",
        "Siniestros",
        "Pagos",
        "Avisos",
        "Fidelidad",
        "Identidad",
      ],
    },
  },
});

const broken = query.has("break") ? [number("break")] : [];
const signals: SceneSignal[] = [
  { type: "write", text: query.get("write") ?? "" },
  { type: "system", kind: query.get("mode") === "services" ? "services" : "monolith", broken },
];
if (query.has("write") || query.has("mode")) signals.forEach((signal) => scene.receive(signal));
const pointer = { x: number("x"), y: number("y"), inside: query.has("x") };

let now = 0;
const step = () => {
  now += FRAME;
  scene.render({
    progress: number("p"),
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
