import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { seededRandom } from "@/shared/kernel/random";

import { dustCloud } from "../../dust";
import { castAndReceive, roundedPlate } from "../../geometry";
import { studioEnvironment } from "../../lighting";
import type { SceneContext } from "../../scene-view";
import { canvasTexture, cardboard } from "../../textures";
import { woodenDesk } from "./wooden-desk";

type Triple = readonly [x: number, y: number, z: number];

const WALL = { width: 60, height: 26, z: -9 } as const;
const SHELVES = [3.6, 8.4] as const;

/** Cajas de verdad, desenfocadas al fondo: medidas, sitio y giro. */
const CARTONS: readonly { size: Triple; at: Triple; turn: number }[] = [
  { size: [3, 1.2, 2.2], at: [1.2, 3.72, -7.9], turn: 0.04 },
  { size: [2.4, 1, 1.9], at: [1, 4.92, -7.9], turn: -0.09 },
  { size: [2.2, 2.7, 2.1], at: [4.4, 3.72, -7.8], turn: 0.1 },
  { size: [2.8, 1.7, 2], at: [8.2, 3.72, -7.8], turn: -0.12 },
  { size: [3.6, 2.3, 2.6], at: [9, 0, -6.8], turn: -0.2 },
];

/** La luz de la calle pasa por una persiana: franjas de borde suave y el marco en la mitad. */
const blinds = () =>
  canvasTexture(512, 512, (canvas, width, height) => {
    canvas.fillStyle = "#000000";
    canvas.fillRect(0, 0, width, height);
    const [top, bottom, slats] = [70, 442, 13];
    const step = (bottom - top) / slats;
    for (let i = 0; i < slats; i++) {
      const y = top + i * step;
      const slit = canvas.createLinearGradient(0, y, 0, y + step);
      slit.addColorStop(0.12, "#000000");
      slit.addColorStop(0.38, "#ffffff");
      slit.addColorStop(0.62, "#ffffff");
      slit.addColorStop(0.88, "#000000");
      canvas.fillStyle = slit;
      canvas.fillRect(0, y, width, step);
    }
    const frame = canvas.createLinearGradient(0, 0, width, 0);
    const [dark, clear] = ["rgb(0 0 0 / 1)", "rgb(0 0 0 / 0)"];
    for (const [at, shade] of [
      [0.08, dark],
      [0.13, clear],
      [0.47, clear],
      [0.485, dark],
      [0.515, dark],
      [0.53, clear],
      [0.87, clear],
      [0.92, dark],
    ] as const)
      frame.addColorStop(at, shade);
    canvas.fillStyle = frame;
    canvas.fillRect(0, 0, width, height);
  });

/** La tira de luz de debajo del primer estante, que baja por la pared y se apaga hacia el texto. */
const shelfGlow = () =>
  canvasTexture(256, 256, (canvas, width, height) => {
    canvas.fillStyle = "#000000";
    canvas.fillRect(0, 0, width, height);
    const from = height * (1 - SHELVES[0] / WALL.height);
    const down = canvas.createLinearGradient(0, from, 0, height);
    down.addColorStop(0, "rgb(255 255 255 / 1)");
    down.addColorStop(0.3, "rgb(255 255 255 / 0.32)");
    down.addColorStop(1, "rgb(255 255 255 / 0)");
    canvas.fillStyle = down;
    canvas.fillRect(0, from, width, height - from);
    const across = canvas.createLinearGradient(0, 0, width, 0);
    across.addColorStop(0.42, "rgb(0 0 0 / 1)");
    across.addColorStop(0.56, "rgb(0 0 0 / 0)");
    across.addColorStop(0.68, "rgb(0 0 0 / 0.5)");
    canvas.fillStyle = across;
    canvas.fillRect(0, 0, width, height);
  });

