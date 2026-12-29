import * as THREE from "three";

import type { Random } from "@/shared/kernel/random";

import { castAndReceive, roundedPlate } from "../../geometry";
import { studioEnvironment } from "../../lighting";
import { dustCloud } from "../../dust";
import { NOISE_GLSL } from "../../noise.glsl";
import { polishedFloor } from "../../polished-floor";
import type { SceneContext } from "../../scene-view";
import { grainTexture } from "../../textures";
import { DISC_COUNT, type BoardLayout } from "./board-layout";
import { cellGeometry, discGeometry } from "./disc-geometry";
import { concreteTexture, varyPerInstance, wearTexture } from "./wall-textures";

const DARK = "#030304";

export interface WallSet {
  readonly discs: THREE.InstancedMesh;
  readonly keyLight: THREE.SpotLight;
  readonly dustClock: THREE.IUniform<number>;
}

/** Monta la sala: tablero, marco, pared de hormigón, piso y polvo en el aire. */
export function buildWallSet(
  { scene, renderer, finish, compact, upright }: SceneContext,
  layout: BoardLayout,
  random: Random,
): WallSet {
  const { columns, rows } = layout;
  const floorLevel = -rows / 2 - 1.4;

  scene.background = new THREE.Color(DARK);
  scene.fog = new THREE.Fog(DARK, 60, 190);
  scene.environment = studioEnvironment(renderer, {
    background: "#050607",
    panels: [
      { at: [-13, 9, 9], size: [3, 20], power: 9, color: "#ffe3c4" },
      { at: [4, 16, 9], size: [24, 2.5], power: 5 },
      { at: [17, 3, 8], size: [2.5, 18], power: 7, color: "#bcd2ff" },
    ],
  });
  scene.environmentIntensity = 0.42;

  const keyLight = new THREE.SpotLight("#ffead2", 7.4, 0, upright ? 0.66 : 0.72, 1, 0);
  keyLight.position.set(-columns * 0.5, rows * 1.25, 34);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(compact ? 2048 : 4096);
  keyLight.shadow.camera.near = 8;
  keyLight.shadow.camera.far = 110;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 3;
  const rimLight = new THREE.SpotLight("#b9cdf0", 1.5, 0, 0.8, 1, 0);
  rimLight.position.set(columns * 0.95, 9, 16);
  rimLight.target.position.set(columns * 0.1, 0, 0);
  scene.add(keyLight, keyLight.target, rimLight, rimLight.target);

  const board = new THREE.Group();
  const discs = addMechanism(board, layout, compact, random);
  addFrame(board, layout);
  scene.add(board, backWall(layout, floorLevel));

  const floor = polishedFloor(
    renderer,
    compact,
    {
      width: 320,
      depth: 130,
      y: floorLevel,
      color: "#1a1a1d",
      pool: { at: [0, 6], reach: 46 },
      strength: 0.7,
      scale: 4.5,
    },
    { air: "vec3 airColor(vec3 dir) { return vec3(.0009, .0009, .0012); }", airUniforms: {} },
  );
  floor.position.z = 50;
  scene.add(floor);

  const dust = dustCloud({
    finish,
    count: compact ? 110 : 480,
    place: () => [
      (random() - 0.5) * columns * 1.2,
      (random() - 0.5) * rows * 1.5,
      1 + random() * 30,
    ],
    drift: 1.6,
    size: 0.05,
    power: 0.7,
  });
  scene.add(dust.points);
  return { discs, keyLight, dustClock: dust.clock };
}

