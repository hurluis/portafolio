// Banco de escenas: abre una sola, en un punto del recorrido y después de unos segundos simulados.
// Solo existe en desarrollo. Ejemplo: /bench.html?scene=store&p=0.42&seconds=3
import { loadThreeEngine, type SceneName } from "@/modules/stage";

const FRAME = 1 / 60;
const query = new URLSearchParams(location.search);
const number = (name: string, fallback = 0) => Number(query.get(name) ?? fallback);
const canvas = document.querySelector("canvas");
if (!canvas) throw new Error("Falta el lienzo");

const { innerWidth: width, innerHeight: height } = window;
const compact = width < 720;
const engine = await loadThreeEngine({ canvas, compact, still: false });
engine.resize({ width, height, pixelRatio: devicePixelRatio });

const scene = await engine.open((query.get("scene") ?? "wall") as SceneName, {
  upright: width / height < 0.85,
  closing: query.has("closing"),
  labels: {
    greetings: ["HOLA", "SOY LUIS", "1.400"],
    thanks: "GRACIAS",
    sales: {
      ad: ["¿Lees de noche?", "Esta luz no despierta a nadie", "Se carga y va contigo"],
      sponsored: "Publicidad",
      product: {
        name: "Lámpara Luna",
        price: "$ 129.900",
        reasons: ["Tres tonos de luz", "Batería recargable", "Pagas al recibir"],
      },
      buy: "Comprar",
      ordersPerHour: [10, 27, 19, 16, 18, 15, 13, 7, 11, 8, 12, 8, 7],
      hours: ["11 a. m.", "5 p. m.", "11 p. m."],
    },
    systems: {
      modules: ["Catálogo", "Usuarios", "Pedidos", "Cotizaciones"],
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
      messages: "Mensajes",
      chat: {
        sender: "Cliente nuevo",
        message: [
          "Hola, vengo de la página",
          "web y quiero hacer este",
          "pedido:",
          "1 x Multifuncional Kyocera",
        ],
      },
    },
  },
});

if (query.has("write")) scene.receive({ type: "write", text: query.get("write") ?? "" });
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
