import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const DISC_RADIUS = 0.442;
const HOLE_RADIUS = 0.468;
const NOTCH_RADIUS = 0.088;
const BONE = new THREE.Color("#f4efe3");
const BLACK = new THREE.Color("#0d0e0f");

/** Un disco real no es un círculo perfecto: tiene dos muescas por donde pasan los imanes. */
function notchedOutline(segments: number, compact: boolean): THREE.Shape {
  const [R, C, n] = [DISC_RADIUS, HOLE_RADIUS, NOTCH_RADIUS];
  const opening = Math.acos((R * R + C * C - n * n) / (2 * R * C));
  const base = Math.asin((R * Math.sin(opening)) / n);
  const start = R * Math.cos(opening) < C ? Math.PI - base : base;
  const steps = compact ? 4 : 8;
  const shape = new THREE.Shape();
  const lineTo = (x: number, y: number) =>
    shape.curves.length || shape.currentPoint.lengthSq() ? shape.lineTo(x, y) : shape.moveTo(x, y);

  for (const corner of [(3 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    for (let i = 0; i <= steps; i++) {
      const angle = corner - start - ((2 * Math.PI - 2 * start) * i) / steps;
      lineTo(
        Math.cos(corner) * C + Math.cos(angle) * n,
        Math.sin(corner) * C + Math.sin(angle) * n,
      );
    }
    for (let i = 1; i < segments / 2; i++) {
      const angle = corner + opening + ((Math.PI - 2 * opening) * i) / (segments / 2);
      lineTo(Math.cos(angle) * R, Math.sin(angle) * R);
    }
  }
  return shape;
}

/** Una cara color hueso y otra negra, como la pintura de los tableros de los buses. */
export function discGeometry(segments: number, compact: boolean): THREE.BufferGeometry {
  const extruded = new THREE.ExtrudeGeometry(notchedOutline(segments, compact), {
    depth: 0.016,
    bevelEnabled: true,
    bevelSize: 0.009,
    bevelThickness: 0.008,
    bevelOffset: -0.009,
    bevelSegments: compact ? 1 : 2,
  });
  const faceVertices = extruded.groups[0]?.count ?? 0;
  extruded.translate(0, 0, -0.008);
  const disc = toCreasedNormals(extruded, 0.7);

  const normal = disc.getAttribute("normal");
  const position = disc.getAttribute("position");
  const colors: number[] = [];
  for (let i = 0; i < normal.count; i++) {
    const onFace = i < faceVertices;
    if (onFace) normal.setXYZ(i, 0, 0, Math.sign(position.getZ(i)));
    const color = onFace && normal.getZ(i) > 0 ? BONE : BLACK;
    colors.push(color.r, color.g, color.b);
  }
  disc.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return disc;
}

/** Celda cuadrada con el hueco redondo donde gira el disco. */
export function cellGeometry(segments: number, compact: boolean): THREE.BufferGeometry {
  const half = 0.494;
  const cell = new THREE.Shape([
    new THREE.Vector2(-half, -half),
    new THREE.Vector2(half, -half),
    new THREE.Vector2(half, half),
    new THREE.Vector2(-half, half),
  ]);
  const hole = new THREE.Path();
  hole.absarc(0, 0, HOLE_RADIUS, 0, Math.PI * 2, true);
  cell.holes.push(hole);
  const extruded = new THREE.ExtrudeGeometry(cell, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelOffset: -0.012,
    bevelSegments: compact ? 1 : 2,
    curveSegments: segments / 2,
  });
  extruded.translate(0, 0, -0.15);
  return toCreasedNormals(extruded, 0.6);
}
