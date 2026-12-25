import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { findInconsistencies } from "@/modules/portfolio";

import * as caseStudies from "./case-studies";
import * as commerce from "./commerce";
import * as contact from "./contact";
import * as education from "./education";
import * as landingforge from "./landingforge";
import * as medicalCenter from "./medical-center";
import * as profile from "./profile";
import * as projects from "./projects";
import * as quality from "./quality";
import * as resume from "./resume";
import * as site from "./site";
import * as systems from "./systems";
import * as technologies from "./technologies";

const CONTENT = {
  caseStudies,
  commerce,
  contact,
  education,
  landingforge,
  medicalCenter,
  profile,
  projects,
  quality,
  resume,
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
        certificates: education.certificates,
      }),
    ).toEqual([]);
  });

  it("está completo en los dos idiomas", () => {
    expect(collect((value) => isLocalized(value) && !(value.es && value.en))).toEqual([]);
  });

  it("solo nombra archivos que existen", () => {
    const isMissing = (value: unknown) =>
      typeof value === "string" &&
      /^(images|video|cv|certificates)\//.test(value) &&
      !existsSync(`public/${value}`);
    expect(collect(isMissing)).toEqual([]);
  });

  it("las pruebas, los planos y la hoja de vida nombran proyectos que existen", () => {
    const known = projects.projects.map(({ id }) => id);
    const named = [
      ...quality.quality.checks.flatMap(({ projectIds }) => projectIds),
      ...Object.keys(systems.blueprints),
      medicalCenter.medicalCenter.projectId,
      ...resume.resume.sections.flatMap(({ entries }) => entries.map(({ projectId }) => projectId)),
    ];
    expect(named.filter((id) => !known.includes(id))).toEqual([]);
  });

  it("los tipos de prueba suman las 561 que nombra la página", () => {
    expect(quality.testRun.count).toBe(561);
  });

  it("los pedidos por hora suman los del día", () => {
    expect(commerce.sales.ordersPerHour.reduce((sum, orders) => sum + orders, 0)).toBe(171);
  });

  it("solo enlaza con direcciones seguras", () => {
    expect(collect((value) => typeof value === "string" && value.startsWith("http:"))).toEqual([]);
  });
});
