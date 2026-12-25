import { defineConfig, devices } from "@playwright/test";

const PORT = 4622;
const isCI = Boolean(process.env["CI"]);

// En local usa el Chrome instalado, con 3D. En CI, el Chromium de Playwright sin 3D: allí no hay tarjeta
// gráfica, y así también queda probada la página sin escenas.
const channel = isCI ? {} : { channel: "chrome" };
const args = isCI
  ? ["--disable-3d-apis"]
  : ["--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])];

/** Pruebas de extremo a extremo sobre la compilación de producción, en celular y escritorio. */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : 4,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    launchOptions: { args },
  },
  projects: [
    { name: "movil", use: { ...devices["Pixel 7"], ...channel } },
    { name: "escritorio", use: { ...devices["Desktop Chrome"], ...channel } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // Siempre una compilación nueva: reutilizar un servidor viejo podría dar un verde falso.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
