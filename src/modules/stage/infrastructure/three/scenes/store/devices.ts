import * as THREE from "three";

import { castAndReceive, fitUv, roundedPlate, roundedRectShape } from "../../geometry";
import { aluminium, canvasTexture } from "../../textures";
import { keyboard } from "./keyboard";
import { SCREEN } from "./store-content";

const BODY = { width: 3.04, depth: 2.12 } as const;

export interface Laptop {
  readonly group: THREE.Group;
  readonly lid: THREE.Group;
  /** Brillo de la pantalla, entre 0 y 1. */
  setBrightness(amount: number): void;
}

export function laptop(screenshot: THREE.Texture, compact: boolean): Laptop {
  const group = new THREE.Group();
  const metal = aluminium();

  const base = castAndReceive(
    new THREE.Mesh(
      roundedPlate(BODY.width, BODY.depth, 0.14, 0.1, { bevel: 0.028, bevelSegments: 6 }),
      metal,
    ),
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.06;
  const notch = new THREE.Mesh(
    roundedPlate(0.42, 0.034, 0.016, 0.02, { bevel: 0.004 }),
    aluminium("#8d9194", { roughness: 0.55 }),
  );
  notch.position.set(0, 0.093, BODY.depth / 2 - 0.006);
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, BODY.width - 0.5, 20),
    new THREE.MeshStandardMaterial({ color: "#25282a", roughness: 0.5, metalness: 0.7 }),
  );
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.112, -BODY.depth / 2 + 0.02);

  const lid = new THREE.Group();
  lid.position.set(0, 0.125, -BODY.depth / 2 + 0.025);
  const display = addLidParts(lid, screenshot, metal);
  group.add(base, topDeck(compact), notch, hinge, lid);
  return { group, lid, setBrightness: (amount) => display.color.setScalar(amount) };
}

function topDeck(compact: boolean): THREE.Group {
  const deck = new THREE.Group();
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 0.1105;
  const keys = keyboard(compact);
  keys.position.set(0, 0.32, 0.0005);

  const padEdge = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedRectShape(1.262, 0.742, 0.05), 8),
    new THREE.MeshStandardMaterial({ color: "#6d7174", roughness: 0.7, metalness: 0.6 }),
  );
  padEdge.position.set(0, -0.62, 0.0006);
  const pad = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedRectShape(1.25, 0.73, 0.045), 8),
    aluminium("#d9dcde", { roughness: 0.34 }),
  );
  pad.position.set(0, -0.62, 0.0012);
  pad.receiveShadow = true;
  deck.add(keys, padEdge, pad);

  const holes = canvasTexture(96, 640, (canvas) => {
    canvas.fillStyle = "#0c0d0e";
    for (let y = 8; y < 640; y += 11)
      for (let x = 8; x < 92; x += 11) {
        canvas.beginPath();
        canvas.arc(x, y, 2.6, 0, 7);
        canvas.fill();
      }
  });
  for (const side of [-1, 1]) {
    const speaker = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.94),
      new THREE.MeshBasicMaterial({
        map: holes,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    );
    speaker.position.set(side * 1.415, 0.32, 0.001);
    deck.add(speaker);
  }
  return deck;
}

function addLidParts(
  lid: THREE.Group,
  screenshot: THREE.Texture,
  metal: THREE.Material,
): THREE.MeshBasicMaterial {
  const back = castAndReceive(
    new THREE.Mesh(
      roundedPlate(BODY.width, 2.02, 0.14, 0.046, { bevel: 0.016, bevelSegments: 5 }),
      metal,
    ),
  );
  back.position.y = 1.03;

  const signature = canvasTexture(512, 256, (canvas, width, height) => {
    canvas.fillStyle = "#fff";
    canvas.font = "700 210px Geist, sans-serif";
    canvas.textAlign = "center";
    canvas.textBaseline = "middle";
    canvas.letterSpacing = "-14px";
    canvas.fillText("luis", width / 2, height / 2 - 6);
  });
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.31),
    aluminium("#5d6265", {
      roughness: 0.16,
      roughnessMap: null,
      alphaMap: signature,
      transparent: true,
    }),
  );
  badge.position.set(0, 1.03, -0.0238);
  badge.rotation.set(0, Math.PI, Math.PI);

  const bezel = new THREE.Mesh(
    roundedPlate(2.985, 1.965, 0.115, 0.008, { bevel: 0.002 }),
    new THREE.MeshPhysicalMaterial({
      color: "#050606",
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
  );
  bezel.position.set(0, 1.03, 0.0235);

  const glassShape = new THREE.ShapeGeometry(
    roundedRectShape(SCREEN.width, SCREEN.height, 0.045),
    10,
  );
  fitUv(glassShape, SCREEN.width, SCREEN.height);
  const image = new THREE.MeshBasicMaterial({ map: screenshot });
  const display = new THREE.Mesh(glassShape, image);
  display.position.set(0, 1.05, 0.0285);
  const glass = new THREE.Mesh(
    glassShape,
    new THREE.MeshPhysicalMaterial({
      color: "#000000",
      roughness: 0.06,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      envMapIntensity: 0.55,
    }),
  );
  glass.position.set(0, 1.05, 0.0295);
  lid.add(back, badge, bezel, display, glass);
  return image;
}

export function phone(screenshot: THREE.Texture): THREE.Group {
  const [width, height] = [0.78, 1.6];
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

  const [screenWidth, screenHeight] = [width - 0.065, height - 0.065];
  const shape = new THREE.ShapeGeometry(roundedRectShape(screenWidth, screenHeight, 0.092), 12);
  // La captura es más alta que la pantalla: se recorta abajo, sin deformarla.
  const visible = Math.min((screenHeight / screenWidth) * (585 / 1140), 1);
  fitUv(shape, screenWidth, screenHeight, [0, 1 - visible, 1, 1]);
  const display = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: screenshot }));
  display.position.z = 0.0412;
  group.add(body, face, display);
  return group;
}
