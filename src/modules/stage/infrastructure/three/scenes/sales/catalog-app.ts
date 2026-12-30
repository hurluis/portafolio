import type { CanvasTexture } from "three";

import type { SalesLabels } from "../../../../application/ports";
import { canvasTexture } from "../../textures";
import {
  drawBox,
  drawIcon,
  drawStatus,
  drawTabs,
  HEIGHT,
  LINES,
  WIDTH,
  write,
} from "./screen-canvas";

const EDGE = 24;
const LIST = { top: 316, row: 176 } as const;
const THUMB = 124;

/** Mitad del renglón de un producto, en píxeles del lienzo desde arriba. */
export const rowCenter = (index: number): number => LIST.top + (index + 0.5) * LIST.row;

export interface CatalogApp {
  readonly texture: CanvasTexture;
  /** Muestra los primeros `count` productos, a medida que llegan a la mesa. */
  draw(count: number): void;
}

/** La lista de productos de la app de Shopify, con las fotos y los precios de la tienda. */
export function catalogApp({ catalog, products }: SalesLabels, thumbs: CanvasImageSource) {
  const texture = canvasTexture(WIDTH, HEIGHT, () => {});
  const canvas = texture.image.getContext("2d");
  if (!canvas) throw new Error("Este navegador no puede dibujar la app");

  function drawRow(pen: CanvasRenderingContext2D, index: number): void {
    const product = products[index];
    if (!product) return;
    const [x, middle] = [EDGE + 28, rowCenter(index)];
    const top = middle - THUMB / 2;
    pen.save();
    pen.beginPath();
    pen.roundRect(x, top, THUMB, THUMB, 22);
    pen.clip();
    // Las miniaturas vienen en una sola tira, una al lado de la otra.
    const side = 144;
    pen.drawImage(thumbs, index * side, 0, side, side, x, top, THUMB, THUMB);
    pen.restore();
    drawBox(pen, [x, top, THUMB, THUMB], 22, { line: "#d9dbdd" });

    const left = x + THUMB + 28;
    write(pen, product.name, left, middle - 28, { size: 35, weight: 600 });
    pen.font = "550 27px Geist, sans-serif";
    const badge = pen.measureText(catalog.active).width + 32;
    drawBox(pen, [left, middle + 8, badge, 42], 21, { fill: "#cdfee1" });
    write(pen, catalog.active, left + 16, middle + 30, { size: 27, weight: 550, color: "#0c5132" });
    write(pen, product.price, WIDTH - EDGE - 30, middle + 30, {
      size: 32,
      color: "#616161",
      align: "right",
    });
    if (index === products.length - 1) return;
    pen.fillStyle = "#ebebeb";
    pen.fillRect(left, middle + LIST.row / 2 - 1, WIDTH - EDGE - left, 2);
  }

  const app: CatalogApp = {
    texture,
    draw(count) {
      canvas.fillStyle = "#f1f1f1";
      canvas.fillRect(0, 0, WIDTH, HEIGHT);
      drawStatus(canvas);
      write(canvas, catalog.title, EDGE + 32, 142, { size: 54, weight: 700 });
      drawIcon(canvas, LINES.search, WIDTH - EDGE - 118, 140, 48);
      drawIcon(canvas, LINES.plus, WIDTH - EDGE - 40, 140, 50);
      let x = EDGE + 8;
      catalog.filters.forEach((filter, i) => {
        canvas.font = "550 31px Geist, sans-serif";
        const width = canvas.measureText(filter).width + 48;
        if (i === 0) drawBox(canvas, [x, 208, width, 66], 20, { fill: "#dcdcdc" });
        write(canvas, filter, x + 24, 242, { size: 31, weight: 550, color: "#303030" });
        x += width + 8;
      });
      const height = products.length * LIST.row;
      drawBox(canvas, [EDGE, LIST.top, WIDTH - EDGE * 2, height], 32, {
        fill: "#ffffff",
        line: "#e6e6e6",
      });
      for (let i = 0; i < count; i++) drawRow(canvas, i);
      drawTabs(canvas, "product");
      texture.needsUpdate = true;
    },
  };
  return app;
}
