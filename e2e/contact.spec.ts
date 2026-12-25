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
  await expect(links.getByRole("link", { name: "Email" })).toHaveAttribute("href", /^mailto:/);
});

test("arma el correo con lo que la persona marca", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "I want to hire you" }).click();
  const form = page.locator("form.composer");
  await expect(form.getByRole("radio", { name: "Someone for my team" })).toBeChecked();

  await form.getByRole("radio", { name: "Remote job" }).check();
  await form.getByRole("checkbox", { name: "Test automation" }).check();
  await form.getByRole("textbox", { name: /Company/ }).fill("Acme");

  const message = form.getByLabel("Your message");
  await expect(message).toHaveValue(/at Acme.*remote job.*test automation/);
  const href = await form.getByRole("link", { name: "Send by email" }).getAttribute("href");
  expect(decodeURIComponent(href ?? "")).toContain(await message.inputValue());
});

test("no pisa lo que la persona escribió a mano, ni al cambiar de idioma", async ({ page }) => {
  await page.goto("/#contacto");
  const message = page.locator("textarea");
  await message.fill("Hola, tengo una idea.");
  await page.getByRole("radio", { name: "Store or catalog" }).check();
  await expect(message).toHaveValue("Hola, tengo una idea.");

  await page.locator("[data-language=es]").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page).toHaveURL(/lang=es/);
  await expect(message).toHaveValue("Hola, tengo una idea.");
});
