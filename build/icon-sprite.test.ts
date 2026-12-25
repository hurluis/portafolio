import { describe, expect, it } from "vitest";

import { technologyAreas } from "@/content/technologies";

import { iconSprite, toSymbol } from "./icon-sprite";
import { ICONS } from "./icons";

describe("iconos", () => {
  it("cada tecnología tiene su dibujo", () => {
    const used = technologyAreas.flatMap((area) => area.technologies.map(({ icon }) => icon));
    expect(used.filter((icon) => !(icon in ICONS))).toEqual([]);
  });

  it("todos los archivos existen y quedan en el bloque", () => {
    expect(iconSprite().match(/<symbol /g)).toHaveLength(Object.keys(ICONS).length);
  });

  it("quita el título y los colores propios", () => {
    const svg = '<svg viewBox="0 0 24 24"><title>X</title><path fill="#f00" d="M0 0"/></svg>';
    expect(toSymbol("x", svg)).toBe(
      '<symbol id="icon-x" viewBox="0 0 24 24"><path d="M0 0"/></symbol>',
    );
    expect(() => toSymbol("roto", "<p></p>")).toThrow("roto");
  });
});
