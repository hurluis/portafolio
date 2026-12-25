import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import type { SystemsLabels } from "../../../../application/ports";
import { castAndReceive, roundedPlate } from "../../geometry";
import { addDomeLights, studioEnvironment } from "../../lighting";
import { mirrorFloor } from "../../mirror-floor";
import type { SceneContext } from "../../scene-view";
import { phone, type Phone } from "../../phone";
import { canvasTexture, cardboard, labelTexture } from "../../textures";
import { CABLES, CUSTOMER, OWNER } from "./order-route";
import { BLOCK_GAP, BLOCK_HEIGHT, BLOCK_SIDE, type SystemsLayout } from "./systems-layout";

type Decal = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;

export interface Block {
  readonly group: THREE.Group;
  readonly body: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  readonly lamp: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  readonly serviceLabel: Decal;
  /** Los cuatro primeros también son los módulos del monolito. */
  readonly moduleLabel: Decal | null;
}

/** Letrero acostado sobre una superficie. */
function decal(texture: THREE.Texture, width: number, height: number): Decal {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

export function addStudio({ scene, renderer, compact }: SceneContext): void {
  scene.background = new THREE.Color("#050506");
  scene.environment = studioEnvironment(renderer, {
    background: "#0a0b0d",
    panels: [
      { at: [0, 15, -4], size: [18, 6], power: 7 },
      { at: [-15, 7, 4], size: [2.6, 14], power: 8, color: "#e8f0ff" },
      { at: [15, 6, -4], size: [2.6, 14], power: 6, color: "#fff1e2" },
      { at: [2, 6, 16], size: [14, 2.4], power: 2 },
    ],
  });
  scene.environmentIntensity = 0.8;
  scene.add(
    mirrorFloor({
      compact,
      width: 110,
      depth: 90,
      color: "#08090a",
      pool: { color: "#34363a", at: [0, 0], radius: 7 },
      strength: 0.45,
      blur: 1.4,
      falloff: 18,
    }),
  );
  addDomeLights(scene, {
    compact,
    power: 1.55,
    area: 8.2,
    radius: 20,
    far: 44,
    direction: [-6, 9, 5],
    softness: 11,
  });
}

/** Bloques de cerámica esmaltada con su nombre encima y una luz de estado. */
export function addBlocks(
  scene: THREE.Scene,
  { modules, services }: SystemsLabels,
  compact: boolean,
): readonly Block[] {
  const shape = roundedPlate(BLOCK_SIDE, BLOCK_SIDE, 0.2, BLOCK_HEIGHT, {
    bevel: 0.06,
    bevelSegments: compact ? 4 : 7,
  }).rotateX(-Math.PI / 2);
  const top = BLOCK_HEIGHT / 2 + 0.002;

  return services.map((service, part) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      shape,
      new THREE.MeshPhysicalMaterial({
        roughness: 0.34,
        clearcoat: 1,
        clearcoatRoughness: 0.09,
      }),
    );
    body.userData["part"] = part;
    group.add(castAndReceive(body));

    const addLabel = (text: string): Decal => {
      const label = decal(labelTexture(text), BLOCK_SIDE * 0.94, BLOCK_SIDE * 0.235);
      label.position.set(0, top, 0.12);
      group.add(label);
      return label;
    };
    const serviceLabel = addLabel(service);
    const moduleName = modules[part];

    const lamp = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.035, 0.2, 6, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#111111", emissiveIntensity: 2.2, roughness: 0.4 }),
    );
    lamp.position.set(0, top + 0.004, -0.3);
    group.add(lamp);
    scene.add(group);
    return {
      group,
      body,
      lamp,
      serviceLabel,
      moduleLabel: moduleName ? addLabel(moduleName) : null,
    };
  });
}

/** Bandeja del monolito: todo comparte la misma caja, con un cable que entra y otro que sale. */
export function addMonolithTray(scene: THREE.Scene): THREE.Group {
  const side = BLOCK_SIDE * 2 + BLOCK_GAP + 0.5;
  const tray = new THREE.Group();
  const base = new THREE.Mesh(
    roundedPlate(side, side, 0.34, 0.3, { bevel: 0.05, bevelSegments: 6 }).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: "#17191c",
      roughness: 0.4,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
    }),
  );
  base.position.y = 0.15;
  tray.add(castAndReceive(base));

  const rubber = new THREE.MeshPhysicalMaterial({
    color: "#e8ecf5",
    roughness: 0.45,
    clearcoat: 0.4,
  });
  for (const path of Object.values(CABLES)) {
    const cable = new THREE.Mesh(new THREE.TubeGeometry(path, 60, 0.07, 12), rubber);
    cable.castShadow = true;
    tray.add(cable);
  }
  scene.add(tray);
  return tray;
}

const PHONE_SCALE = 1.75;
const CHAT = { width: 720, height: 1546 } as const;