/** Rollo de cinta de empaque, acostado sobre la mesa. */
function tapeRoll(): THREE.Group {
  const ring = (inner: number, outer: number, height: number) =>
    new THREE.LatheGeometry(
      [
        [inner, 0],
        [outer - 0.03, 0],
        [outer, 0.03],
        [outer, height - 0.03],
        [outer - 0.03, height],
        [inner, height],
        [inner, 0],
      ].map(([radius = 0, y = 0]) => new THREE.Vector2(radius, y)),
      72,
    );
  const tape = new THREE.MeshPhysicalMaterial({
    color: "#8a5d30",
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  });
  const core = new THREE.MeshStandardMaterial({ color: "#b79468", roughness: 0.9 });
  const group = new THREE.Group();
  group.add(
    castAndReceive(new THREE.Mesh(ring(0.74, 1.05, 0.96), tape)),
    castAndReceive(new THREE.Mesh(ring(0.68, 0.74, 0.98), core)),
  );
  return group;
}

/** Impresora térmica con una guía a medio salir. */
function labelPrinter(): THREE.Group {
  const shell = new THREE.MeshPhysicalMaterial({
    color: "#2b2e32",
    roughness: 0.5,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });
  const base = castAndReceive(new THREE.Mesh(new RoundedBoxGeometry(3.3, 1.5, 4, 4, 0.16), shell));
  base.position.y = 0.75;
  const lid = castAndReceive(new THREE.Mesh(new RoundedBoxGeometry(3.3, 1.2, 3.6, 4, 0.3), shell));
  lid.position.set(0, 1.98, -0.2);
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.12, 0.3),
    new THREE.MeshBasicMaterial({ color: "#030303" }),
  );
  slot.position.set(0, 1.5, 1.9);
  // La guía sale recta y se dobla hacia la mesa por su propio peso.
  const sheet = new THREE.PlaneGeometry(2.1, 2.4, 1, 24);
  const position = sheet.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const along = 1.2 - position.getY(i);
    const bend = Math.min(along / 1.9, 1.15);
    position.setXYZ(i, position.getX(i), -0.62 * bend * bend, along - 0.2 * bend * bend);
  }
  sheet.computeVertexNormals();
  const guide = new THREE.Mesh(
    sheet,
    new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      roughness: 0.75,
      map: canvasTexture(256, 292, (canvas, width, height) => {
        canvas.fillStyle = "#a5a29b";
        canvas.fillRect(0, 0, width, height);
        canvas.fillStyle = "#3b3a38";
        const random = seededRandom(5);
        for (let x = 28; x < width - 32; x += 6) canvas.fillRect(x, 150, 1 + random() * 4, 70);
        [34, 62, 84, 106].forEach((y, i) => canvas.fillRect(28, y, i ? 130 - i * 18 : 190, 9));
      }),
    }),
  );
  guide.position.set(0, 1.5, 1.95);
  const group = new THREE.Group();
  group.add(base, lid, slot, castAndReceive(guide));
  return group;
}

/** Sobres de envío apilados sin mucho cuidado. */
function mailers(): THREE.Group {
  const group = new THREE.Group();
  ["#6f5638", "#4b4e52", "#6f5638", "#55595d"].forEach((color, i) => {
    const mailer = new THREE.Mesh(
      roundedPlate(4.4, 3.1, 0.12, 0.17, { bevel: 0.07 }),
      new THREE.MeshStandardMaterial({ color, roughness: 0.82 }),
    );
    mailer.rotation.set(-Math.PI / 2, 0, [0.08, -0.14, 0.2, -0.03][i] ?? 0);
    mailer.position.set((i % 2) * 0.16, 0.09 + i * 0.17, (i % 3) * 0.1);
    group.add(castAndReceive(mailer));
  });
  return group;
}

function cartons(): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 2, 0.012),
    cardboard(),
    CARTONS.length,
  );
  const [place, turn, scale] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  const up = new THREE.Vector3(0, 1, 0);
  CARTONS.forEach(({ size, at: [x, y, z], turn: angle }, i) => {
    scale.fromArray(size);
    place.set(x, y + scale.y / 2, z);
    mesh.setMatrixAt(
      i,
      new THREE.Matrix4().compose(place, turn.setFromAxisAngle(up, angle), scale),
    );
  });
  return castAndReceive(mesh);
}

