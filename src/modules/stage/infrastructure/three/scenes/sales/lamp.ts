import * as THREE from "three";

import { castAndReceive } from "../../geometry";

/** Perfil de la lámpara, del centro hacia afuera: [radio, altura]. */
const BODY = [
  [0, 0],
  [0.4, 0],
  [0.43, 0.02],
  [0.43, 0.06],
  [0.4, 0.085],
  [0.1, 0.1],
  [0.062, 0.14],
  [0.058, 0.9],
  [0.09, 0.95],
  [0.09, 1.02],
  [0, 1.02],
] as const;
const SHADE = [
  [0.09, 0.985],
  [0.5, 0.94],
  [0.6, 0.955],
  [0.635, 1.01],
  [0.61, 1.13],
  [0.52, 1.28],
  [0.37, 1.4],
  [0.19, 1.47],
  [0, 1.49],
] as const;

const lathe = (profile: readonly (readonly [number, number])[], smooth: boolean) => {
  const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
  const curve = smooth ? new THREE.SplineCurve(points).getPoints(48) : points;
  return new THREE.LatheGeometry(curve, 64);
};

export interface Lamp {
  readonly group: THREE.Group;
  /** Brillo de la pantalla, entre 0 y 1. */
  setPower(amount: number): void;
}

/** El producto del ejemplo: una lámpara portátil. */
export function lamp(): Lamp {
  const body = new THREE.Mesh(
    lathe(BODY, false),
    new THREE.MeshPhysicalMaterial({
      color: "#d8431c",
      roughness: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    }),
  );
  const opal = new THREE.MeshPhysicalMaterial({
    color: "#fff4e2",
    emissive: "#ffb765",
    roughness: 0.42,
    clearcoat: 0.5,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(lathe(SHADE, true), opal);
  const group = new THREE.Group();
  group.add(castAndReceive(body), shade);
  shade.castShadow = true;
  return { group, setPower: (amount) => (opal.emissiveIntensity = amount * 1.15) };
}
