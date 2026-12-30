import { expect, test } from "./support/test";

test("cada tecnología muestra dónde la usé y lleva al proyecto", async ({ page }) => {
  await page.goto("/#tecnologias");
  await page.getByRole("button", { name: "Playwright" }).click();
  await page.locator(".evidence:popover-open").getByRole("link", { name: /store/ }).click();
  await expect(page.locator("#proyecto-tienda")).toHaveAttribute("open", "");
  await expect(page.locator("#proyecto-tienda > summary")).toBeInViewport();
});

test("las herramientas de IA dicen en una línea cómo las manejo, sin adjudicarles proyectos", async ({
  page,
}) => {
  await page.goto("/#area-ai");
  const open = page.locator(".evidence:popover-open");
  for (const [tool, use] of [
    ["Claude Code", "My main agent"],
    ["Codex", "written spec"],
    ["MCP", "tools, data and services"],
    ["Skills and plugins", "I use many"],
    ["Agent orchestration", "several agents"],
  ] as const) {
    await page.getByRole("button", { name: tool, exact: true }).click();
    await expect(open).toContainText(use);
    await expect(open.getByRole("link")).toHaveCount(0);
    await page.keyboard.press("Escape");
  }
});

test("lo que solo está en planos dice que se usó para diseñar", async ({ page }) => {
  await page.goto("/#tecnologias");
  await page.getByRole("button", { name: "AWS" }).click();
  await expect(page.locator(".evidence:popover-open")).toContainText("I used it to design");
});

test("una tecnología en aprendizaje lo dice, en vez de darse por sabida", async ({ page }) => {
  await page.goto("/#tecnologias");
  await page.getByRole("button", { name: "Power BI Learning" }).click();
  await expect(page.locator(".evidence:popover-open")).toContainText("haven’t used it");
});

test("el índice de conocimientos dice en qué área se va", async ({ page }) => {
  await page.goto("/#area-testing");
  const current = page.locator('.skills nav [aria-current="true"]');
  await expect(current).toHaveAttribute("href", "#area-testing");
  await page.locator("#area-commerce").evaluate((area) => area.scrollIntoView());
  await expect(current).toHaveAttribute("href", "#area-commerce");
});

test("cada tipo de prueba enciende sus fichas, y lo que no se cuenta no enciende ninguna", async ({
  page,
}) => {
  await page.goto("/#tipos-de-prueba");
  const lit = page.locator(".tally [data-lit]");
  await expect(lit).toHaveAttribute("data-tiles", "interface");
  await page.locator('[data-kind-of-test="security"] summary').click();
  await expect(lit).toHaveCount(1);
  await expect(lit).toHaveAttribute("data-tiles", "security");
  await expect(page.locator('[data-kind-of-test="security"]')).toContainText("someone else’s");
  await page.locator('[data-kind-of-test="postman"] summary').click();
  await expect(lit).toHaveCount(0);
});

test("los planos del centro médico se abren uno a la vez", async ({ page }) => {
  await page.goto("/#planos");
  const summary = page.locator("#plano-por-dentro summary");
  await summary.scrollIntoViewIfNeeded();
  const before = await summary.boundingBox();
  await summary.click();
  await expect(page.locator("#plano-por-dentro .drawing")).toBeVisible();
  await expect(page.locator("#plano-contexto")).not.toHaveAttribute("open");

  // El de arriba se cierra, y aun así el título tocado se queda donde estaba.
  await expect(page.locator("#plano-contexto .drawing")).toBeHidden();
  await expect
    .poll(async () => Math.abs(((await summary.boundingBox())?.y ?? 0) - (before?.y ?? 0)))
    .toBeLessThan(4);
});

test("el encabezado dice en qué sección se va", async ({ page, isMobile }) => {
  await page.goto("/");
  const here = page.locator("[data-here]");
  const current = page.locator('.header__sections [aria-current="true"]');
  await expect(here).toHaveText("");
  for (const [section, name] of [
    [".checks", "Testing"],
    ["#ventas", "Commerce"],
    ["#landingforge", "Work"],
    ['[data-scene="footprint"]', "Work"],
    ["#planos", "Architecture"],
  ] as const) {
    await page.locator(section).evaluate((element) => element.scrollIntoView());
    await expect(current).toHaveText(name);
    if (isMobile) await expect(here).toBeVisible();
    await expect(here).toHaveText(name);
  }
});

test("muestra ocho proyectos, y los filtros buscan también en los plegados", async ({ page }) => {
  await page.goto("/#proyectos");
  const visible = page.locator(".project:visible");
  const filters = page.locator("[data-filters]");
  await expect(visible).toHaveCount(8);
  await filters.getByRole("button", { name: "Design" }).click();
  await expect(page.locator("#proyecto-centro-medico")).toBeVisible();
  await expect(visible.first()).toHaveAttribute("data-kinds", /design/);
  await filters.getByRole("button", { name: "All" }).click();
  await expect(visible).toHaveCount(8);
  await page.locator(".more > summary").click();
  expect(await visible.count()).toBeGreaterThan(8);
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
  // Con el cursor encima también avanza: en un computador casi siempre está ahí.
  await checks.locator(".checks__screen").hover();
  await expect(checks.locator('[data-check="unit"]')).toHaveAttribute("open", "", {
    timeout: 15_000,
  });
  await checks.locator('[data-check="accessibility"] summary').click();
  await expect(checks.locator('[data-inspection="accessibility"]')).toBeVisible();
  await expect(checks.locator("[data-inspection]:visible")).toHaveCount(1);
  await expect(checks.getByRole("button", { name: "Play" })).toBeVisible();
  // Al salir de la sección y volver, sigue. Mientras la fila se abre, la página sostiene el título
  // en su sitio, así que irse puede tomar más de un intento.
  await expect(async () => {
    await page.locator("#contacto").scrollIntoViewIfNeeded();
    await expect(checks).toHaveAttribute("data-away", "", { timeout: 500 });
  }).toPass();
  await checks.scrollIntoViewIfNeeded();
  await expect(checks.getByRole("button", { name: "Pause" })).toBeVisible();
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
    ["/", "cv/luis-miguel-giraldo-resume.pdf"],
    ["/?lang=es", "cv/luis-miguel-giraldo-hoja-de-vida.pdf"],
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
  await section.getByRole("button", { name: /country’s rules/ }).click();
  await expect(section.locator(".screen__video")).toBeVisible();
  await expect(section.locator(".screen__teaser")).toBeHidden();
});
