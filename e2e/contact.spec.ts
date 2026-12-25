import { expect, test } from "./support/test";

test("GitHub, LinkedIn y correo están a un toque desde la portada", async ({ page }) => {
  await page.goto("/");
  const links = page.locator(".hero__links");
  await expect(links.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/hurluis",
  );
  await expect(links.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
    "href",
    /linkedin\.com\/in\//,
  );
  await expect(links.getByRole("link", { name: "Correo" })).toHaveAttribute("href", /^mailto:/);
});

test("arma el correo con lo que la persona marca", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Quiero contratarte" }).click();
  const form = page.locator("form.composer");
  await expect(form.getByRole("radio", { name: "Alguien para mi equipo" })).toBeChecked();

  await form.getByRole("radio", { name: "Práctica" }).check();
  await form.getByRole("checkbox", { name: "Automatización de pruebas" }).check();
  await form.getByLabel(/Empresa/).fill("Acme");

  const message = form.getByLabel("Tu mensaje");
  await expect(message).toHaveValue(/en Acme.*práctica.*automatización de pruebas/);
  const href = await form.getByRole("link", { name: "Enviar por correo" }).getAttribute("href");
  expect(decodeURIComponent(href ?? "")).toContain(await message.inputValue());
});

test("no pisa lo que la persona escribió a mano, ni al cambiar de idioma", async ({ page }) => {
  await page.goto("/#contacto");
  const message = page.locator("textarea");
  await message.fill("Hola, tengo una idea.");
  await page.getByRole("radio", { name: "Tienda o catálogo" }).check();
  await expect(message).toHaveValue("Hola, tengo una idea.");

  await page.locator("[data-language=en]").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveURL(/lang=en/);
  await expect(message).toHaveValue("Hola, tengo una idea.");
});
