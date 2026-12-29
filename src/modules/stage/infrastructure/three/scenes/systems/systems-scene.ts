import * as THREE from "three";

import { clamp, damping, easeBetween, lerp, progressIn } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { cameraPath, openLens } from "../../camera-path";
import type { SceneBuilder } from "../../scene-view";
import { addStudio, type StudioOptions } from "../../studio";
import { createMessageTraffic } from "./message-traffic";
import { CATALOG, FAULTY_MODULE, ORDERS, orderRoute, TIMES } from "./order-route";
import { systemsLayout } from "./systems-layout";
import {
  addBlocks,
  addMessageRing,
  addMonolithTray,
  addOrder,
  addPearls,
  addPhones,
  type Block,
} from "./systems-set";

const STUDIO: StudioOptions = {
  environment: {
    background: "#0a0b0d",
    panels: [
      { at: [0, 15, -4], size: [18, 6], power: 7 },
      { at: [-15, 7, 4], size: [2.6, 14], power: 8, color: "#e8f0ff" },
      { at: [15, 6, -4], size: [2.6, 14], power: 6, color: "#fff1e2" },
      { at: [2, 6, 16], size: [14, 2.4], power: 2 },
    ],
    intensity: 0.8,
  },
  floor: { color: "#232529", pool: { at: [0, 0], reach: 12 }, strength: 0.7 },
  lights: { power: 1.55, area: 8.2, radius: 20, far: 44, direction: [-6, 9, 5], softness: 11 },
  air: { color: "#b4bcc8", power: 0.022, from: [0.5, -0.8] },
  beam: { at: [-1, 0, -2], height: 13, radius: 6.5, power: 0.05 },
};

const MODULES = 4;
/** El servicio que falla solo al final, para que se vea su fila de mensajes. */
const FAULTY_SERVICE = 4;
const SECONDS_BETWEEN_TAPS = 1.8;
const COLORS = {
  body: new THREE.Color("#dfe2e4"),
  off: new THREE.Color("#24262a"),
  working: new THREE.Color("#2fbf5a"),
  broken: new THREE.Color("#ff3b20"),
};

/** La cámara va detrás del pedido, se aleja para mostrar el daño y sube cuando todo se separa. */
const TRAVEL = {
  landscape: cameraPath([
    [0, [-7.6, 6.4, 6.6], [-5, 0, 0.5], 28],
    [0.09, [-7, 6, 6.6], [-4.7, 0, 0.5], 28],
    [0.23, [-3.6, 5.8, 7.4], [-0.8, 0.5, 0.3], 28],
    [0.33, [-3, 5.6, 7.2], [-0.8, 0.5, 0.2], 28],
    [0.38, [-2.6, 5.8, 6.4], [-0.8, 0.6, -0.4], 28],
    [0.46, [-2, 5.8, 6.8], [-0.6, 0.6, -0.1], 28],
    [0.54, [4.4, 6.4, 6.6], [6.4, 0, 0.5], 28],
    [0.64, [4.6, 6.6, 6.8], [6.4, 0, 0.5], 28],
    [0.72, [-4.4, 11.8, 14.8], [-2.5, 0, 0.3], 28],
    [0.79, [-4, 12, 15], [-2.3, 0, 0.3], 28],
    [0.9, [-1.6, 17.2, 13.6], [0, 0, 0], 28],
    [1, [0.4, 17, 13.4], [0, 0, 0], 28],
  ]),
  upright: cameraPath([
    [0, [-6.8, 10.4, 8], [-5.2, 0, 0.5], 30],
    [0.09, [-6.6, 10.2, 8], [-5, 0, 0.5], 30],
    [0.23, [-2.1, 11.4, 10.8], [-0.2, 0.4, 0.2], 30],
    [0.38, [-1.6, 11.2, 10.4], [-0.1, 0.4, -0.2], 30],
    [0.46, [-1, 11.2, 10.4], [0, 0.4, 0], 30],
    [0.6, [3.8, 10.6, 8], [5.2, 0, 0.5], 30],
    [0.64, [4, 10.6, 8], [5.2, 0, 0.5], 30],
    [0.72, [-2.2, 16, 15], [-0.1, 0, 0.2], 30],
    [0.79, [-1.8, 16, 15], [0, 0, 0.2], 30],
    [0.9, [0, 31.5, 21.7], [0, 0, 0], 30],
    [1, [1.4, 31.3, 21.5], [0, 0, 0], 30],
  ]),
};