/** La conversación del dueño, vacía o con el pedido ya escrito. */
const chatTexture = ({ sender, message }: SystemsLabels["chat"], arrived: boolean) =>
  canvasTexture(CHAT.width, CHAT.height, (canvas, width, height) => {
    canvas.fillStyle = "#e9e4dc";
    canvas.fillRect(0, 0, width, height);
    canvas.fillStyle = "#1c5c4b";
    canvas.fillRect(0, 0, width, 210);
    canvas.fillStyle = "#cfe3dc";
    canvas.beginPath();
    canvas.arc(108, 136, 44, 0, 7);
    canvas.fill();
    canvas.fillStyle = "#ffffff";
    canvas.textBaseline = "middle";
    canvas.font = "600 46px Geist, sans-serif";
    canvas.fillText(sender, 184, 138);
    if (!arrived) return;
    canvas.fillStyle = "#ffffff";
    canvas.beginPath();
    canvas.roundRect(40, 268, width - 110, 92 + message.length * 72, 34);
    canvas.fill();
    canvas.fillStyle = "#1a1c1b";
    canvas.font = "480 43px Geist, sans-serif";
    message.forEach((line, i) => canvas.fillText(line, 84, 350 + i * 72));
  });

export interface Phones {
  readonly group: THREE.Group;
  /** `tap`, de 0 a 1, es la onda del toque del cliente; `arrived`, si el dueño ya tiene el pedido. */
  update(tap: number, arrived: boolean): void;
}

/** Los dos teléfonos, acostados en la mesa: el del cliente, con la tienda real, y el del dueño. */
export function addPhones(
  scene: THREE.Scene,
  storePage: THREE.Texture,
  chat: SystemsLabels["chat"],
): Phones {
  const [empty, full] = [chatTexture(chat, false), chatTexture(chat, true)];
  const lay = ({ group }: Phone, at: THREE.Vector3, turn: number) => {
    group.scale.setScalar(PHONE_SCALE);
    group.position.copy(at);
    group.rotation.set(-Math.PI / 2, 0, turn);
    return group;
  };
  const customer = phone(storePage);
  const owner = phone(empty);

  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1, 48),
    new THREE.MeshBasicMaterial({ color: "#1f7a3c", transparent: true, depthWrite: false }),
  );
  // El botón de WhatsApp en la captura de la tienda.
  ripple.position.set(0.281, -0.683, 0.044);
  customer.group.add(ripple);

  const group = new THREE.Group();
  group.add(lay(customer, CUSTOMER, 0.12), lay(owner, OWNER, -0.12));
  scene.add(group);
  return {
    group,
    update(tap, arrived) {
      ripple.visible = tap > 0 && tap < 1;
      ripple.scale.setScalar(0.05 + tap * 0.13);
      ripple.material.opacity = (1 - tap) * 0.9;
      owner.display.map = arrived ? full : empty;
    },
  };
}

/** El pedido que viaja: una caja como las de la escena de ventas. */
export function addOrder(scene: THREE.Scene): THREE.Mesh {
  const box = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.3, 0.46, 2, 0.02),
    new THREE.MeshStandardMaterial({ map: cardboard(), roughness: 0.8 }),
  );
  scene.add(castAndReceive(box));
  return box;
}

/** Anillo de vidrio por donde viajan los avisos, con una entrada para cada servicio. */
export function addMessageRing(
  scene: THREE.Scene,
  layout: SystemsLayout,
  { services, messages }: SystemsLabels,
) {
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#dfe6ee",
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    envMapIntensity: 1.6,
  });
  const points = Array.from({ length: 64 }, (_, k) => layout.onRing((k / 64) * Math.PI * 2));
  const ring = new THREE.Group();
  const loop = new THREE.CatmullRomCurve3(points, true);
  ring.add(new THREE.Mesh(new THREE.TubeGeometry(loop, 200, 0.17, 16, true), glass));
  for (let part = 0; part < services.length; part++) {
    const link = new THREE.LineCurve3(layout.onRing(layout.mouth(part)), layout.door(part));
    ring.add(new THREE.Mesh(new THREE.TubeGeometry(link, 1, 0.13, 14), glass));
  }
  const name = decal(
    labelTexture(messages, { color: "#ffffff", weight: 700, fontSize: 220 }),
    2,
    0.5,
  );
  name.position.set(0, 0.012, 0);
  scene.add(ring, name);

  return {
    /** De 0, guardado bajo el piso, a 1, armado. */
    raise(amount: number): void {
      ring.visible = name.visible = amount > 0.001;
      ring.scale.setScalar(0.6 + 0.4 * amount);
      ring.position.y = (1 - amount) * -0.6;
      glass.opacity = 0.26 * amount;
      name.material.opacity = 0.95 * amount;
    },
  };
}

export function addPearls(scene: THREE.Scene, count: number): THREE.InstancedMesh {
  const pearls = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.082, 18, 12),
    new THREE.MeshPhysicalMaterial({
      emissive: "#fff3df",
      emissiveIntensity: 1.7,
      roughness: 0.2,
      clearcoat: 1,
    }),
    count,
  );
  pearls.frustumCulled = false;
  pearls.castShadow = true;
  scene.add(pearls);
  return pearls;
}
