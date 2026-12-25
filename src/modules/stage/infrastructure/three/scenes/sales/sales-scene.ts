import * as THREE from "three";

import { easeBetween, lerp, progressIn } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { cameraPath, openLens } from "../../camera-path";
import { addDomeLights, studioEnvironment } from "../../lighting";
import { mirrorFloor } from "../../mirror-floor";
import { phone, PHONE, PHONE_SCREEN } from "../../phone";
import type { SceneBuilder, SceneContext } from "../../scene-view";
import { lamp } from "./lamp";
import { orderBoxes } from "./order-boxes";
import { PHOTO, phoneScreen } from "./phone-screen";

/** El teléfono y la lámpara se ven grandes; las cajas, del tamaño de una bodega de juguete. */
const PHONE_SCALE = 2;
const PHONE_HEIGHT = (PHONE.height * PHONE_SCALE) / 2;
/** El teléfono y la lámpara empiezan al frente y se hacen a los lados cuando caen los pedidos. */
const PHONE_AT = {
  front: new THREE.Vector3(0, PHONE_HEIGHT, 0),
  aside: new THREE.Vector3(-2.9, PHONE_HEIGHT, -1.6),
};
const LAMP_AT = {
  front: new THREE.Vector3(1.75, 0, 0.55),
  aside: new THREE.Vector3(4.75, 0, -1.9),
  asideUpright: new THREE.Vector3(-2.5, 0, 3.4),
};
const BOXES_AT = new THREE.Vector3(0.95, 0, -2.2);
const LAMP_SCALE = 1.12;

const TRAVEL = {
  landscape: cameraPath([
    [0, [-3.1, 2.3, 8.6], [0, 1.55, 0], 28],
    [0.3, [-1.2, 1.8, 7.8], [0, 1.6, 0], 28],
    [0.44, [0.6, 1.9, 8.2], [0.5, 1.5, 0], 28],
    [0.58, [1.5, 1.9, 8.8], [0.75, 1.4, 0], 28],
    [0.72, [-1.6, 3.7, 17.4], [0.8, 2.45, -1.6], 28],
    [1, [-1, 3.4, 16.6], [0.8, 2.45, -1.6], 28],
  ]),
  upright: cameraPath([
    [0, [-3.4, 2.6, 13.6], [0, 1.6, 0], 28],
    [0.3, [-1.6, 2, 12.8], [0, 1.6, 0], 28],
    [0.44, [0.8, 2.1, 14], [0.55, 1.5, 0], 28],
    [0.58, [1.6, 2.1, 15.6], [0.8, 1.4, 0], 28],
    [0.73, [-2.7, 6.6, 35.5], [-0.05, 2.4, -1.6], 28],
    [1, [-1.9, 6.2, 34.5], [-0.05, 2.4, -1.6], 28],
  ]),
};

function addStudio({ scene, renderer, compact }: SceneContext): void {
  scene.background = new THREE.Color("#050506");
  scene.environment = studioEnvironment(renderer, {
    background: "#0a0908",
    panels: [
      { at: [0, 14, -3], size: [16, 5], power: 6 },
      { at: [-14, 5, 4], size: [2.4, 14], power: 8, color: "#e8f0ff" },
      { at: [14, 6, 0], size: [2.6, 13], power: 6, color: "#ffe9d2" },
      { at: [2, 5, 16], size: [14, 2.4], power: 2 },
    ],
  });
  scene.environmentIntensity = 1.1;
  scene.add(
    mirrorFloor({
      compact,
      width: 110,
      depth: 90,
      color: "#080708",
      pool: { color: "#45403b", at: [0.6, -0.6], radius: 7 },
      strength: 0.5,
      blur: 1.3,
      falloff: 17,
    }),
  );
  addDomeLights(scene, {
    compact,
    power: 3.3,
    area: 7,
    center: [0.4, 2, -1.4],
    radius: 18,
    far: 40,
    direction: [-6, 9, 6],
    softness: 11,
  });
}

/** Una venta completa: el anuncio, la página a la que lleva y los pedidos de un día, hora por hora. */
export const buildSales: SceneBuilder = (context) => {
  const { scene, renderer, finish, compact, still, upright, labels } = context;
  addStudio(context);

  const screen = phoneScreen(renderer, labels.sales, { compact, environment: scene.environment });
  const smartphone = phone(screen.texture).group;
  smartphone.scale.setScalar(PHONE_SCALE);
  const product = lamp();
  const glow = new THREE.PointLight("#ffb066", 0, 9, 1.7);
  const boxes = orderBoxes(labels.sales.ordersPerHour, labels.sales.hours, seededRandom(8));
  boxes.group.position.copy(BOXES_AT);
  scene.add(smartphone, product.group, glow, boxes.group);

  const travel = TRAVEL[upright ? "upright" : "landscape"];
  /** Donde está la foto en la pantalla: de ahí sale el producto. */
  const photoWidth = PHONE_SCREEN.width * PHONE_SCALE;
  const inPhoto = new THREE.Vector3(0, PHONE_HEIGHT + PHOTO.y * photoWidth, 0.1);
  const lampAside = upright ? LAMP_AT.asideUpright : LAMP_AT.aside;
  let seconds = still ? 0.6 : 0;
  let distance = 8;

  return {
    animated: true,

    pose(progress, aspect) {
      const pose = travel(progress);
      distance = pose.position.distanceTo(pose.target);
      return upright ? pose : openLens(pose, aspect);
    },
    offset: (aspect) => (aspect > 1.15 ? [-0.16, 0] : [0, 0.17]),

    update({ progress, elapsed }) {
      if (!still) seconds += elapsed;
      finish.focus.value = distance * 0.97;
      finish.aperture.value = upright ? 0.25 : 0.6;
      finish.vignette.value = 0.3;
      finish.bloom.value = 0.07;
      finish.exposure.value = 1;
      finish.filmic.value = 0;

      if (progress < 0.75 || seconds < 1) screen.draw(seconds, easeBetween(progress, 0.3, 0.39));

      const aside = easeBetween(progress, 0.56, 0.74);
      smartphone.position.lerpVectors(PHONE_AT.front, PHONE_AT.aside, aside);
      smartphone.rotation.y = lerp(-0.2, 0.22, easeBetween(progress, 0.1, 0.55));

      // El producto sale de la foto, pasa por delante del teléfono y se para a su lado.
      const out = easeBetween(progress, 0.42, 0.55);
      product.group.visible = out > 0.001;
      product.group.position.lerpVectors(inPhoto, LAMP_AT.front, out).lerp(lampAside, aside);
      product.group.position.z += Math.sin(out * Math.PI) * 1.1;
      product.group.scale.setScalar(lerp(PHOTO.scale * photoWidth, LAMP_SCALE, out));
      product.group.rotation.set(PHOTO.tilt * (1 - out), out * 2.4, 0);
      const power = lerp(0.55, 1, easeBetween(progress, 0.5, 0.6));
      product.setPower(power);
      // La luz va dentro de la pantalla: ilumina el piso y las cajas sin quemar el esmalte.
      glow.position.copy(product.group.position).setY(product.group.position.y + 1.25);
      glow.intensity = out * power * 9;

      boxes.fall(progressIn(progress, 0.62, 0.95));
    },
    dispose: screen.dispose,
  };
};
