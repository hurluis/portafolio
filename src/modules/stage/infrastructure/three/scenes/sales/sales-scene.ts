import * as THREE from "three";

import { clamp, damping, easeBetween, lerp, progressIn } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import type { ProductId } from "../../../../application/ports";
import type { ScenePointer } from "../../../../domain/scene";
import { cameraPath, openLens } from "../../camera-path";
import { phone, PHONE_SCREEN } from "../../phone";
import type { SceneBuilder } from "../../scene-view";
import { lamp } from "./lamp";
import { orderBoxes } from "./order-boxes";
import { packingRoom } from "./packing-room";
import { FILMED, phoneScreen } from "./phone-screen";
import { LEAN, phoneOnStand } from "./phone-stand";
import { shopProduct } from "./products";
import { hourOnChart } from "./seller-app";
import { turntable } from "./turntable";

/** El teléfono está en el origen. Las cajas son de juguete, para que quepan al lado y él se lea. */
const LAYOUT = {
  landscape: {
    boxes: { at: [2.78, 0, 0.1], scale: 0.5 },
    /** El plato de los productos, y a dónde se corre cuando llegan los pedidos. */
    plate: { at: [2.78, 0, 0.1], gone: [9.5, 0, 0.6], scale: 1 },
    lamp: [3.55, 0, -2.3],
  },
  upright: {
    boxes: { at: [0.44, 0, 3.95], scale: 0.345 },
    plate: { at: [0.36, 0, 2.45], gone: [5.5, 0, 2.8], scale: 0.62 },
    lamp: [1.55, 0, -0.7],
  },
} as const;
const LAMP_SCALE = 1.12;

const TRAVEL = {
  landscape: cameraPath([
    [0, [-3, 2.3, 8.2], [0, 1.62, 0], 28],
    [0.2, [-1.2, 2, 7.7], [0, 1.68, 0], 28],
    [0.31, [0.9, 2.2, 9.6], [1, 1.55, 0], 28],
    [0.41, [1.1, 2.2, 9.8], [1.05, 1.55, 0], 28],
    [0.49, [1.8, 2.9, 10.7], [1.62, 1.42, 0], 28],
    [0.75, [2.1, 2.5, 10.5], [1.62, 1.42, 0], 28],
    [0.85, [0.6, 2.7, 10.7], [1.84, 1.5, 0], 28],
    [1, [1.2, 2.5, 10.4], [1.84, 1.5, 0], 28],
  ]),
  upright: cameraPath([
    [0, [-3, 2.9, 11.4], [0, 1.6, 0], 28],
    [0.2, [-1.4, 2.4, 11.4], [0, 1.6, 0], 28],
    [0.31, [0.5, 5, 13.2], [0.12, 1.3, 0], 28],
    [0.41, [0.6, 5.3, 13.4], [0.12, 1.28, 0], 28],
    [0.49, [0.9, 6.4, 14.6], [0.2, 1.1, 0.5], 28],
    [0.75, [0.5, 6.2, 14.5], [0.2, 1.1, 0.5], 28],
    [0.85, [-0.75, 7.1, 15.1], [0.4, 1.2, 0.8], 28],
    [1, [-0.35, 6.8, 14.8], [0.4, 1.2, 0.8], 28],
  ]),
};

/** La luz que da la página de cada producto y el tono de su franja de arriba. */
const PAGES: Readonly<Record<ProductId, { glow: string; bar: string }>> = {
  spray: { glow: "#b48aff", bar: "#1d1933" },
  collagen: { glow: "#ffa94f", bar: "#2c1317" },
  gel: { glow: "#4d9cff", bar: "#0e1734" },
  serum: { glow: "#ff5a76", bar: "#270d11" },
  vitamins: { glow: "#ff9526", bar: "#2b1609" },
  mask: { glow: "#ff86ab", bar: "#2b121d" },
};
const APP_GLOW = new THREE.Color("#eef3ff");

/** En qué punto del recorrido pasa al frente cada producto, del segundo en adelante. */
const TURNS = [0.545, 0.59, 0.635, 0.68, 0.725] as const;
/** Cuándo cae a la mesa el segundo producto, y cada cuánto los demás. */
const DROPS = { from: 0.445, every: 0.014 } as const;
/** Cuánto baja el recorrido por la página del anuncio, en anchos de pantalla. */
const FIRST_PAGE = 5.4;
/** Un dedo que baja por una página: cada cuánto, cuánto y cuántas veces. */
const FLICK = { wait: 1.1, every: 1.7, lasts: 0.75, by: 0.95, times: 3 } as const;