/** La luz de la ventana: la única que hace sombra, y la persiana va puesta en ella. */
function windowLight(compact: boolean): THREE.SpotLight {
  const light = new THREE.SpotLight("#b9cdf5", 4.6, 0, 0.36, 0.1, 0);
  light.position.set(-13, 12, 13);
  light.target.position.set(4.2, 1.2, -3.4);
  light.map = blinds();
  light.castShadow = true;
  light.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  light.shadow.camera.near = 6;
  light.shadow.camera.far = 40;
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.015;
  light.shadow.radius = 5;
  return light;
}

export interface PackingRoom {
  /** Reloj del polvo. */
  readonly clock: THREE.IUniform<number>;
  dispose(): void;
}

/** Una mesa de empaque de noche: madera, estantes al fondo y la luz de la calle por la persiana. */
export function packingRoom(context: SceneContext): PackingRoom {
  const { scene, renderer, finish, compact, upright } = context;
  scene.background = new THREE.Color("#050607");
  scene.environment = studioEnvironment(renderer, {
    background: "#07080a",
    panels: [
      { at: [-14, 8, 8], size: [5, 9], power: 5, color: "#c8d8ff" },
      { at: [10, 5, 10], size: [2.4, 10], power: 3, color: "#ffd9b0" },
      { at: [0, 14, -2], size: [14, 4], power: 2.4, color: "#dfe8ff" },
    ],
  });
  scene.environmentIntensity = 0.5;

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(WALL.width, WALL.height),
    new THREE.MeshStandardMaterial({
      color: "#3b444b",
      roughness: 0.95,
      emissive: "#ffb27a",
      emissiveIntensity: 0.16,
      emissiveMap: shelfGlow(),
    }),
  );
  wall.position.set(0, WALL.height / 2, WALL.z);
  wall.receiveShadow = true;
  const planks = new THREE.InstancedMesh(
    new RoundedBoxGeometry(17, 0.24, 2.6, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: "#3a2114", roughness: 0.55 }),
    SHELVES.length,
  );
  SHELVES.forEach((y, i) =>
    planks.setMatrixAt(i, new THREE.Matrix4().setPosition(0.6, y, WALL.z + 1.3)),
  );
  const desk = woodenDesk(renderer, { compact, width: WALL.width, depth: 40 });
  desk.position.z = WALL.z + 20;

  const printer = labelPrinter();
  printer.position.set(1.9, 0, -6.3);
  printer.rotation.y = 0.18;
  const tape = tapeRoll();
  tape.position.set(6.7, 0.55, -4.3);
  const envelopes = mailers();
  envelopes.position.set(6.5, 0, -4.4);
  envelopes.rotation.y = 0.22;
  envelopes.scale.setScalar(0.8);

  const light = windowLight(compact);
  // Relleno corto y sin sombra: aclara lo que está en la mesa y no llega al fondo.
  const fill = new THREE.PointLight("#ffe2c4", 9, 9, 1.4);
  if (upright) fill.position.set(0.4, 4.6, 8);
  else fill.position.set(2.6, 4.2, 4.6);
  const random = seededRandom(31);
  const dust = dustCloud({
    finish,
    count: compact ? 70 : 340,
    place: () => [random() * 12 - 5, 0.3 + random() * 6, random() * 11 - 7],
    drift: 0.35,
    size: 0.011,
    power: 0.5,
    color: [0.8, 0.88, 1],
  });
  scene.add(
    wall,
    castAndReceive(planks),
    desk,
    cartons(),
    printer,
    tape,
    envelopes,
    light,
    light.target,
    fill,
    dust.points,
  );
  return { clock: dust.clock, dispose: () => light.map?.dispose() };
}
