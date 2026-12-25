import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";

import { renderResume } from "@/app/resume/resume-page";

import { resumeVersion, VERSION_FILE } from "./resume-version";

it("los PDF de la hoja de vida están al día (si falla, corre `npm run cv`)", async () => {
  expect(await resumeVersion(renderResume)).toBe((await readFile(VERSION_FILE, "utf8")).trim());
});
