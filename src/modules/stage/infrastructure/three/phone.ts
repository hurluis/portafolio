import * as THREE from "three";

import { castAndReceive, fitUv, roundedPlate, roundedRectShape } from "./geometry";
import { aluminium } from "./textures";

/** Medidas del teléfono y de su pantalla, en unidades de la escena. */
export const PHONE = { width: 0.78, height: 1.6 } as const;
export const PHONE_SCREEN = { width: PHONE.width - 0.065, height: PHONE.height - 0.065 } as const;

export interface Phone {
  readonly group: THREE.Group;
  /** Lo que muestra la pantalla. */
  readonly display: THREE.MeshBasicMaterial;
}

/** Un teléfono de pie. `visible` es la parte de la imagen que cabe, contada desde arriba. */
export function phone(image: THREE.Texture, visible = 1): Phone {
  const { width, height } = PHONE;
  const group = new THREE.Group();
  const body = castAndReceive(
    new THREE.Mesh(
      roundedPlate(width, height, 0.12, 0.075, { bevel: 0.022, bevelSegments: 6 }),
      aluminium("#4a4e51", { roughness: 0.3 }),
    ),
  );
  const face = new THREE.Mesh(
    roundedPlate(width - 0.03, height - 0.03, 0.108, 0.004, { bevel: 0.001 }),
    new THREE.MeshPhysicalMaterial({ color: "#040505", roughness: 0.2, clearcoat: 1 }),
  );
  face.position.z = 0.038;

  const shape = new THREE.ShapeGeometry(
    roundedRectShape(PHONE_SCREEN.width, PHONE_SCREEN.height, 0.092),
    12,
  );
  fitUv(shape, PHONE_SCREEN.width, PHONE_SCREEN.height, [0, 1 - visible, 1, 1]);
  const display = new THREE.MeshBasicMaterial({ map: image });
  const screen = new THREE.Mesh(shape, display);
  screen.position.z = 0.0412;
  group.add(body, face, screen);
  return { group, display };
}
