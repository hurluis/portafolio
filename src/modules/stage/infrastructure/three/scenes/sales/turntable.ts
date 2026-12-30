import * as THREE from "three";

import { damping, lerp } from "@/shared/kernel/interpolation";

import { castAndReceive } from "../../geometry";
import { canvasTexture } from "../../textures";
import { dropHeight, fallClock } from "./falling";

const PLATE = { radius: 1.6, height: 0.2 } as const;
/** Distancia del centro a la que se para cada producto. */
const RING = 1.1;
const DROP_HEIGHT = 6;
const TICKS = 72;

/** El borde del plato, con las rayas de los que usan para fotografiar productos. */
const ticks = () =>
  canvasTexture(4096, 40, (canvas, width, height) => {
    canvas.fillStyle = "#ffffff";
    canvas.fillRect(0, 0, width, height);
    canvas.fillStyle = "#3b3a38";
    for (let i = 0; i < TICKS; i++) {
      const long = i % 6 === 0;
      canvas.fillRect((i / TICKS) * width, 0, long ? 6 : 3, height * (long ? 0.62 : 0.34));
    }
  });

function plate(): THREE.Group {
  const { radius, height } = PLATE;
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.84, radius * 0.88, height * 0.4, 72),
    new THREE.MeshStandardMaterial({ color: "#0b0c0d", roughness: 0.7 }),
  );
  foot.position.y = height * 0.2;
  // Acrílico claro: recoge la luz de la página que está abierta en el teléfono.
  const acrylic = { color: "#c9c4bb", roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 };
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height * 0.52, 144, 1, true),
    new THREE.MeshPhysicalMaterial({ ...acrylic, map: ticks() }),
  );
  rim.position.y = height * 0.66;
  const top = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, height],
        [radius - 0.05, height],
        [radius - 0.02, height - 0.006],
        [radius, height - 0.024],
      ].map(([r = 0, y = 0]) => new THREE.Vector2(r, y)),
      144,
    ),
    new THREE.MeshPhysicalMaterial({ ...acrylic, side: THREE.DoubleSide }),
  );
  const group = new THREE.Group();
  group.add(...[foot, rim, top].map(castAndReceive));
  return group;
}

export interface Turntable {
  readonly group: THREE.Group;
  /** Dónde se para el producto `index`, en las coordenadas del plato. */
  slot(index: number): THREE.Vector3;
  update(frame: {
    /** Producto que queda al frente; entre dos números, va girando. */
    turn: number;
    /** Cuántos productos ya cayeron, sin contar el primero, que llega por su cuenta. */
    landed: number;
    hovered: number | null;
    elapsed: number;
  }): void;
  /** El producto que toca este rayo. */
  productUnder(ray: THREE.Ray): number | null;
}

/** Un plato giratorio de fotografía con los productos de la tienda, todos mirando hacia afuera. */
export function turntable(products: readonly THREE.Group[]): Turntable {
  const step = (Math.PI * 2) / products.length;
  const slot = (index: number) =>
    new THREE.Vector3(Math.sin(-index * step) * RING, PLATE.height, Math.cos(-index * step) * RING);
  const group = new THREE.Group();
  group.add(plate(), ...products);
  const spots = products.map((product, i) => {
    const at = slot(i);
    product.position.copy(at);
    product.rotation.y = -i * step;
    return { product, at, time: 0, lift: 0 };
  });
  const [foot, head] = [new THREE.Vector3(), new THREE.Vector3()];

  return {
    group,
    slot,
    update({ turn, landed, hovered, elapsed }) {
      group.rotation.y = turn * step;
      spots.forEach((spot, i) => {
        const { product, at } = spot;
        spot.lift = lerp(spot.lift, hovered === i ? 0.12 : 0, damping(12, elapsed));
        if (i > 0) {
          spot.time = fallClock(spot.time, i <= landed, elapsed);
          product.visible = spot.time > 0;
        }
        const falling = i > 0 ? dropHeight(spot.time, DROP_HEIGHT) : 0;
        product.position.set(at.x, at.y + falling + spot.lift, at.z);
      });
    },
    productUnder(ray) {
      let nearest = Infinity;
      let found: number | null = null;
      products.forEach((product, i) => {
        if (!product.visible) return;
        const height = product.userData["height"] as number;
        product.getWorldPosition(foot);
        product.localToWorld(head.set(0, height, 0));
        const reach = 0.3 * group.scale.x;
        const distance = foot.distanceTo(ray.origin);
        if (ray.distanceSqToSegment(foot, head) > reach * reach || distance > nearest) return;
        nearest = distance;
        found = i;
      });
      return found;
    },
  };
}
