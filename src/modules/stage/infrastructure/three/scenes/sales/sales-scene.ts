import * as THREE from "three";

import { clamp, damping, easeBetween, lerp, progressIn } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import type { ScenePointer } from "../../../../domain/scene";
import { cameraPath, openLens } from "../../camera-path";
import { phone, PHONE_SCREEN } from "../../phone";
import type { SceneBuilder } from "../../scene-view";
import { lamp } from "./lamp";
import { orderBoxes } from "./order-boxes";
import { packingRoom } from "./packing-room";
import { PHOTO, phoneScreen } from "./phone-screen";
import { LEAN, phoneOnStand } from "./phone-stand";
import { hourOnChart } from "./seller-app";

/** El teléfono está en el origen. Las cajas son de juguete, para que quepan al lado y él se lea. */
const LAYOUT = {
  landscape: {
    boxes: { at: [2.78, 0, 0.1], scale: 0.5 },
    lamp: [3.55, 0, -1.7],
  },
  upright: {
    boxes: { at: [0.44, 0, 3.95], scale: 0.345 },
    lamp: [1.55, 0, -0.7],
  },
} as const;
const LAMP_SCALE = 1.12;

const TRAVEL = {
  landscape: cameraPath([
    [0, [-3, 2.3, 8.2], [0, 1.62, 0], 28],
    [0.28, [-1.2, 2, 7.7], [0, 1.68, 0], 28],
    // Mientras se ve la página, el teléfono se corre: el título en inglés cabe en un solo renglón.
    [0.38, [0.4, 2.1, 9], [0.8, 1.56, 0], 28],
    [0.5, [1.1, 2.3, 11.4], [1.4, 1.5, 0], 28],
    [0.61, [1.2, 2.4, 11.5], [1.42, 1.5, 0], 28],
    [0.7, [0.6, 2.7, 10.7], [1.84, 1.5, 0], 28],
    [1, [1.2, 2.5, 10.4], [1.84, 1.5, 0], 28],
  ]),
  upright: cameraPath([
    [0, [-3, 2.9, 11.4], [0, 1.6, 0], 28],
    [0.28, [-1.4, 2.4, 11.4], [0, 1.6, 0], 28],
    [0.42, [0.7, 2.7, 14.6], [0.7, 1.5, 0], 28],
    [0.54, [1.2, 2.9, 14.8], [0.72, 1.5, 0], 28],
    [0.7, [-0.75, 7.1, 15.1], [0.4, 1.2, 0.8], 28],
    [1, [-0.35, 6.8, 14.8], [0.4, 1.2, 0.8], 28],
  ]),
};

/** Tramo del recorrido en que entran los pedidos del día. */
const DAY = { from: 0.67, to: 0.88 } as const;
/** Pedidos por segundo que alcanzan a entrar cuando alguien salta hasta el final. */
const FASTEST = 110;
/** Con el día completo y sin nadie señalando, la hora más fuerte se enseña sola un momento. */
const PEAK = { from: 0.7, to: 3 } as const;
/** Segundos que se queda el aviso después del último pedido. */
const NOTICE_STAYS = 1.1;

