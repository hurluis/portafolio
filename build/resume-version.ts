import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import type { Language } from "../src/shared/kernel/language";

const ROOT = join(import.meta.dirname, "..");
const SOURCES = [
  "src/app/resume/resume.css",
  "src/app/resume/disc-portrait.ts",
  "public/images/portrait.jpg",
];

/** Versión de los PDF guardados: la escribe `npm run cv` y la compara una prueba. */
export const VERSION_FILE = join(ROOT, "build/resume.version");

/** Cambia cuando cambia algo de lo que se imprime en la hoja de vida. */
export async function resumeVersion(render: (language: Language) => string): Promise<string> {
  const hash = createHash("sha256").update(render("es")).update(render("en"));
  for (const source of SOURCES) hash.update(await readFile(join(ROOT, source)));
  return hash.digest("hex").slice(0, 16);
}
