import { test as base } from "@playwright/test";

/** Cada prueba corre sin salir a internet y falla si la página deja un error en la consola. */
export const test = base.extend<{ quietPage: void }>({
  quietPage: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      await page.route("https://api.github.com/**", (route) =>
        route.fulfill({
          json: [
            {
              name: "tienda",
              html_url: "https://github.com/hurluis/tienda",
              fork: false,
              pushed_at: new Date().toISOString(),
            },
          ],
        }),
      );
      await use();
      base.expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