/** Tramo del recorrido en que entran los pedidos del día. */
const DAY = { from: 0.825, to: 0.94 } as const;
/** Pedidos por segundo que alcanzan a entrar cuando alguien salta hasta el final. */
const FASTEST = 110;
/** Con el día completo y sin nadie señalando, la hora más fuerte se enseña sola un momento. */
const PEAK = { from: 0.7, to: 3 } as const;
/** Segundos que se queda el aviso después del último pedido. */
const NOTICE_STAYS = 1.1;

/** Cuánto se ha bajado por una página después de `seconds` mirándola: a dedazos, no parejo. */
function flicked(seconds: number): number {
  const since = Math.max(0, seconds - FLICK.wait) / FLICK.every;
  const done = Math.min(FLICK.times, Math.floor(since));
  if (seconds < FLICK.wait || done === FLICK.times) return done * FLICK.by;
  const now = clamp(((since - done) * FLICK.every) / FLICK.lasts);
  return (done + 1 - (1 - now) ** 4) * FLICK.by;
}

/**
 * Una venta completa en Mercado Fijo: el anuncio, la página a la que lleva, los demás productos con las
 * suyas y los pedidos de un día, hora por hora.
 */
export const buildSales: SceneBuilder = async (context) => {
  const { scene, camera, renderer, finish, compact, still, upright, labels, loadTexture } = context;
  const { ordersPerHour, hours, products } = labels.sales;
  const load = (name: string) => loadTexture(`images/shop/${name}.webp`);
  const [ad, thumbs, tags, pages] = await Promise.all([
    load("ad"),
    load("thumbs"),
    Promise.all(products.map(({ id }) => load(`label-${id}`))),
    Promise.all(products.map(({ id }) => load(`page-${id}`))),
  ]);
  const room = packingRoom(context);
  const layout = LAYOUT[upright ? "upright" : "landscape"];

  const goods = products.map(({ id }, i) => shopProduct(id, tags[i] ?? ad));
  const [spray] = goods;
  if (!spray) throw new Error("La escena de ventas necesita productos");
  const plate = turntable(goods);
  const plateHome = new THREE.Vector3().fromArray(layout.plate.at);
  const plateGone = new THREE.Vector3().fromArray(layout.plate.gone);
  plate.group.scale.setScalar(layout.plate.scale);

  const screen = phoneScreen(
    renderer,
    labels.sales,
    { ad, pages, thumbs, bars: products.map(({ id }) => PAGES[id].bar) },
    shopProduct("spray", tags[0] ?? ad),
    { compact, environment: scene.environment },
  );
  const smartphone = phone(screen.texture).group;
  const stand = phoneOnStand(smartphone);
  /** Lo que alumbra la pantalla: el color de la página que esté abierta. */
  const screenLight = new THREE.PointLight("#ffffff", 0, 9, 1.5);
  screenLight.position.set(0.5, 1.7, 1.7);
  stand.add(screenLight);
  const desk = lamp();
  desk.group.position.fromArray(layout.lamp);
  desk.group.scale.setScalar(LAMP_SCALE);
  desk.setPower(1);
  // La luz va dentro de la pantalla: ilumina la mesa y las cajas sin quemar el esmalte.
  const lampLight = new THREE.PointLight("#ffb066", 10, 11, 1.6);
  lampLight.position.copy(desk.group.position).setY(1.25);
  /** La caja de luz de las fotos de producto: se apaga cuando el plato se va. */
  const softbox = new THREE.PointLight("#fff1e2", 0, 8, 1.3);
  softbox.position.fromArray(layout.plate.at).add(new THREE.Vector3(0.5, 3.1, 3.3));
  const boxes = orderBoxes(ordersPerHour, hours, seededRandom(8));
  boxes.group.position.fromArray(layout.boxes.at);
  boxes.group.scale.setScalar(layout.boxes.scale);
  scene.add(stand, plate.group, desk.group, lampLight, softbox, boxes.group);

  const travel = TRAVEL[upright ? "upright" : "landscape"];
  const glows = products.map(({ id }) => new THREE.Color(PAGES[id].glow));
  const inPhoto = new THREE.Vector3();
  const sprayHome = plate.slot(0);
  /** De la escala de la pantalla a la del plato: así el spray sale de la foto sin saltar. */
  const photoScale =
    (FILMED.height * PHONE_SCREEN.width * smartphone.scale.x) /
    ((spray.userData["height"] as number) * layout.plate.scale);
  const total = ordersPerHour.reduce((sum, orders) => sum + orders, 0);
  const peak = ordersPerHour.indexOf(Math.max(...ordersPerHour));

  let seconds = still ? 0.6 : 0;
  let distance = 8;
  let arrived = 0;
  let sinceDone = 0;
  let sinceOrder = Infinity;
  let notice = 0;
  let open = 0;
  let turn = 0;
  let push = 0;
  /** Segundos que lleva abierta la página del producto que está al frente. */
  let reading = 0;
  let front = 0;
  /** El producto y la hora que dejaron elegidos con un clic o un toque. */
  let picked: { product: number; during: number } | null = null;
  let chosen: number | null = null;
  let shown: number | null = null;
  let choosing = false;
  let lastProgress = 0;

  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const ray = new THREE.Ray();
  const glass = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const touched = new THREE.Vector3();
  const intoPhone = new THREE.Matrix4();

  const aim = (pointer: ScenePointer) =>
    raycaster.setFromCamera(cursor.set(pointer.x, pointer.y), camera);

  /** La hora que señalan, en las cajas o en la gráfica del teléfono, si ya entró completa. */
  function hourAt(pointer: ScenePointer): number | null {
    if (open < 1) return null;
    aim(pointer);
    const hour = boxes.hourUnder(raycaster.ray) ?? hourOnPhone();
    if (hour === null) return null;
    const untilThen = ordersPerHour.slice(0, hour + 1).reduce((sum, orders) => sum + orders, 0);
    return untilThen <= arrived ? hour : null;
  }
  function hourOnPhone(): number | null {
    ray.copy(raycaster.ray).applyMatrix4(intoPhone.copy(smartphone.matrixWorld).invert());
    if (!ray.intersectPlane(glass, touched)) return null;
    const u = touched.x / PHONE_SCREEN.width + 0.5;
    const v = 0.5 - touched.y / PHONE_SCREEN.height;
    return Math.abs(u - 0.5) < 0.5 ? hourOnChart(u, v, ordersPerHour.length) : null;
  }
  function productAt(pointer: ScenePointer): number | null {
    if (!choosing) return null;
    aim(pointer);
    return plate.productUnder(raycaster.ray);
  }

  /** Los pedidos entran con el recorrido, pero nunca de un solo golpe. */
  function receiveOrders(progress: number, elapsed: number): void {
    const due = Math.round(progressIn(progress, DAY.from, DAY.to) * total);
    const step = still ? total : FASTEST * elapsed;
    const next = clamp(due, arrived - step * 2, arrived + step);
    sinceOrder = Math.floor(next) > Math.floor(arrived) ? 0 : sinceOrder + elapsed;
    arrived = next;
    sinceDone = arrived < total ? 0 : sinceDone + elapsed;
    const ringing = !still && sinceOrder < NOTICE_STAYS && arrived < total;
    notice = lerp(notice, ringing ? 1 : 0, damping(ringing ? 14 : 7, elapsed));
  }

  /** El plato trae al frente el producto del recorrido, o el que hayan tocado. */
  function turnPlate(progress: number, elapsed: number): void {
    const due = TURNS.filter((at) => progress >= at).length;
    if (picked && (picked.during !== due || !choosing)) picked = null;
    const goal = picked?.product ?? due;
    const settle = (from: number, to: number, speed: number) => {
      const next = still ? to : lerp(from, to, damping(speed, elapsed));
      return Math.abs(next - to) < 0.0008 ? to : next;
    };
    turn = settle(turn, goal, 5);
    push = settle(push, picked || due > 0 ? 1 : 0, 9);
    if (goal !== front) reading = 0;
    front = goal;
    reading += Math.abs(turn - goal) < 0.05 && !still ? elapsed : 0;
  }

  /** El spray sale de la foto, pasa por delante del teléfono y se para en el plato. */
  function leap(out: number, spin: number): void {
    if (!spray) return;
    spray.visible = out > 0.001;
    if (out >= 1) {
      spray.rotation.set(0, 0, 0);
      spray.scale.setScalar(1);
      return;
    }
    smartphone.localToWorld(inPhoto.set(0, FILMED.y * PHONE_SCREEN.width, 0.09));
    plate.group.worldToLocal(inPhoto);
    spray.position.lerpVectors(inPhoto, sprayHome, out);
    const arc = Math.sin(out * Math.PI);
    spray.position.z += arc * 1.5;
    spray.position.y += arc * 0.9;
    spray.scale.setScalar(lerp(photoScale, 1, out));
    const inside = 1 - out;
    spray.rotation.set(-LEAN * inside, (stand.rotation.y + spin) * inside + out * Math.PI * 2, 0);
  }

  return {
    animated: true,

    pose(progress, aspect) {
      const pose = travel(progress);
      distance = pose.position.distanceTo(pose.target);
      return upright ? pose : openLens(pose, aspect);
    },
    offset: (aspect) => (aspect > 1.15 ? [-0.16, 0] : [0, 0.1]),

    tap(pointer) {
      const product = productAt(pointer);
      if (product !== null) {
        picked = { product, during: TURNS.filter((at) => at <= lastProgress).length };
        return;
      }
      const hour = hourAt(pointer);
      chosen = hour === chosen ? null : hour;
      if (hour !== null && !still) boxes.poke(hour);
    },

    update({ progress, elapsed, pointer }) {
      lastProgress = progress;
      if (!still) room.clock.value = seconds += elapsed;
      finish.focus.value = distance;
      // En el celular la mesa queda bastante más cerca que el teléfono: se cierra el lente.
      const wide = upright ? easeBetween(progress, 0.42, 0.49) : easeBetween(progress, 0.24, 0.32);
      finish.aperture.value = upright ? lerp(0.7, 0.22, wide) : lerp(1.7, 0.75, wide);
      finish.vignette.value = 0.35;
      finish.bloom.value = 0.08;
      finish.occlusion.value = 0.9;
      finish.exposure.value = 1;
      finish.filmic.value = 0.6;

      stand.rotation.y = lerp(-0.2, upright ? 0 : 0.16, easeBetween(progress, 0.1, 0.4));
      stand.updateMatrixWorld();

      const swipe = easeBetween(progress, 0.235, 0.295);
      const out = easeBetween(progress, 0.24, 0.35);
      const spin = Math.sin(seconds * 0.8) * 0.6 * (1 - easeBetween(progress, 0.19, 0.235));
      open = easeBetween(progress, 0.785, 0.815);
      choosing = progress > 0.52 && open <= 0;
      const catalog = easeBetween(progress, 0.42, 0.445);
      const landed = products.filter((_, i) => i > 0 && progress >= DROPS.from + i * DROPS.every);
      turnPlate(progress, elapsed);
      receiveOrders(progress, elapsed);
      // El primer aviso llega sobre la página, y al tocarlo se abre la app.
      const first = easeBetween(progress, 0.755, 0.775) * (1 - progressIn(progress, 0.8, 0.815));

      const leaving = easeBetween(progress, 0.785, 0.85);
      plate.group.position.lerpVectors(plateHome, plateGone, leaving);
      plate.group.visible = leaving < 1;
      softbox.intensity = 15 * out * (1 - leaving);
      plate.update({
        turn: turn + leaving * products.length * 0.5,
        landed: landed.length,
        hovered: pointer.inside ? productAt(pointer) : null,
        elapsed: still ? 9 : elapsed,
      });
      plate.group.updateMatrixWorld();
      leap(out, spin);

      const hovered = pointer.inside ? hourAt(pointer) : null;
      if (open < 1 || arrived < 1) chosen = null;
      const showsPeak = !still && sinceDone > PEAK.from && sinceDone < PEAK.to;
      const hour = hovered ?? chosen ?? (showsPeak ? peak : null);
      if (hour !== null && hour !== shown && !still) boxes.poke(hour);
      shown = hour;
      boxes.update({ arrived: Math.floor(arrived), hour, elapsed: still ? 9 : elapsed });
      screen.draw({
        seconds,
        swipe,
        inPhoto: out <= 0.001,
        spin,
        turn,
        scrolled: products.map((_, i) => {
          if (i === 0) return easeBetween(progress, 0.3, 0.42) * FIRST_PAGE;
          return i === front ? flicked(reading) : 0;
        }),
        catalog,
        push,
        listed: 1 + landed.length,
        touch: easeBetween(progress, 0.525, 0.538) * (1 - push),
        notice: Math.max(first, notice),
        open,
        arrived: Math.floor(arrived),
        hour,
      });

      const [now, next] = [glows[Math.floor(turn)], glows[Math.ceil(turn)]];
      if (now && next) screenLight.color.lerpColors(now, next, turn % 1);
      screenLight.color.lerp(APP_GLOW, Math.max(open, catalog * (1 - push)));
      screenLight.intensity = lerp(13, 2.6, open);
    },
    dispose() {
      screen.dispose();
      room.dispose();
    },
  };
};
