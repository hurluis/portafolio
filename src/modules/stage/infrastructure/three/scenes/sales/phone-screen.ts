import * as THREE from "three";

import { lerp } from "@/shared/kernel/interpolation";

import type { SalesLabels } from "../../../../application/ports";
import { disposeScene } from "../../dispose";
import { canvasTexture, wrapText } from "../../textures";
import { catalogApp, rowCenter } from "./catalog-app";
import { drawBox, drawIcon, drawStatus, HEIGHT, WIDTH, write } from "./screen-canvas";
import { sellerApp } from "./seller-app";

/** La pantalla mide 1 de ancho dentro de su propia escena. */
const TALL = HEIGHT / WIDTH;
const SECONDS_PER_LINE = 2.4;
/** De píxeles del lienzo, contados desde arriba, a la altura en esa escena. */
const heightOf = (pixels: number) => TALL / 2 - pixels / WIDTH;
const NOTICE = { width: 672, height: 150, top: 28 } as const;
const STATUS = 84;

/** La foto del anuncio y el sitio del spray en ella, en anchos de pantalla. */
const AD = { height: 1345 / 624, floor: 1236 / 624, can: 977 / 624 } as const;
/** Un poco más grande que el de la foto, para taparlo. */
export const FILMED = { y: AD.height / 2 - AD.floor - 0.012, height: AD.can * 1.035 } as const;

