import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { createServer, runnerImport } from "vite";

import type { resume } from "../src/content/resume";
import type { Language } from "../src/shared/kernel/language";
import { resumeVersion, VERSION_FILE } from "./resume-version.ts";

// Imprime la hoja de vida en PDF, en los dos idiomas, y guarda su vista previa. Uso: npm run cv
const PUBLIC = join(import.meta.dirname, "../public");
const source = (path: string) => join(import.meta.dirname, "../src", path);
const load = async <T>(path: string): Promise<T> =>
  (
    await runnerImport<T>(source(path), {
      configFile: false,
      resolve: { tsconfigPaths: true },
    })
  ).module;

const { renderResume } = await load<{ renderResume(language: Language): string }>(
  "app/resume/resume-page.ts",
);
const content = (await load<{ resume: typeof resume }>("content/resume.ts")).resume;

const server = await createServer({ server: { port: 4623 } });
await server.listen();
const browser = await chromium.launch({ channel: process.env["CI"] ? undefined : "chrome" });
try {
  await mkdir(join(PUBLIC, "cv"), { recursive: true });
  for (const language of ["es", "en"] as const) {
    const page = await browser.newPage({
      viewport: { width: 816, height: 1056 },
      deviceScaleFactor: 1.25,
    });
    await page.goto(`http://localhost:4623/resume.html?lang=${language}`);
    await page.waitForSelector("[data-ready]");
    await page.screenshot({ path: join(PUBLIC, content.preview[language]), quality: 82 });
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true });
    // En pantalla puede medir una hoja e imprimir dos: se cuentan las del PDF.
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
    if (pages !== 1) throw new Error(`La hoja de vida (${language}) tiene ${pages} páginas.`);
    await writeFile(join(PUBLIC, content.file[language]), pdf);
  }
  await writeFile(VERSION_FILE, `${await resumeVersion(renderResume)}\n`);
} finally {
  await browser.close();
  await server.close();
}
