import * as THREE from "three";

import { lerp } from "@/shared/kernel/interpolation";

import type { SalesLabels } from "../../../../application/ports";
import { disposeScene } from "../../dispose";
import { canvasTexture, wrapText } from "../../textures";
import { lamp } from "./lamp";
import { drawBox, drawIcon, HEIGHT, WIDTH, write } from "./screen-canvas";
import { sellerApp } from "./seller-app";
import { BUY_CENTER, PHOTO_CENTER, storefront } from "./storefront";

/** La pantalla mide 1 de ancho dentro de su propia escena. */
const TALL = HEIGHT / WIDTH;
const SECONDS_PER_LINE = 2.4;
/** De píxeles del lienzo, contados desde arriba, a la altura en esa escena. */
const heightOf = (pixels: number) => TALL / 2 - pixels / WIDTH;
/** Dónde está y qué tamaño tiene el producto en la foto, en anchos de pantalla. */
export const PHOTO = { y: heightOf(PHOTO_CENTER) - 0.36, scale: 0.5, tilt: 0.12 } as const;
const NOTICE = { width: 672, height: 150, top: 28 } as const;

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
    write(canvas, sponsored, 56, 128, { size: 34, weight: 500, color: "rgb(255 255 255 / 0.8)" });
    const loud = { size: 76, weight: 700, color: "#ffffff", family: "Archivo" };
    canvas.font = `${loud.weight} ${loud.size}px Archivo, Geist, sans-serif`;
    wrapText(canvas, line, WIDTH - 112).forEach((words, i) =>
      write(canvas, words, 54, 220 + i * 84, loud),
    );
    drawBox(canvas, [52, HEIGHT - 208, WIDTH - 104, 104], 52, { fill: "#ffffff" });
    write(canvas, buy, WIDTH / 2, HEIGHT - 154, {
      size: 42,
      weight: 600,
      color: "#16110f",
      align: "center",
    });
  });

/** El aviso que manda la app cada vez que entra un pedido. */
const orderNotice = ({ shopifyIcon, seller, store }: SalesLabels) =>
  canvasTexture(NOTICE.width, NOTICE.height, (canvas, width, height) => {
    drawBox(canvas, [1, 1, width - 2, height - 2], 44, { fill: "#fdfdfd", line: "#d2d4d6" });
    drawBox(canvas, [26, 27, 96, 96], 24, { fill: "#7ab55c" });
    drawIcon(canvas, shopifyIcon, 74, 75, 62, { color: "#ffffff", filled: true });
    write(canvas, seller.newOrder, 148, 55, { size: 38, weight: 650 });
    write(canvas, store, 148, 102, { size: 32, color: "#6d7175" });
  });

/** Lo que muestra la pantalla en un cuadro. Lo que no es un reloj ni un conteo va de 0 a 1. */
export interface ScreenShot {
  readonly seconds: number;
  /** De 0, el anuncio, a 1, la página del producto. */
  readonly swipe: number;
  /** Si el producto sigue en su foto. */
  readonly inPhoto: boolean;
  /** El dedo sobre "Comprar ahora". */
  readonly touch: number;
  /** Cuánto asoma el aviso de pedido nuevo. */
  readonly notice: number;
  /** De 0, la página, a 1, la app de quien vende. */
  readonly open: number;
  readonly arrived: number;
  readonly hour: number | null;
}

export interface PhoneScreen {
  readonly texture: THREE.Texture;
  draw(shot: ScreenShot): void;
  dispose(): void;
}

/** Lo que se ve en el teléfono es otra escena pequeña: un anuncio, una tienda y la app de Shopify. */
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

  const sheet = (map: THREE.Texture, z: number, width = 1, height = TALL) => {
    const material = new THREE.MeshBasicMaterial({ map, transparent: true });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    plane.position.z = z;
    return plane;
  };
  const ad = new THREE.Group();
  const lines = labels.ad.map((line) => sheet(adText(line, labels), 2));
  const filmed = lamp();
  filmed.setPower(1);
  ad.add(sheet(adBackground(), -2), filmed.group, ...lines);

  const page = new THREE.Group();
  const photo = lamp();
  photo.group.position.y = PHOTO.y;
  photo.group.scale.setScalar(PHOTO.scale);
  photo.group.rotation.x = PHOTO.tilt;
  photo.setPower(0.55);
  const finger = new THREE.Mesh(
    new THREE.CircleGeometry(0.085, 40),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true }),
  );
  finger.position.set(0.2, heightOf(BUY_CENTER), 2);
  page.add(sheet(storefront(labels), -2), photo.group, finger);

  const seller = sellerApp(labels);
  const app = sheet(seller.texture, 3);
  const noticeHeight = NOTICE.height / WIDTH;
  const notice = sheet(orderNotice(labels), 4, NOTICE.width / WIDTH, noticeHeight);
  screen.add(ad, page, app, notice);

  let drawn = "";
  let counted = "";
  return {
    texture: target.texture,
    draw(shot) {
      const { swipe, open, arrived, hour } = shot;
      // El anuncio se mueve solo; lo demás se dibuja otra vez solo cuando cambia.
      const seconds = swipe < 0.999 ? shot.seconds : 0;
      const next = JSON.stringify({ ...shot, seconds });
      if (next === drawn) return;
      drawn = next;

      const line = Math.floor(seconds / SECONDS_PER_LINE) % lines.length;
      lines.forEach((plane, i) => (plane.visible = i === line));
      filmed.group.position.y = -0.72 + Math.sin(seconds * 0.9) * 0.015;
      filmed.group.scale.setScalar(lerp(0.62, 0.68, (seconds / SECONDS_PER_LINE) % 1));
      filmed.group.rotation.set(0.12, seconds * 0.6, 0);
      ad.position.y = swipe * TALL;
      page.position.y = (swipe - 1) * TALL;
      ad.visible = swipe < 0.999;
      page.visible = swipe > 0.001 && open < 0.999;
      photo.group.visible = shot.inPhoto;
      finger.visible = shot.touch > 0.001;
      finger.material.opacity = shot.touch * 0.55;
      finger.scale.setScalar(lerp(1.5, 1, shot.touch));

      app.visible = open > 0.001;
      app.material.opacity = Math.min(1, open * 5);
      app.scale.setScalar(lerp(0.86, 1, open));
      if (app.visible && counted !== `${arrived}/${hour}`) {
        counted = `${arrived}/${hour}`;
        seller.draw(arrived, hour);
      }
      notice.visible = shot.notice > 0.001;
      const shown = heightOf(NOTICE.top) - noticeHeight / 2;
      notice.position.y = lerp(TALL / 2 + noticeHeight, shown, shot.notice);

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
