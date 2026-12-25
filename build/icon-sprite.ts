import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ICONS } from "./icons.ts";

const PACKAGES = join(import.meta.dirname, "../node_modules");

/** Convierte un SVG en un símbolo de un solo color, el del texto que lo rodea. */
export function toSymbol(id: string, svg: string): string {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1];
  const body = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg)?.[1];
  if (!viewBox || !body) throw new Error(`El icono "${id}" no es un SVG válido`);
  const shapes = body.replace(/<title>.*?<\/title>/g, "").replace(/\sfill="[^"]*"/g, "");
  return `<symbol id="icon-${id}" viewBox="${viewBox}">${shapes.trim()}</symbol>`;
}

/** Todos los iconos en un solo bloque dentro de la página: ni descargas aparte ni JavaScript. */
export function iconSprite(): string {
  const symbols = Object.entries(ICONS).map(([id, file]) =>
    toSymbol(id, readFileSync(join(PACKAGES, file), "utf8")),
  );
  return `<svg hidden>${symbols.join("")}</svg>`;
}
