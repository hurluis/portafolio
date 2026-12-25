import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./support/test";

for (const [language, path] of [
  ["inglés", "/"],
  ["español", "/?lang=es"],
] as const) {
  test(`la página en ${language} es accesible`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

test("abre en inglés, y el español queda a un toque", async ({ page }) => {
  const html = page.locator("html");
  await page.goto("/");
  await expect(html).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "Leer esta página en español" }).click();
  await expect(html).toHaveAttribute("lang", "es");
  await page.reload();
  await expect(html).toHaveAttribute("lang", "es");
  await expect(page.getByRole("link", { name: "Quiero contratarte" })).toBeVisible();
  await page.getByRole("button", { name: "Read this page in English" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("se lee completa sin JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Luis Miguel Giraldo Hurtado");
  await expect(page.locator("details.project").first()).toBeVisible();
  await expect(page.locator(".hero__links a[href^='mailto:']")).toBeVisible();
  await context.close();
});

for (const width of [320, 390, 768, 1024, 1440]) {
  for (const scenes of [true, false]) {
    test(`cabe en ${width} px ${scenes ? "con" : "sin"} escenas`, async ({ page }) => {
      if (!scenes) {
        await page.addInitScript(() => {
          HTMLCanvasElement.prototype.getContext = () => null;
        });
      }
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      // En un celular la ventana se ensancha con el contenido: se compara con el ancho real.
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}

test("el muro enciende la primera escena", async ({ page }) => {
  test.skip(Boolean(process.env["CI"]), "En CI no hay tarjeta gráfica");
  await page.goto("/");
  await expect(page.locator("#inicio")).toHaveAttribute("data-status", "ready", {
    timeout: 20_000,
  });
});

test("cuenta el último cambio en GitHub", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-latest-work] dd")).toHaveText("tienda, today");
});
