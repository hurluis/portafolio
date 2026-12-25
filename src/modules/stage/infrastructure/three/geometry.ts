import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { lerp } from "@/shared/kernel/interpolation";

type UvRect = readonly [u0: number, v0: number, u1: number, v1: number];

export function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const [left, bottom, right, top] = [-width / 2, -height / 2, width / 2, height / 2];
  shape.moveTo(left + radius, bottom);
  shape.lineTo(right - radius, bottom);
  shape.absarc(right - radius, bottom + radius, radius, -Math.PI / 2, 0);
  shape.lineTo(right, top - radius);
  shape.absarc(right - radius, top - radius, radius, 0, Math.PI / 2);
  shape.lineTo(left + radius, top);
  shape.absarc(left + radius, top - radius, radius, Math.PI / 2, Math.PI);
  shape.lineTo(left, bottom + radius);
  shape.absarc(left + radius, bottom + radius, radius, Math.PI, Math.PI * 1.5);
  return shape;
}

/** Estira la textura sobre una figura centrada de este tamaño. */
export function fitUv(
  geometry: THREE.BufferGeometry,
  width: number,
  height: number,
  [u0, v0, u1, v1]: UvRect = [0, 0, 1, 1],
): void {
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / width + 0.5;
    const v = position.getY(i) / height + 0.5;
    uv.setXY(i, lerp(u0, u1, u), lerp(v0, v1, v));
  }
}

/** Placa de esquinas redondas con bisel, centrada en el origen. */
export function roundedPlate(
  width: number,
  height: number,
  radius: number,
  thickness: number,
  options: { bevel?: number; bevelSegments?: number; uvRect?: UvRect } = {},
): THREE.BufferGeometry {
  const { bevel = Math.min(thickness * 0.35, 0.02), bevelSegments = 4, uvRect } = options;
  const extruded = new THREE.ExtrudeGeometry(roundedRectShape(width, height, radius), {
    depth: Math.max(thickness - bevel * 2, 1e-4),
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments,
    curveSegments: 14,
  });
  extruded.translate(0, 0, -(thickness / 2 - bevel));
  const plate = toCreasedNormals(extruded, 0.6);
  fitUv(plate, width, height, uvRect);
  return plate;
}

export function castAndReceive<T extends THREE.Object3D>(object: T): T {
  object.castShadow = object.receiveShadow = true;
  return object;
}
