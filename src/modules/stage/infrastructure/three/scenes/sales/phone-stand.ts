import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { castAndReceive, roundedPlate } from "../../geometry";
import { PHONE } from "../../phone";
import { aluminium } from "../../textures";

const SCALE = 2;
/** Cuánto se recuesta el teléfono. */
export const LEAN = 0.13;
const LIP = 0.16;

/** Un soporte de aluminio con el teléfono recostado. El origen queda sobre la mesa. */
export function phoneOnStand(phone: THREE.Group): THREE.Group {
  const metal = aluminium("#5a5f63", { roughness: 0.38 });
  const up = new THREE.Vector3(0, Math.cos(LEAN), -Math.sin(LEAN));
  const back = new THREE.Vector3(0, -Math.sin(LEAN), -Math.cos(LEAN));
  phone.scale.setScalar(SCALE);
  phone.rotation.x = -LEAN;
  phone.position.set(0, LIP, 0.1).addScaledVector(up, (PHONE.height * SCALE) / 2);

  const base = new THREE.Mesh(roundedPlate(1.3, 1.5, 0.16, 0.09), metal);
  base.rotation.x = -Math.PI / 2;
  base.position.set(0, 0.045, -0.35);
  const support = new THREE.Mesh(roundedPlate(0.9, 1.8, 0.14, 0.07), metal);
  support.rotation.x = -LEAN;
  support.position.set(0, LIP, 0.1).addScaledVector(up, 0.8).addScaledVector(back, 0.13);
  const lip = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.1, 0.36, 3, 0.03), metal);
  lip.position.set(0, LIP - 0.055, 0.08);

  const group = new THREE.Group();
  group.add(phone, ...[base, support, lip].map(castAndReceive));
  return group;
}
