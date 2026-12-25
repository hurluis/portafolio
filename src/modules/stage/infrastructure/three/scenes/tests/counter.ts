import * as THREE from "three";

import { canvasTexture } from "../../textures";

const SIZE = { width: 1024, height: 224 } as const;
const WIDTH = 3.6;

export type CounterState = "running" | "failed" | "passed";
const INK: Readonly<Record<CounterState, string>> = {
  running: "#dfe2e4",
  failed: "#ff5a40",
  passed: "#45d673",
};

export interface Counter {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  show(passed: number, state: CounterState): void;
}

/** El resultado, escrito en el piso: cuántas pruebas pasaron de todas las que hay. */
export function counter(total: number): Counter {
  const map = canvasTexture(SIZE.width, SIZE.height, () => undefined);
  const canvas = (map.image as HTMLCanvasElement).getContext("2d");
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH, (WIDTH * SIZE.height) / SIZE.width),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  let written = "";

  return {
    mesh,
    show(passed, state) {
      const text = `${passed} / ${total}`;
      if (!canvas || written === text + state) return;
      written = text + state;
      canvas.clearRect(0, 0, SIZE.width, SIZE.height);
      canvas.font = "600 184px Geist, sans-serif";
      canvas.textAlign = "center";
      canvas.textBaseline = "middle";
      canvas.fillStyle = INK[state];
      canvas.fillText(text, SIZE.width / 2, SIZE.height / 2 + 6);
      map.needsUpdate = true;
    },
  };
}
