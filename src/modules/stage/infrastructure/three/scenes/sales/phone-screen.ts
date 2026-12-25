import * as THREE from "three";

import { lerp } from "@/shared/kernel/interpolation";

import type { SalesLabels } from "../../../../application/ports";
import { disposeScene } from "../../dispose";
import { PHONE_SCREEN } from "../../phone";
import { canvasTexture } from "../../textures";
import { lamp } from "./lamp";

const WIDTH = 720;
const HEIGHT = Math.round((WIDTH * PHONE_SCREEN.height) / PHONE_SCREEN.width);
/** La pantalla mide 1 de ancho dentro de su propia escena. */
const TALL = HEIGHT / WIDTH;
const SECONDS_PER_LINE = 2.4;
const PHOTO_SHARE = 0.52;
/** Dónde está y qué tamaño tiene el producto en la foto, en anchos de pantalla. */
export const PHOTO = { y: TALL * (0.5 - PHOTO_SHARE) + 0.09, scale: 0.52, tilt: 0.12 } as const;

function wrap(canvas: CanvasRenderingContext2D, text: string, width: number): readonly string[] {
  return text.split(" ").reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    const next = last === undefined ? word : `${last} ${word}`;
    if (last !== undefined && canvas.measureText(next).width <= width)
      return [...lines.slice(0, -1), next];
    return last === undefined ? [word] : [...lines, word];
  }, []);
}

function pill(canvas: CanvasRenderingContext2D, y: number, text: string, ink: string): void {
  canvas.beginPath();
  canvas.roundRect(52, y, WIDTH - 104, 104, 52);
  canvas.fill();
  canvas.fillStyle = ink;
  canvas.font = "600 42px Geist, sans-serif";
  canvas.textAlign = "center";
  canvas.fillText(text, WIDTH / 2, y + 54);
  canvas.textAlign = "left";
}

const adBackground = () =>
  canvasTexture(64, 128, (canvas, width, height) => {
    const night = canvas.createLinearGradient(0, 0, 0, height);
    night.addColorStop(0, "#160f16");
    night.addColorStop(0.55, "#4a2418");
    night.addColorStop(1, "#1a0e0c");
    canvas.fillStyle = night;
    canvas.fillRect(0, 0, width, height);
  });

/** Los subtítulos del anuncio, como en un video corto: una frase a la vez. */
const adText = (line: string, { sponsored, buy }: SalesLabels) =>
  canvasTexture(WIDTH, HEIGHT, (canvas) => {
    canvas.textBaseline = "middle";
    canvas.font = "500 34px Geist, sans-serif";
    canvas.fillStyle = "rgb(255 255 255 / 0.8)";
    canvas.fillText(sponsored, 56, 128);
    canvas.font = "700 76px Archivo, Geist, sans-serif";
    canvas.fillStyle = "#ffffff";
    wrap(canvas, line, WIDTH - 112).forEach((words, i) => canvas.fillText(words, 54, 220 + i * 84));
    canvas.fillStyle = "#ffffff";
    pill(canvas, HEIGHT - 208, buy, "#16110f");
  });

const productPage = ({ product, buy }: SalesLabels) =>
  canvasTexture(WIDTH, HEIGHT, (canvas) => {
    canvas.fillStyle = "#fbfaf8";
    canvas.fillRect(0, 0, WIDTH, HEIGHT);
    canvas.fillStyle = "#e6d3bd";
    canvas.fillRect(0, 0, WIDTH, HEIGHT * PHOTO_SHARE);
    canvas.textBaseline = "middle";
    canvas.fillStyle = "#181412";
    canvas.font = "700 62px Archivo, Geist, sans-serif";
    canvas.fillText(product.name, 52, HEIGHT * PHOTO_SHARE + 78);
    canvas.font = "600 50px Geist, sans-serif";
    canvas.fillText(product.price, 52, HEIGHT * PHOTO_SHARE + 158);
    canvas.fillStyle = "#5d554f";
    canvas.font = "450 38px Geist, sans-serif";
    product.reasons.forEach((reason, i) =>
      canvas.fillText(reason, 52, HEIGHT * PHOTO_SHARE + 250 + i * 60),
    );
    canvas.fillStyle = "#181412";
    pill(canvas, HEIGHT - 178, buy, "#ffffff");
  });

export interface PhoneScreen {
  readonly texture: THREE.Texture;
  /** `swipe` va de 0, el anuncio, a 1, la página. */
  draw(seconds: number, swipe: number): void;
  dispose(): void;
}

/** Lo que se ve en el teléfono es otra escena pequeña: un anuncio que se reproduce y una página. */
export function phoneScreen(
  renderer: THREE.WebGLRenderer,
  labels: SalesLabels,
  { compact, environment }: { compact: boolean; environment: THREE.Texture | null },
): PhoneScreen {
  const size = compact ? 0.75 : 1;
  const target = new THREE.WebGLRenderTarget(WIDTH * size, HEIGHT * size, {
    type: THREE.HalfFloatType,
    samples: 4,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  target.texture.anisotropy = 8;
  const screen = new THREE.Scene();
  screen.environment = environment;
  screen.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight("#ffe6c8", 1.6);
  key.position.set(-1, 2, 3);
  screen.add(key);
  const camera = new THREE.OrthographicCamera(-0.5, 0.5, TALL / 2, -TALL / 2, 0.1, 10);
  camera.position.z = 5;

  const sheet = (map: THREE.Texture, z: number, height = TALL) => {
    const material = new THREE.MeshBasicMaterial({ map, transparent: true });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, height), material);
    plane.position.z = z;
    return plane;
  };
  const ad = new THREE.Group();
  const lines = labels.ad.map((line) => sheet(adText(line, labels), 2));
  const filmed = lamp();
  filmed.group.scale.setScalar(0.62);
  filmed.setPower(1);
  ad.add(sheet(adBackground(), -2), filmed.group, ...lines);

  const page = new THREE.Group();
  const photo = lamp();
  photo.group.position.y = PHOTO.y;
  photo.group.scale.setScalar(PHOTO.scale);
  photo.group.rotation.x = PHOTO.tilt;
  photo.setPower(0.55);
  page.add(sheet(productPage(labels), -2), photo.group);
  screen.add(ad, page);

  return {
    texture: target.texture,
    draw(seconds, swipe) {
      const line = Math.floor(seconds / SECONDS_PER_LINE) % lines.length;
      const inLine = (seconds / SECONDS_PER_LINE) % 1;
      lines.forEach((plane, i) => (plane.visible = i === line));
      filmed.group.position.y = -0.72 + Math.sin(seconds * 0.9) * 0.015;
      filmed.group.scale.setScalar(lerp(0.62, 0.68, inLine));
      filmed.group.rotation.set(0.12, seconds * 0.6, 0);
      ad.position.y = swipe * TALL;
      page.position.y = (swipe - 1) * TALL;
      ad.visible = swipe < 0.999;
      page.visible = swipe > 0.001;

      renderer.setRenderTarget(target);
      renderer.render(screen, camera);
      renderer.setRenderTarget(null);
    },
    dispose() {
      target.dispose();
      // El ambiente es de la escena principal, que lo suelta por su cuenta.
      screen.environment = null;
      disposeScene(screen);
    },
  };
}