/** Una venta completa: el anuncio, la página a la que lleva y los pedidos de un día, hora por hora. */
export const buildSales: SceneBuilder = (context) => {
  const { scene, camera, renderer, finish, compact, still, upright, labels } = context;
  const { ordersPerHour, hours } = labels.sales;
  const room = packingRoom(context);
  const layout = LAYOUT[upright ? "upright" : "landscape"];

  const screen = phoneScreen(renderer, labels.sales, { compact, environment: scene.environment });
  const smartphone = phone(screen.texture).group;
  const stand = phoneOnStand(smartphone);
  /** Lo que alumbra la pantalla: cálido con el anuncio, blanco con la tienda. */
  const screenLight = new THREE.PointLight("#ffffff", 0, 7, 1.6);
  screenLight.position.set(0, 1.7, 1.5);
  stand.add(screenLight);
  const product = lamp();
  const lampLight = new THREE.PointLight("#ffb066", 0, 11, 1.6);
  const boxes = orderBoxes(ordersPerHour, hours, seededRandom(8));
  boxes.group.position.fromArray(layout.boxes.at);
  boxes.group.scale.setScalar(layout.boxes.scale);
  scene.add(stand, product.group, lampLight, boxes.group);

  const travel = TRAVEL[upright ? "upright" : "landscape"];
  /** De la escala de la pantalla a la de la escena: así el producto sale de la foto sin saltar. */
  const screenWidth = PHONE_SCREEN.width * smartphone.scale.x;
  const inPhoto = new THREE.Vector3();
  const lampHome = new THREE.Vector3().fromArray(layout.lamp);
  const [adGlow, pageGlow] = [new THREE.Color("#ffb27a"), new THREE.Color("#eef3ff")];
  const total = ordersPerHour.reduce((sum, orders) => sum + orders, 0);
  const peak = ordersPerHour.indexOf(Math.max(...ordersPerHour));

  let seconds = still ? 0.6 : 0;
  let distance = 8;
  let arrived = 0;
  let sinceDone = 0;
  let sinceOrder = Infinity;
  let notice = 0;
  let open = 0;
  /** La hora que dejaron elegida con un clic o un toque. */
  let chosen: number | null = null;
  let shown: number | null = null;

  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const ray = new THREE.Ray();
  const glass = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const touched = new THREE.Vector3();
  const intoPhone = new THREE.Matrix4();

  /** La hora que señalan, en las cajas o en la gráfica del teléfono, si ya entró completa. */
  function hourAt(pointer: ScenePointer): number | null {
    if (open < 1) return null;
    raycaster.setFromCamera(cursor.set(pointer.x, pointer.y), camera);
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

  return {
    animated: true,

    pose(progress, aspect) {
      const pose = travel(progress);
      distance = pose.position.distanceTo(pose.target);
      return upright ? pose : openLens(pose, aspect);
    },
    offset: (aspect) => (aspect > 1.15 ? [-0.16, 0] : [0, 0.1]),

    tap(pointer) {
      const hour = hourAt(pointer);
      chosen = hour === chosen ? null : hour;
      if (hour !== null && !still) boxes.poke(hour);
    },

    update({ progress, elapsed, pointer }) {
      if (!still) room.clock.value = seconds += elapsed;
      finish.focus.value = distance;
      // En el celular las cajas quedan bastante más cerca que el teléfono: se cierra el lente.
      finish.aperture.value = upright ? lerp(0.7, 0.22, open) : 1.7;
      finish.vignette.value = 0.35;
      finish.bloom.value = 0.08;
      finish.occlusion.value = 0.9;
      finish.exposure.value = 1;
      finish.filmic.value = 0.6;

      stand.rotation.y = lerp(-0.2, upright ? 0 : 0.16, easeBetween(progress, 0.1, 0.55));
      stand.updateMatrixWorld();

      // El producto sale de la foto, pasa por delante del teléfono y se para a su lado.
      const out = easeBetween(progress, 0.39, 0.5);
      const swipe = easeBetween(progress, 0.28, 0.36);
      open = easeBetween(progress, 0.605, 0.645);
      receiveOrders(progress, elapsed);
      // El primer aviso llega sobre la tienda, y al tocarlo se abre la app.
      const first = easeBetween(progress, 0.57, 0.595) * (1 - progressIn(progress, 0.625, 0.645));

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
        touch: easeBetween(progress, 0.535, 0.55) * (1 - easeBetween(progress, 0.56, 0.575)),
        notice: Math.max(first, notice),
        open,
        arrived: Math.floor(arrived),
        hour,
      });
      screenLight.color.lerpColors(adGlow, pageGlow, swipe);
      screenLight.intensity = lerp(1.6, 2.6, swipe);

      smartphone.localToWorld(inPhoto.set(0, PHOTO.y * PHONE_SCREEN.width, 0.06));
      product.group.visible = out > 0.001;
      product.group.position.lerpVectors(inPhoto, lampHome, out);
      product.group.position.z += Math.sin(out * Math.PI) * 1.9;
      product.group.scale.setScalar(lerp(PHOTO.scale * screenWidth, LAMP_SCALE, out));
      const upstraight = 1 - out;
      product.group.rotation.set(
        (PHOTO.tilt - LEAN) * upstraight,
        stand.rotation.y * upstraight + out * 2.4,
        0,
      );
      const power = lerp(0.55, 1, easeBetween(progress, 0.48, 0.58));
      product.setPower(power);
      // La luz va dentro de la pantalla: ilumina la mesa y las cajas sin quemar el esmalte.
      lampLight.position.copy(product.group.position).setY(product.group.position.y + 1.25);
      lampLight.intensity = out * power * 10;
    },
    dispose() {
      screen.dispose();
      room.dispose();
    },
  };
};
