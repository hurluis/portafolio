import * as THREE from "three";

import { easeBetween, lerp, progressIn } from "@/shared/kernel/interpolation";

import { cameraPath } from "../../camera-path";
import { PHONE, phone, PHONE_SCREEN } from "../../phone";
import type { SceneBuilder } from "../../scene-view";
import { addStudio, type StudioOptions } from "../../studio";
import { laptop, phoneStand } from "./devices";
import { codeLayer, dataLayer, interfaceLayer, testsLayer } from "./layers";

/** Cuándo se cuenta cada capa: interfaz, código, datos y pruebas. */
const TURNS = [
  { from: 0.36, to: 0.48 },
  { from: 0.5, to: 0.61 },
  { from: 0.63, to: 0.74 },
  { from: 0.76, to: 0.87 },
] as const;

/** La captura del celular es más alta que la pantalla: se recorta abajo, sin deformarla. */
const PHONE_CROP = (PHONE_SCREEN.height / PHONE_SCREEN.width) * (585 / 1140);

const travel = cameraPath([
  [0, [-3.4, 4.6, 8.2], [0, 0.35, 0.1], 26],
  [0.17, [0, 1.75, 8.4], [0, 1.08, -0.6], 25],
  [0.27, [0, 1.6, 7.6], [0, 1.12, -0.6], 25],
  [0.4, [7, 3.5, 7.6], [0.2, 1.35, 0.55], 27],
  [0.55, [6.6, 3.3, 7.4], [0.2, 1.55, 0.35], 27],
  [0.68, [6.1, 3.1, 7.2], [0.1, 1.6, 0], 27],
  [0.82, [5.5, 2.9, 7], [0, 1.65, -0.4], 27],
  [0.96, [-1.9, 2.2, 10.9], [0.62, 0.95, -0.2], 26],
  [1, [-1.6, 2, 10.6], [0.62, 0.95, -0.2], 26],
]);

/** Estudio a oscuras: el metal se dibuja solo con los reflejos de cuatro cajas de luz. */
const STUDIO: StudioOptions = {
  environment: {
    background: "#08090a",
    panels: [
      { at: [0, 13, -3], size: [16, 5], power: 7 },
      { at: [-14, 5, 3], size: [2.2, 14], power: 9, color: "#e8f0ff" },
      { at: [14, 5, -3], size: [2.6, 13], power: 7, color: "#fff1e2" },
      { at: [3, 6, 15], size: [14, 2.4], power: 2.2 },
    ],
    intensity: 1.75,
  },
  floor: { color: "#1b1c1f", pool: { at: [0, 0.2], reach: 7.5 }, strength: 0.75, y: -0.012 },
  lights: {
    power: 3,
    area: 4.4,
    center: [0, 0.8, 0],
    direction: [-5, 9, 6],
    softness: 13,
  },
  air: { color: "#b4bcc8", power: 0.022, from: [-0.45, -1] },
  beam: { at: [-0.6, 0, -1.4], height: 9, radius: 4.2, power: 0.05 },
};

/** Una tienda por dentro: el portátil abre, la pantalla se separa en capas y vuelve a armarse. */
export const buildStore: SceneBuilder = async (context) => {
  const { scene, finish, compact, still, loadTexture } = context;
  const [desktop, mobile] = await Promise.all([
    loadTexture("images/store-desktop.jpg"),
    loadTexture("images/store-phone.jpg"),
  ]);
  const clock = addStudio(context, STUDIO);

  const computer = laptop(desktop, compact);
  const smartphone = phoneStand(phone(mobile, Math.min(PHONE_CROP, 1)).group, PHONE.height);
  const layers = [
    interfaceLayer(desktop as THREE.Texture<HTMLImageElement>),
    codeLayer(),
    dataLayer(),
    testsLayer(),
  ];
  const stack = new THREE.Group();
  stack.position.set(0, 1.05, 0.05);
  stack.add(...layers.map(({ group }) => group));
  computer.lid.add(stack);
  scene.add(computer.group, smartphone);

  function moveLayers(progress: number, opened: number): void {
    layers.forEach(({ group }, i) => {
      const { from, to } = TURNS[i] ?? TURNS[0];
      const turn =
        easeBetween(progress, from - 0.03, from + 0.025) *
        (1 - easeBetween(progress, to - 0.01, to + 0.03));
      // La capa que ya se contó sube y sale de cuadro; al final bajan todas, de atrás hacia adelante.
      const back = 0.865 + (2 - i) * 0.012;
      const isLast = i === layers.length - 1;
      const away = isLast
        ? 0
        : easeBetween(progress, to - 0.005, to + 0.045) *
          (1 - easeBetween(progress, back, back + 0.05));
      const depth = opened * (0.32 + (3 - i) * 0.55 + turn * (0.25 + i * 0.42));
      group.position.set(0, turn * 0.2 * opened + away * 4.6, depth - (1 - opened) * i * 0.012);
      group.rotation.x = away * 0.5;
      group.scale.setScalar(1 + turn * 0.05);
      group.visible = away < 0.99;
    });
    const spread = easeBetween(progress, 0.33, 0.42) * (1 - easeBetween(progress, 0.48, 0.53));
    layers[0]?.play?.(opened * (0.35 + 0.65 * spread));
    layers[3]?.play?.(progressIn(progress, 0.755, 0.835));
  }

  const back = new THREE.Vector3();
  let wide = true;

  return {
    animated: !still,

    // En pantallas angostas la cámara retrocede para que el objeto quepa completo.
    pose(progress, aspect) {
      wide = aspect > 1.15;
      const pose = travel(progress);
      const retreat = lerp(2.12, 1, progressIn(aspect, 0.46, 1.45));
      back.copy(pose.position).sub(pose.target).multiplyScalar(retreat);
      pose.position.copy(pose.target).add(back);
      return pose;
    },
    offset: (aspect) => (aspect > 1.15 ? [-0.15, 0] : [0, 0.13]),

    update({ progress, now }) {
      if (!still) clock.value = now;
      finish.focus.value = back.length() * 0.97;
      finish.aperture.value = wide ? 0.7 : 0.3;
      finish.vignette.value = 0.3;
      finish.bloom.value = 0.06;
      finish.occlusion.value = 0.85;
      finish.exposure.value = 1;
      finish.filmic.value = 0.35;

      const lidOpen = easeBetween(progress, 0.02, 0.17);
      const opened = easeBetween(progress, 0.28, 0.4) * (1 - easeBetween(progress, 0.905, 0.96));
      computer.lid.rotation.x = lerp(Math.PI / 2 - 0.012, lerp(-0.3, -0.1, opened), lidOpen);
      computer.setBrightness(easeBetween(progress, 0.06, 0.15) * lerp(0.92, 0.16, opened));
      stack.visible = opened > 0.002;
      moveLayers(progress, opened);

      const arrival = easeBetween(progress, 0.93, 0.985);
      smartphone.visible = arrival > 0.001;
      smartphone.position.set(lerp(6.8, 2.2, arrival), 0, lerp(1.9, 1.05, arrival));
      smartphone.rotation.y = lerp(-2.4, -0.32, arrival);
    },
  };
};
