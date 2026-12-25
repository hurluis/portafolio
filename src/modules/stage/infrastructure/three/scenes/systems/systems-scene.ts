import * as THREE from "three";

import { clamp, damping, easeBetween, lerp, smootherstep } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import type { SceneBuilder } from "../../scene-view";
import { createMessageTraffic, insideMonolith } from "./message-traffic";
import { systemsLayout } from "./systems-layout";
import {
  addBlocks,
  addMessageRing,
  addMonolithTray,
  addPearls,
  addStudio,
  type Block,
} from "./systems-set";

const MODULES = 4;
const MORPH_SECONDS = 1.7;
/** Mensajes que caben en el canal del monolito. */
const MONOLITH_MESSAGES = 14;
const COLORS = {
  body: new THREE.Color("#dfe2e4"),
  off: new THREE.Color("#24262a"),
  working: new THREE.Color("#2fbf5a"),
  broken: new THREE.Color("#ff3b20"),
};

const SHOTS = {
  landscape: {
    monolith: { position: [-3.4, 6.6, 7.6], target: [0, 0.2, 0] },
    services: { position: [-1.6, 17.2, 13.6], target: [0, 0, 0] },
    fov: 28,
  },
  upright: {
    monolith: { position: [-2.5, 11.9, 10.4], target: [0, 0.2, 0] },
    services: { position: [0, 31.5, 21.7], target: [0, 0, 0] },
    fov: 30,
  },
} as const;

/**
 * Dos formas de armar un sistema. La tienda es un solo programa con cuatro módulos; la aseguradora
 * son nueve servicios que se avisan por Kafka. Al dañar una pieza se ve hasta dónde llega el daño.
 */