function addMechanism(
  board: THREE.Group,
  layout: BoardLayout,
  compact: boolean,
  random: Random,
): THREE.InstancedMesh {
  const segments = compact ? 22 : 40;
  const wear = wearTexture();
  const matrix = new THREE.Matrix4();

  const cells = new THREE.InstancedMesh(
    cellGeometry(segments, compact),
    varyPerInstance(
      new THREE.MeshPhysicalMaterial({
        color: "#222427",
        roughness: 0.7,
        roughnessMap: wear,
        bumpMap: wear,
        bumpScale: 0.6,
      }),
    ),
    DISC_COUNT,
  );
  const magnets = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.5, compact ? 7 : 12).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#2a2927", metalness: 0.6, roughness: 0.75 }),
    DISC_COUNT * 2,
  );
  const discs = new THREE.InstancedMesh(
    discGeometry(segments, compact),
    varyPerInstance(
      new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.66, roughnessMap: wear }),
    ),
    DISC_COUNT,
  );

  const tint = new THREE.Color();
  for (let i = 0; i < DISC_COUNT; i++) {
    const [x, y] = [layout.xOf(i), layout.yOf(i)];
    cells.setMatrixAt(i, matrix.makeTranslation(x, y, 0));
    for (const [k, side] of [-1, 1].entries())
      magnets.setMatrixAt(
        i * 2 + k,
        matrix.makeTranslation(x + side * 0.327, y - side * 0.327, -0.27),
      );
    const age = random() < 0.035 ? 0.72 : 1;
    const shade = (0.8 + random() * 0.2) * age;
    tint.setRGB(shade, shade * (0.985 + random() * 0.015), shade * (0.93 + random() * 0.05));
    discs.setColorAt(i, tint);
  }

  castAndReceive(cells);
  castAndReceive(discs);
  magnets.receiveShadow = true;
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(layout.width, layout.rows),
    new THREE.MeshStandardMaterial({ color: "#050506", roughness: 1 }),
  );
  back.position.z = -0.52;
  for (const mesh of [cells, magnets, discs]) mesh.frustumCulled = false;
  board.add(cells, magnets, discs, back);
  return discs;
}

function addFrame(board: THREE.Group, { width, rows }: BoardLayout): void {
  const steel = new THREE.MeshPhysicalMaterial({
    color: "#1b1c1e",
    metalness: 0.9,
    roughness: 0.46,
    roughnessMap: grainTexture(),
  });
  const addPart = (
    size: [width: number, height: number, depth: number],
    at: [x: number, y: number, z: number],
  ) => {
    const plate = roundedPlate(size[0], size[1], 0.05, size[2], { bevel: 0.05 });
    const part = castAndReceive(new THREE.Mesh(plate, steel));
    part.position.set(...at);
    board.add(part);
  };
  for (const side of [-1, 1]) {
    addPart([width + 1.5, 0.7, 1.7], [0, side * (rows / 2 + 0.36), -0.35]);
    addPart([0.72, rows, 1.7], [side * (width / 2 + 0.38), 0, -0.35]);
    addPart([1.4, 1.6, 5], [side * 0.4 * width, -rows / 2 - 1.5, -0.6]);
  }
}

/** Pared de hormigón bañada por la luz que sale de detrás del tablero. */
function backWall({ width, rows }: BoardLayout, floorLevel: number): THREE.Mesh {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 150),
    new THREE.ShaderMaterial({
      uniforms: {
        concrete: { value: concreteTexture() },
        halfBoard: { value: new THREE.Vector2(width / 2, rows / 2) },
        floorLevel: { value: floorLevel },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        void main() {
          vWorld = (modelMatrix * vec4(position, 1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld;
        uniform sampler2D concrete;
        uniform vec2 halfBoard;
        uniform float floorLevel;
        ${NOISE_GLSL}
        void main() {
          vec2 at = vWorld.xy;
          float tone = dot(texture2D(concrete, at / 38.).rgb, vec3(.333));
          tone *= .7 + .6 * fbm(at * .09);
          vec2 slab = vec2(26., 17.);
          vec2 seam = abs(fract(at / slab + vec2(.5, .12)) - .5) * slab;
          tone *= mix(.35, 1., smoothstep(.02, .16, min(seam.x, seam.y)));

          float away = length(max(abs(at) - halfBoard, 0.));
          float glow = .34 * exp(-away / 4.2) + .085 * exp(-away / 17.);
          glow *= mix(1., .55, smoothstep(6., -20., at.y));
          glow *= smoothstep(0., 2.5, at.y - floorLevel) * .5 + .5;
          gl_FragColor = vec4(vec3(1., .93, .84) * tone * glow * 1.5, 1.);
        }`,
    }),
  );
  wall.position.set(0, floorLevel + 75, -7);
  return wall;
}
