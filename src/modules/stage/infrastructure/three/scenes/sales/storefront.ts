import type { CanvasTexture } from "three";

import type { SalesLabels } from "../../../../application/ports";
import { canvasTexture } from "../../textures";
import { drawBox, drawIcon, HEIGHT, LINES, WIDTH, write } from "./screen-canvas";

const EDGE = 40;
const HEADER = 128;
const PHOTO_BOTTOM = 812;
const BUY = { y: 1226, height: 100 } as const;

/** Mitad de la foto y del botón de compra, contada en píxeles del lienzo desde arriba. */
export const PHOTO_CENTER = (HEADER + PHOTO_BOTTOM) / 2;
export const BUY_CENTER = BUY.y + BUY.height / 2;

/** La página de un producto en una tienda de Shopify, vista en el teléfono de quien compra. */
export const storefront = ({ store, product }: SalesLabels): CanvasTexture =>
  canvasTexture(WIDTH, HEIGHT, (canvas) => {
    canvas.fillStyle = "#ffffff";
    canvas.fillRect(0, 0, WIDTH, HEIGHT);
    drawIcon(canvas, LINES.menu, EDGE + 22, 78, 46);
    write(canvas, store, WIDTH / 2, 80, { size: 40, weight: 650, align: "center" });
    drawIcon(canvas, LINES.search, WIDTH - EDGE - 92, 78, 44);
    drawIcon(canvas, LINES.cart, WIDTH - EDGE - 22, 78, 46);

    const wall = canvas.createLinearGradient(0, HEADER, 0, PHOTO_BOTTOM);
    wall.addColorStop(0, "#d9c6b0");
    wall.addColorStop(0.72, "#ead9c5");
    wall.addColorStop(0.78, "#c9b196");
    wall.addColorStop(1, "#d8c3aa");
    canvas.fillStyle = wall;
    canvas.fillRect(0, HEADER, WIDTH, PHOTO_BOTTOM - HEADER);

    write(canvas, product.name, EDGE, 868, { size: 56, weight: 650, family: "Archivo" });
    write(canvas, product.price, EDGE, 934, { size: 42, weight: 500, color: "#3d3d3d" });

    write(canvas, product.option.name, EDGE, 1000, { size: 28, color: "#6b6b6b" });
    const gap = 16;
    const pill = (WIDTH - EDGE * 2 - gap * (product.option.values.length - 1)) / 3;
    product.option.values.forEach((value, i) => {
      const x = EDGE + i * (pill + gap);
      const chosen = i === 0;
      drawBox(canvas, [x, 1026, pill, 64], 32, chosen ? { fill: "#1a1a1a" } : { line: "#c4c4c4" });
      const color = chosen ? "#ffffff" : "#1a1a1a";
      write(canvas, value, x + pill / 2, 1060, { size: 28, weight: 500, align: "center", color });
    });

    const wide = WIDTH - EDGE * 2;
    const label = { size: 34, weight: 600, align: "center" } as const;
    drawBox(canvas, [EDGE, 1112, wide, BUY.height], 14, { line: "#1a1a1a" });
    write(canvas, product.addToCart, WIDTH / 2, 1164, label);
    drawBox(canvas, [EDGE, BUY.y, wide, BUY.height], 14, { fill: "#1a1a1a" });
    write(canvas, product.buyNow, WIDTH / 2, BUY_CENTER + 2, { ...label, color: "#ffffff" });

    product.reasons.forEach((reason, i) => {
      const y = 1376 + i * 52;
      drawIcon(canvas, LINES.check, EDGE + 16, y - 1, 32, { color: "#2f6f4f" });
      write(canvas, reason, EDGE + 50, y, { size: 31, color: "#3d3d3d" });
    });
  });
