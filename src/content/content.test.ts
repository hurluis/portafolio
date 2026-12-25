import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { findInconsistencies } from "@/modules/portfolio";

import * as caseStudies from "./case-studies";
import * as commerce from "./commerce";
import * as contact from "./contact";
import * as education from "./education";
import * as landingforge from "./landingforge";
import * as process from "./process";
import * as profile from "./profile";
import * as projects from "./projects";
import * as site from "./site";
import * as systems from "./systems";
import * as technologies from "./technologies";

const CONTENT = {
  caseStudies,
  commerce,
  contact,
  education,
  landingforge,
  process,
  profile,
  projects,
  site,
  systems,
  technologies,
};

type Visit = (value: unknown, path: string) => void;

function walk(value: unknown, visit: Visit, path = ""): void {
  visit(value, path);
  if (typeof value !== "object" || value === null) return;
  for (const [key, child] of Object.entries(value)) walk(child, visit, `${path}.${key}`);
}

function collect(find: (value: unknown) => boolean): readonly string[] {
  const found: string[] = [];
  walk(CONTENT, (value, path) => {
    if (find(value)) found.push(`${path}: ${JSON.stringify(value)}`);
  });
  return found;
}

const isLocalized = (value: unknown): value is { es: unknown; en: unknown } =>
  typeof value === "object" && value !== null && "es" in value;

describe("contenido", () => {
  it("no tiene ids repetidos ni referencias rotas", () => {
    expect(
      findInconsistencies({
        projects: projects.projects,
        areas: technologies.technologyAreas,
        courses: education.courses,
      }),
    ).toEqual([]);
  });

  it("está completo en los dos idiomas", () => {
    expect(collect((value) => isLocalized(value) && !(value.es && value.en))).toEqual([]);
  });

  it("solo nombra imágenes y videos que existen", () => {
    const isMissing = (value: unknown) =>
      typeof value === "string" &&
      /^(images|video)\//.test(value) &&
      !existsSync(`public/${value}`);
    expect(collect(isMissing)).toEqual([]);
  });

  it("solo enlaza con direcciones seguras", () => {
    expect(collect((value) => typeof value === "string" && value.startsWith("http:"))).toEqual([]);
  });
});
