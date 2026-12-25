import { expect, test } from "./support/test";

test("cada tecnología muestra dónde la usé y lleva al proyecto", async ({ page }) => {
  await page.goto("/#tecnologias");
  await page.getByRole("button", { name: "Playwright" }).click();
  await page
    .locator(".evidence:popover-open")
    .getByRole("link", { name: /Tienda/ })
    .click();
  await expect(page.locator("#proyecto-tienda")).toHaveAttribute("open", "");
  await expect(page.locator("#proyecto-tienda summary")).toBeInViewport();
});

test("enciende las tecnologías de un proyecto", async ({ page }) => {
  await page.goto("/#tecnologias");
  await page.locator(".lights").getByRole("button", { name: "Huella Verde SAS" }).click();
  await expect(page.locator(".areas [data-lit]").first()).toBeVisible();
  await page.locator(".lights").getByRole("button", { name: "Ninguna" }).click();
  await expect(page.locator(".areas [data-lit]")).toHaveCount(0);
});

test("filtra los proyectos por tipo", async ({ page }) => {
  await page.goto("/#proyectos");
  const visible = page.locator(".project:visible");
  const total = await visible.count();
  await page.locator("[data-filters]").getByRole("button", { name: "Móvil" }).click();
  expect(await visible.count()).toBeLessThan(total);
  await expect(visible.first()).toHaveAttribute("data-kinds", /mobile/);
});

test("explica qué pasa cuando falla una parte", async ({ page }) => {
  await page.goto("/#arquitectura");
  const demo = page.locator(".demo");
  await expect(demo).toContainText("Funcionan 4 de 4");
  await demo.getByRole("button", { name: "Pedidos" }).click();
  await expect(demo).toContainText("Funcionan 0 de 4");

  await demo.getByRole("button", { name: /Aseguradora/ }).click();
  await demo.getByRole("button", { name: "Pagos" }).click();
  await expect(demo).toContainText("Funcionan 8 de 9");
  await demo.getByRole("button", { name: "Reparar todo" }).click();
  await expect(demo).toContainText("Funcionan 9 de 9");
});

test("una parte del video lo abre desde ese punto", async ({ page }) => {
  await page.goto("/#landingforge");
  const section = page.locator("#landingforge");
  await expect(section.locator(".screen__video")).toBeHidden();
  await section.getByRole("button", { name: /reglas de cada país/ }).click();
  await expect(section.locator(".screen__video")).toBeVisible();
  await expect(section.locator(".screen__teaser")).toBeHidden();
});
