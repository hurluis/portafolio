import { expect, test } from "./support/test";

test("cada tecnología muestra dónde la usé y lleva al proyecto", async ({ page }) => {
  await page.goto("/#tecnologias");
  await page.getByRole("button", { name: "Playwright" }).click();
  await page
    .locator(".evidence:popover-open")
    .getByRole("link", { name: /Tienda/ })
    .click();
  await expect(page.locator("#proyecto-tienda")).toHaveAttribute("open", "");
  await expect(page.locator("#proyecto-tienda > summary")).toBeInViewport();
});

test("abrir un proyecto enciende sus tecnologías, y cerrarlo las apaga", async ({ page }) => {
  await page.goto("/#proyectos");
  const row = page.locator("#proyecto-huella-verde");
  const lit = page.locator(".board [data-lit]");
  await row.locator("summary").click();
  await expect(lit).toHaveCount(4);
  await row.locator("summary").click();
  await page.mouse.move(0, 0);
  await page.locator(".project summary").first().focus();
  await expect(lit).toHaveCount(11);
});

test("cada proyecto enciende al menos una tecnología, si dice que las usó", async ({ page }) => {
  await page.goto("/#proyectos");
  const unlit = await page
    .locator(".project:has(.tags)")
    .evaluateAll((rows) =>
      rows
        .map(({ dataset }) => dataset["project"] ?? "")
        .filter((id) => !document.querySelector(`.board [data-projects~="${id}"]`)),
    );
  expect(unlit).toEqual([]);
});

test("filtra los proyectos por tipo", async ({ page }) => {
  await page.goto("/#proyectos");
  const visible = page.locator(".project:visible");
  const total = await visible.count();
  await page.locator("[data-filters]").getByRole("button", { name: "Móvil" }).click();
  expect(await visible.count()).toBeLessThan(total);
  await expect(visible.first()).toHaveAttribute("data-kinds", /mobile/);
});

test("el viaje del pedido lleva al plano, que se abre dentro de su proyecto", async ({ page }) => {
  await page.goto("/#plano-aseguradora-servicios");
  await expect(page.locator("#proyecto-aseguradora")).toHaveAttribute("open", "");
  await expect(page.locator("#plano-aseguradora-servicios")).toContainText("Kafka");
});

test("las revisiones avanzan solas, y escoger una las detiene", async ({ page }) => {
  await page.goto("/#pruebas");
  const checks = page.locator(".checks");
  await checks.scrollIntoViewIfNeeded();
  await expect(checks.locator('[data-check="integration"]')).toHaveAttribute("open", "", {
    timeout: 15_000,
  });
  await checks.locator('[data-check="accessibility"] summary').click();
  await expect(checks.locator('[data-inspection="accessibility"]')).toBeVisible();
  await expect(checks.locator("[data-inspection]:visible")).toHaveCount(1);
  await expect(checks.getByRole("button", { name: "Reproducir" })).toBeVisible();
});

test("los certificados se abren desde su sección y desde la tecnología que respaldan", async ({
  page,
  request,
}) => {
  await page.goto("/#certificados");
  const files = await page
    .locator("#certificados a")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(files).toHaveLength(3);
  for (const file of files) {
    const response = await request.get(`/${file}`);
    expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  }
  await page.getByRole("button", { name: "FortiGate" }).click();
  await expect(page.locator(".evidence:popover-open a")).toHaveAttribute("href", files[2] ?? "");
});

test("la hoja de vida es un PDF en cada idioma", async ({ page, request }) => {
  for (const [path, file] of [
    ["/", "cv/luis-miguel-giraldo-hoja-de-vida.pdf"],
    ["/?lang=en", "cv/luis-miguel-giraldo-resume.pdf"],
  ] as const) {
    await page.goto(path);
    await expect(page.locator("#hoja-de-vida a").first()).toHaveAttribute("href", file);
    const response = await request.get(`/${file}`);
    expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  }
});

test("una parte del video lo abre desde ese punto", async ({ page }) => {
  await page.goto("/#landingforge");
  const section = page.locator("#landingforge");
  await expect(section.locator(".screen__video")).toBeHidden();
  await section.getByRole("button", { name: /reglas de cada país/ }).click();
  await expect(section.locator(".screen__video")).toBeVisible();
  await expect(section.locator(".screen__teaser")).toBeHidden();
});
