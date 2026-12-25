import { join } from "node:path";
import { runnerImport, type Plugin } from "vite";

import type { PageParts } from "../src/app/page";
import type { Language } from "../src/shared/kernel/language";
import { iconSprite } from "./icon-sprite.ts";

const PAGE_MODULE = join(import.meta.dirname, "../src/app/page/index.ts");

/**
 * Deja la página escrita en el HTML. Se lee aunque no cargue el JavaScript, y los buscadores la
 * entienden. Usa el mismo código que corre en el navegador al cambiar de idioma.
 */
export function staticPage(): Plugin {
  return {
    name: "static-page",
    transformIndexHtml: {
      order: "pre",
      async handler(document, { filename }) {
        if (!filename.endsWith("index.html")) return document;
        const { module } = await runnerImport<{ renderPage(language: Language): PageParts }>(
          PAGE_MODULE,
          { configFile: false, resolve: { tsconfigPaths: true } },
        );
        const parts = module.renderPage("es");
        return document
          .replace("<!--head-->", () => parts.head)
          .replace("<!--icons-->", iconSprite)
          .replace("<!--header-->", () => parts.header)
          .replace("<!--main-->", () => parts.main);
      },
    },
  };
}