/** Un golpe corto que empieza en `at`: así se nota que el pedido llegó a una pieza. */
const thump = (progress: number, at: number): number =>
  progressIn(progress, at - 0.004, at + 0.004) * (1 - progressIn(progress, at + 0.004, at + 0.03));

/**
 * El viaje de un pedido. La tienda es un solo programa con cuatro módulos: el pedido pasa por ellos y
 * llega al dueño. Después falla una parte y se detiene todo. La aseguradora son nueve servicios
 * separados: falla uno y los demás siguen.
 */
export const buildSystems: SceneBuilder = async (context) => {
  const { scene, finish, upright, compact, still, labels, loadTexture } = context;
  const { systems } = labels;
  const parts = systems.services.length;
  const layout = systemsLayout(parts, upright);
  const storePage = await loadTexture("images/store-phone.jpg");

  const clock = addStudio(context, STUDIO);
  const blocks = addBlocks(scene, systems, compact);
  const tray = addMonolithTray(scene);
  const phones = addPhones(scene, storePage, systems.chat);
  const order = addOrder(scene);
  const route = orderRoute(layout);
  const ring = addMessageRing(scene, layout, systems);
  const traffic = createMessageTraffic(layout, {
    parts,
    size: upright ? 34 : 46,
    random: seededRandom(5),
  });
  const pearls = addPearls(scene, traffic.size);

  const damage = new Float32Array(parts);
  const pearlSize = new Float32Array(traffic.size);
  let seconds = 0;
  let power = 1;
  let distance = 12;

  /** Los módulos se separan hasta su lugar en el anillo; los demás servicios llegan desde arriba. */
  function placeBlock({ group }: Block, part: number, split: number, hit: number): void {
    const delay = part * 0.035;
    const travel = easeBetween(split, 0.08 + delay, 0.62 + delay);
    if (part < MODULES) {
      const jump = Math.sin(travel * Math.PI);
      group.position.lerpVectors(layout.shelf(part), layout.seat(part), travel);
      group.position.y += jump * 1.5 + (1 - travel) * 0.28;
      group.rotation.y = jump * 0.35;
    } else {
      group.position.copy(layout.seat(part));
      group.position.y += (1 - easeBetween(split, 0.2 + delay, 0.72 + delay)) * 13;
      group.rotation.y = (1 - travel) * 0.6;
      group.visible = split > 0.02;
    }
    const hurt = damage[part] ?? 0;
    group.position.y -= hurt * 0.17 + hit * 0.06;
    group.rotation.z = hurt * 0.11;
  }

  function paintBlock(block: Block, part: number, split: number, hit: number): void {
    const { body, lamp, serviceLabel, moduleLabel } = block;
    const delay = part * 0.035;
    const travel = easeBetween(split, 0.08 + delay, 0.62 + delay);
    const hurt = damage[part] ?? 0;
    const off = Math.max(hurt, moduleLabel ? (1 - power) * (1 - travel) : 0);
    body.material.color.copy(COLORS.body).lerp(COLORS.off, off * 0.85);
    body.material.envMapIntensity = 1 - off * 0.55;
    lamp.material.emissive.copy(COLORS.working).lerp(COLORS.broken, hurt);
    lamp.material.emissiveIntensity =
      hurt > 0.5 ? 2.2 + Math.sin(seconds * 7) * 1.2 : 2.2 * (1 - off) + hit * 9;
    serviceLabel.material.opacity = moduleLabel ? clamp(travel * 3 - 1.6) : 1;
    if (moduleLabel) moduleLabel.material.opacity = clamp(1 - travel * 3);
  }

  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const straight = new THREE.Quaternion();
  function movePearls(elapsed: number, split: number, broken: ReadonlySet<number>): void {
    pearls.visible = split > 0.5;
    if (!pearls.visible) return;
    traffic.begin(broken);
    for (let i = 0; i < traffic.size; i++) {
      const moving = split > 0.93 && traffic.move(i, still ? 0 : elapsed, at);
      const shown = lerp(pearlSize[i] ?? 0, moving ? 1 : 0, damping(10, elapsed));
      pearlSize[i] = shown;
      pearls.setMatrixAt(i, matrix.compose(at, straight, size.setScalar(Math.max(shown, 1e-4))));
    }
    pearls.instanceMatrix.needsUpdate = true;
  }

  /** Un segundo pedido sale cuando la tienda ya está dañada, y se queda a mitad de camino. */
  function moveOrder(progress: number, split: number): void {
    const second = progress > TIMES.delivered + 0.02;
    const travelled = second
      ? TIMES.departs + 0.055 * easeBetween(progress, 0.63, 0.68)
      : Math.max(progress, TIMES.departs);
    route.place(travelled, order.position);
    const born = second ? 1 : easeBetween(progress, TIMES.departs - 0.02, TIMES.departs + 0.01);
    const received = second ? 0 : easeBetween(progress, 0.592, 0.606);
    order.scale.setScalar(Math.max(born * (1 - received) * (1 - easeBetween(split, 0, 0.2)), 1e-4));
    order.rotation.y = travelled * 9;
  }

  const travel = TRAVEL[upright ? "upright" : "landscape"];
  const NOTHING: ReadonlySet<number> = new Set();
  const [brokenModule, brokenService] = [new Set([FAULTY_MODULE]), new Set([FAULTY_SERVICE])];

  return {
    animated: true,
    sway: 0.8,

    pose(progress, aspect) {
      const pose = travel(progress);
      distance = pose.position.distanceTo(pose.target);
      return upright ? pose : openLens(pose, aspect);
    },
    offset: (aspect) => (aspect > 1.15 ? [-0.16, 0] : [0, 0.175]),

    update({ progress, elapsed }) {
      seconds += elapsed;
      if (!still) clock.value = seconds;
      finish.focus.value = distance * 0.98;
      finish.aperture.value = upright ? 0.25 : 0.6;
      finish.vignette.value = 0.3;
      finish.bloom.value = 0.09;
      finish.occlusion.value = 1;
      finish.exposure.value = 1;
      finish.filmic.value = 0.7;

      const split = progressIn(progress, ...TIMES.splits);
      const storeFailed = progress > TIMES.fails && split < 0.3;
      const broken = storeFailed
        ? brokenModule
        : progress > TIMES.serviceFails
          ? brokenService
          : NOTHING;
      power = lerp(power, storeFailed ? 0 : 1, damping(7, elapsed));

      const sunk = easeBetween(split, 0, 0.45);
      tray.position.y = -sunk * 0.9;
      tray.visible = sunk < 0.999;
      phones.group.position.y = -sunk * 0.9;
      phones.group.visible = tray.visible;
      const waiting = progress < TIMES.departs + 0.02 && !still;
      phones.update(
        waiting ? (seconds % SECONDS_BETWEEN_TAPS) / 1 : 0,
        progress > TIMES.delivered - 0.005,
      );
      ring.raise(easeBetween(split, 0.45, 0.95));

      const hits = new Map([
        [CATALOG, thump(progress, TIMES.catalogAnswers)],
        [ORDERS, thump(progress, TIMES.ordersReceives) + thump(progress, TIMES.ordersWrites)],
      ]);
      blocks.forEach((block, part) => {
        damage[part] = lerp(damage[part] ?? 0, broken.has(part) ? 1 : 0, damping(9, elapsed));
        const hit = hits.get(part) ?? 0;
        placeBlock(block, part, split, hit);
        paintBlock(block, part, split, hit);
      });
      moveOrder(progress, split);
      movePearls(elapsed, split, broken);
    },
  };
};