/** Los subtítulos del anuncio, como en un video corto: una frase a la vez. */
const adText = (line: string, { sponsored, buy }: SalesLabels) =>
  canvasTexture(WIDTH, HEIGHT, (canvas) => {
    write(canvas, sponsored, 56, 72, { size: 30, weight: 550, color: "#5b3f78" });
    const loud = { size: 64, weight: 750, color: "#34154d", family: "Archivo" };
    canvas.font = `${loud.weight} ${loud.size}px Archivo, Geist, sans-serif`;
    wrapText(canvas, line, WIDTH - 112).forEach((words, i) =>
      write(canvas, words, 54, 134 + i * 68, loud),
    );
    drawBox(canvas, [52, HEIGHT - 152, WIDTH - 104, 104], 52, { fill: "#2a1140" });
    write(canvas, buy, WIDTH / 2, HEIGHT - 98, {
      size: 42,
      weight: 600,
      color: "#ffffff",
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
  /** Si el producto del anuncio sigue en su foto, y hacia dónde mira. */
  readonly inPhoto: boolean;
  readonly spin: number;
  /** La página a la vista. Entre dos números, una empuja a la otra. */
  readonly turn: number;
  /** Cuánto se bajó por cada página, en anchos de pantalla. */
  readonly scrolled: readonly number[];
  /** Cuánto se abrió la lista de productos, y cuánto la empujó ya una página. */
  readonly catalog: number;
  readonly push: number;
  readonly listed: number;
  /** El dedo sobre el segundo producto de la lista. */
  readonly touch: number;
  /** Cuánto asoma el aviso de pedido nuevo. */
  readonly notice: number;
  /** De 0, las páginas, a 1, los pedidos en la app. */
  readonly open: number;
  readonly arrived: number;
  readonly hour: number | null;
}

export interface PhoneScreen {
  readonly texture: THREE.Texture;
  draw(shot: ScreenShot): void;
  dispose(): void;
}

export interface ScreenImages {
  readonly ad: THREE.Texture;
  readonly pages: readonly THREE.Texture[];
  readonly thumbs: THREE.Texture;
  /** El tono de la franja de arriba de cada página. */
  readonly bars: readonly string[];
}

const imageHeight = ({ image }: THREE.Texture) => {
  const { width, height } = image as HTMLImageElement;
  return height / width;
};

/** Lo que se ve en el teléfono es otra escena pequeña: un anuncio, las páginas y la app de Shopify. */
export function phoneScreen(
  renderer: THREE.WebGLRenderer,
  labels: SalesLabels,
  images: ScreenImages,
  /** El spray del anuncio, de pie sobre su origen. */
  filmed: THREE.Group,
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
  screen.environmentIntensity = 1.4;
  const sun = new THREE.DirectionalLight("#ffffff", 2.6);
  sun.position.set(-1, 1.5, 3);
  screen.add(sun, new THREE.AmbientLight("#efe4ff", 1.1));
  const camera = new THREE.OrthographicCamera(-0.5, 0.5, TALL / 2, -TALL / 2, 0.1, 10);
  camera.position.z = 5;

  const sheet = (map: THREE.Texture | null, z: number, width = 1, height = TALL) => {
    const material = new THREE.MeshBasicMaterial({ map, transparent: true });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    plane.position.z = z;
    return plane;
  };

  const ad = new THREE.Group();
  const lines = labels.ad.map((line) => sheet(adText(line, labels), 2));
  const shot = new THREE.Group();
  filmed.scale.setScalar(FILMED.height / (filmed.userData["height"] as number));
  filmed.position.y = FILMED.y;
  shot.add(sheet(images.ad, -2, 1, AD.height), filmed);
  ad.add(shot, ...lines);

  const pages = images.pages.map((image) => sheet(image, 0, 1, imageHeight(image)));
  const strip = new THREE.Group();
  const bar = sheet(null, 0.4, 1, STATUS / WIDTH);
  bar.position.y = heightOf(STATUS / 2);
  const clock = sheet(
    canvasTexture(WIDTH, STATUS, (canvas) => {
      canvas.translate(0, -8);
      drawStatus(canvas, "9:41", "#ffffff");
    }),
    0.5,
    1,
    STATUS / WIDTH,
  );
  clock.position.y = bar.position.y;
  strip.add(...pages, bar, clock);
  const bars = images.bars.map((color) => new THREE.Color(color));

  const products = catalogApp(labels, images.thumbs.image as HTMLImageElement);
  const list = sheet(products.texture, 2.5);
  const finger = new THREE.Mesh(
    new THREE.CircleGeometry(0.085, 40),
    new THREE.MeshBasicMaterial({ color: "#5a5f66", transparent: true }),
  );
  finger.position.set(0.12, heightOf(rowCenter(1)), 2.8);

  const seller = sellerApp(labels);
  const app = sheet(seller.texture, 3);
  const noticeHeight = NOTICE.height / WIDTH;
  const notice = sheet(orderNotice(labels), 4, NOTICE.width / WIDTH, noticeHeight);
  screen.add(ad, strip, list, finger, app, notice);

  /** Una app se abre creciendo un poco, como en el teléfono. */
  const openApp = (plane: ReturnType<typeof sheet>, amount: number) => {
    plane.visible = amount > 0.001;
    plane.material.opacity = Math.min(1, amount * 5);
    plane.scale.setScalar(lerp(0.86, 1, amount));
  };

  function drawAd(seconds: number, spin: number, inPhoto: boolean): void {
    const line = Math.floor(seconds / SECONDS_PER_LINE) % lines.length;
    lines.forEach((plane, i) => (plane.visible = i === line));
    shot.scale.setScalar(lerp(1, 1.05, (Math.sin(seconds * 0.35 - Math.PI / 2) + 1) / 2));
    filmed.visible = inPhoto;
    filmed.rotation.y = spin;
  }

  function drawPages({ turn, scrolled, catalog, push }: ScreenShot): void {
    // Con la lista encima, la página que sigue espera a la derecha.
    const waiting = catalog > 0.999 ? 1 - push : 0;
    pages.forEach((page, i) => {
      page.position.x = i - turn;
      page.position.y = heightOf(STATUS) - page.geometry.parameters.height / 2 + (scrolled[i] ?? 0);
      page.visible = Math.abs(page.position.x) < 0.999;
    });
    const from = Math.floor(turn);
    const [now, next] = [bars[from] ?? bars[0], bars[from + 1] ?? bars[from]];
    if (now && next) bar.material.color.lerpColors(now, next, turn - from);
    strip.position.x = waiting;
    strip.visible = waiting < 0.999;
    list.position.x = -push * 0.35;
  }

  let drawn = "";
  let counted = "";
  let listed = -1;
  products.draw(0);
  return {
    texture: target.texture,
    draw(next) {
      const { swipe, open, arrived, hour, touch } = next;
      // El anuncio se mueve solo; lo demás se dibuja otra vez solo cuando cambia.
      const seconds = swipe < 0.999 ? next.seconds : 0;
      const key = JSON.stringify({ ...next, seconds });
      if (key === drawn) return;
      drawn = key;

      drawAd(seconds, next.spin, next.inPhoto);
      ad.position.y = swipe * TALL;
      ad.visible = swipe < 0.999;
      drawPages(next);
      strip.position.y = (swipe - 1) * TALL;
      if (swipe < 0.001 || open > 0.999) strip.visible = false;
      // Al empujarla, la lista queda debajo de la página.
      list.position.z = next.push > 0.001 ? -1 : 2.5;
      openApp(list, next.push > 0.999 ? 0 : next.catalog);
      if (next.listed !== listed) products.draw((listed = next.listed));
      finger.visible = touch > 0.001;
      finger.material.opacity = touch * 0.35;
      finger.scale.setScalar(lerp(1.5, 1, touch));

      openApp(app, open);
      if (app.visible && counted !== `${arrived}/${hour}`) {
        counted = `${arrived}/${hour}`;
        seller.draw(arrived, hour);
      }
      notice.visible = next.notice > 0.001;
      const shown = heightOf(NOTICE.top) - noticeHeight / 2;
      notice.position.y = lerp(TALL / 2 + noticeHeight, shown, next.notice);

      renderer.setRenderTarget(target);
      renderer.render(screen, camera);
      renderer.setRenderTarget(null);
    },
    dispose() {
      target.dispose();
      images.thumbs.dispose();
      // El ambiente es de la escena principal, que lo suelta por su cuenta.
      screen.environment = null;
      disposeScene(screen);
    },
  };
}
