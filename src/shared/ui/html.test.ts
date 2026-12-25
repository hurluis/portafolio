import { describe, expect, it } from "vitest";

import { html } from "./html";

describe("html", () => {
  it("escapa los textos que recibe", () => {
    const text = '<img src=x onerror="alert(1)"> & más';
    expect(html`<p>${text}</p>`.toString()).toBe(
      "<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; más</p>",
    );
  });

  it("deja pasar el HTML que ya viene de otra plantilla, solo o en lista", () => {
    const items = ["uno", "<dos>"].map((item) => html`<b>${item}</b>`);
    expect(html`<p>${items}</p>`.toString()).toBe("<p><b>uno</b><b>&lt;dos&gt;</b></p>");
  });

  it("omite lo que no existe y conserva el cero", () => {
    expect(html`${false}${null}${undefined}${0}`.toString()).toBe("0");
  });
});