export const buildSystems: SceneBuilder = (context) => {
  const { scene, camera, finish, upright, compact, still, labels } = context;
  const random = seededRandom(5);
  const parts = labels.parts.services.length;
  const layout = systemsLayout(parts, upright);

  addStudio(context);
  const blocks = addBlocks(scene, labels.parts, compact);
  const tray = addMonolithTray(scene);
  const ring = addMessageRing(scene, layout, parts);
  const traffic = createMessageTraffic(layout, { parts, size: upright ? 34 : 46, random });
  const pearls = addPearls(scene, traffic.size);

  let kind: "monolith" | "services" = "monolith";
  let broken: ReadonlySet<number> = new Set();
  /** 0 es el monolito, 1 son los servicios. */
  let morph = 0;
  let power = 1;
  let clock = 0;
  const damage = new Float32Array(parts);
  const pearlSize = new Float32Array(traffic.size);
  const channelClock = new Float32Array(traffic.size);

  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  function partAt(pointer: { x: number; y: number }): number {
    raycaster.setFromCamera(cursor.set(pointer.x, pointer.y), camera);
    const reachable = blocks.slice(0, kind === "monolith" ? MODULES : parts);
    const [hit] = raycaster.intersectObjects(reachable.map((block) => block.body));
    return typeof hit?.object.userData["part"] === "number" ? hit.object.userData["part"] : -1;
  }

  /** Los módulos se separan hasta su lugar en el anillo; los demás servicios llegan desde arriba. */
  function placeBlock({ group }: Block, part: number, hovered: boolean): void {
    const delay = part * 0.035;
    const travel = easeBetween(morph, 0.08 + delay, 0.62 + delay);
    if (part < MODULES) {
      const jump = Math.sin(travel * Math.PI);
      group.position.lerpVectors(layout.shelf(part), layout.seat(part), travel);
      group.position.y += jump * 1.5 + (1 - travel) * 0.28;
      group.rotation.y = jump * 0.35;
    } else {
      group.position.copy(layout.seat(part));
      group.position.y += (1 - easeBetween(morph, 0.2 + delay, 0.72 + delay)) * 13;
      group.rotation.y = (1 - travel) * 0.6;
      group.visible = morph > 0.02;
    }
    const hurt = damage[part] ?? 0;
    group.position.y += (hovered ? 0.07 : 0) - hurt * 0.17;
    group.rotation.z = hurt * 0.11;
  }

  function paintBlock({ body, lamp, serviceLabel, moduleLabel }: Block, part: number): void {
    const delay = part * 0.035;
    const travel = easeBetween(morph, 0.08 + delay, 0.62 + delay);
    const hurt = damage[part] ?? 0;
    const off = Math.max(hurt, moduleLabel ? (1 - power) * (1 - travel) : 0);
    body.material.color.copy(COLORS.body).lerp(COLORS.off, off * 0.85);
    body.material.envMapIntensity = 1 - off * 0.55;
    lamp.material.emissive.copy(COLORS.working).lerp(COLORS.broken, hurt);
    lamp.material.emissiveIntensity =
      hurt > 0.5 ? 2.2 + Math.sin(clock * 7) * 1.2 : 2.2 * (1 - off);
    serviceLabel.material.opacity = moduleLabel ? clamp(travel * 3 - 1.6) : 1;
    if (moduleLabel) moduleLabel.material.opacity = clamp(1 - travel * 3);
  }

  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const straight = new THREE.Quaternion();
  function movePearls(elapsed: number): void {
    const running = still ? 0 : elapsed;
    traffic.begin(broken);
    for (let i = 0; i < traffic.size; i++) {
      let visible = 0;
      if (morph > 0.93) visible = traffic.move(i, running, at) ? 1 : 0;
      else if (morph < 0.05 && i < MONOLITH_MESSAGES) {
        channelClock[i] = (channelClock[i] ?? 0) + running * power;
        insideMonolith(i, channelClock[i] ?? 0, at);
        visible = power;
      }
      const shown = lerp(pearlSize[i] ?? 0, visible, damping(10, elapsed));
      pearlSize[i] = shown;
      pearls.setMatrixAt(i, matrix.compose(at, straight, size.setScalar(Math.max(shown, 1e-4))));
    }
    pearls.instanceMatrix.needsUpdate = true;
  }

  const { monolith, services, fov } = SHOTS[upright ? "upright" : "landscape"];
  const position = new THREE.Vector3();
  const target = new THREE.Vector3();

  return {
    animated: true,
    sway: 0.8,

    pose() {
      const k = smootherstep(morph);
      position.fromArray(monolith.position).lerp(at.fromArray(services.position), k);
      target.fromArray(monolith.target).lerp(at.fromArray(services.target), k);
      return { position, target, fov };
    },
    offset: (aspect) => (aspect > 1.15 ? [-0.16, 0] : [0, lerp(0.165, 0.185, smootherstep(morph))]),

    update({ elapsed, pointer }) {
      clock += elapsed;
      finish.focus.value = position.distanceTo(target) * 0.98;
      finish.aperture.value = upright ? 0.25 : 0.6;
      finish.vignette.value = 0.3;
      finish.bloom.value = 0.07;
      finish.exposure.value = 1;
      finish.filmic.value = 0;

      const goal = kind === "monolith" ? 0 : 1;
      const step = still ? 1 : elapsed / MORPH_SECONDS;
      morph += clamp(goal - morph, -step, step);
      const stopped = kind === "monolith" && broken.size > 0;
      power = lerp(power, stopped ? 0 : 1, damping(7, elapsed));

      const hovered = pointer.inside ? partAt(pointer) : -1;
      if (pointer.inside) context.setCursor(hovered < 0 ? "" : "pointer");

      const sunk = easeBetween(morph, 0, 0.45);
      tray.position.y = -sunk * 0.9;
      tray.visible = sunk < 0.999;
      ring.raise(easeBetween(morph, 0.45, 0.95));
      blocks.forEach((block, part) => {
        damage[part] = lerp(damage[part] ?? 0, broken.has(part) ? 1 : 0, damping(9, elapsed));
        placeBlock(block, part, part === hovered);
        paintBlock(block, part);
      });
      movePearls(elapsed);
    },

    receive(signal) {
      if (signal.type !== "system") return;
      kind = signal.kind;
      broken = new Set(signal.broken);
    },
    tap(pointer) {
      const part = partAt(pointer);
      if (part >= 0) context.onPartTapped(part);
    },
  };
};
