import { describe, expect, it } from "vitest";

import { clamp, damping, easeBetween, progressIn, smootherstep } from "./interpolation";
import { both, languageFrom, otherLanguage, translate, translatorFor } from "./language";
import { seededRandom } from "./random";

describe("interpolación", () => {
  it("limita un valor a su rango", () => {
    expect([clamp(-2), clamp(0.4), clamp(9), clamp(9, 0, 5)]).toEqual([0, 0.4, 1, 5]);
  });

  it("mide el avance dentro de un tramo y no se sale de él", () => {
    expect([progressIn(1, 2, 4), progressIn(3, 2, 4), progressIn(9, 2, 4)]).toEqual([0, 0.5, 1]);
  });

  it("suaviza sin mover los extremos ni la mitad", () => {
    expect([smootherstep(0), smootherstep(0.5), smootherstep(1)]).toEqual([0, 0.5, 1]);
    expect(easeBetween(3, 2, 4)).toBe(0.5);
  });

  it("amortigua lo mismo en un cuadro largo que en dos cortos", () => {
    const short = damping(7, 1 / 60);
    expect(1 - (1 - short) ** 2).toBeCloseTo(damping(7, 1 / 30));
  });
});

describe("idiomas", () => {
  it("traduce lo que tiene dos versiones y deja igual lo demás", () => {
    expect(translate(both("Hola", "Hello"), "en")).toBe("Hello");
    expect(translate("Kafka", "en")).toBe("Kafka");
    expect(translatorFor("es")(both("Hola", "Hello"))).toBe("Hola");
  });

  it("abre en inglés, salvo que la dirección pida español", () => {
    expect(["", "?lang=en", "?lang=fr", "?lang=es"].map(languageFrom)).toEqual([
      "en",
      "en",
      "en",
      "es",
    ]);
  });

  it("sabe cuál es el otro idioma", () => {
    expect([otherLanguage("es"), otherLanguage("en")]).toEqual(["en", "es"]);
  });
});

describe("azar con semilla", () => {
  it("repite la misma serie con la misma semilla", () => {
    const [a, b, c] = [seededRandom(7), seededRandom(7), seededRandom(8)];
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect(c()).not.toBe(first[0]);
    expect(first.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});
