import * as THREE from "three";

import { seededRandom } from "@/shared/kernel/random";

import { canvasTexture, repeating } from "../../textures";

const SIZE = 1024;

/** Rayones, polvo y huellas de dedos: se ven apenas, cuando la luz pasa rasante. */
export function wearTexture(): THREE.Texture {
  const random = seededRandom(11);
  const wear = canvasTexture(SIZE, SIZE, (canvas) => {
    canvas.fillStyle = "#8c8c8c";
    canvas.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 5200; i++) {
      const tone = 90 + random() * 120;
      canvas.fillStyle = `rgba(${tone},${tone},${tone},${0.1 + random() * 0.25})`;
      const size = 1 + random() * random() * 5;
      canvas.fillRect(random() * SIZE, random() * SIZE, size, size);
    }
    for (let i = 0; i < 420; i++) {
      const [x, y] = [random() * SIZE, random() * SIZE];
      const angle = random() * 7;
      const length = 20 + random() * 150;
      const tone = random() < 0.5 ? 40 : 225;
      canvas.strokeStyle = `rgba(${tone},${tone},${tone},${0.12 + random() * 0.3})`;
      canvas.lineWidth = 0.6 + random() * 1.3;
      canvas.beginPath();
      canvas.moveTo(x, y);
      canvas.quadraticCurveTo(
        x + Math.cos(angle) * length * 0.5 + random() * 14,
        y + Math.sin(angle) * length * 0.5,
        x + Math.cos(angle + 0.2) * length,
        y + Math.sin(angle + 0.2) * length,
      );
      canvas.stroke();
    }
  });
  wear.colorSpace = THREE.NoColorSpace;
  return repeating(wear);
}

export function concreteTexture(): THREE.Texture {
  const random = seededRandom(4);
  const concrete = canvasTexture(SIZE, SIZE, (canvas) => {
    canvas.fillStyle = "#8a8a88";
    canvas.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 260; i++) {
      const [x, y] = [random() * SIZE, random() * SIZE];
      const radius = 60 + random() * 260;
      const tone = random() < 0.5 ? 30 : 210;
      const stain = canvas.createRadialGradient(x, y, 0, x, y, radius);
      stain.addColorStop(0, `rgba(${tone},${tone},${tone},.055)`);
      stain.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
      canvas.fillStyle = stain;
      canvas.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 9000; i++) {
      const tone = random() < 0.7 ? 40 : 190;
      canvas.fillStyle = `rgba(${tone},${tone},${tone},${random() * 0.16})`;
      const radius = random() * random() * 4 + 0.6;
      canvas.beginPath();
      canvas.arc(random() * SIZE, random() * SIZE, radius, 0, 7);
      canvas.fill();
    }
  });
  return repeating(concrete);
}

/** Cada pieza toma un pedazo distinto de la textura, para que no se repita. */
export function varyPerInstance<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      /* glsl */ `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec2 slide = instanceMatrix[3].xy * vec2(.137, .219);
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = vRoughnessMapUv * .22 + slide;
        #endif
        #ifdef USE_BUMPMAP
          vBumpMapUv = vBumpMapUv * .22 + slide;
        #endif
      #endif`,
    );
  };
  return material;
}
