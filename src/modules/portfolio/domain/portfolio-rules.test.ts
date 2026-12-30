import { describe, expect, it } from "vitest";

import { describeElapsed, latestWork, type Repository } from "./activity";
import { certificatesFor, type Certificate } from "./certificate";
import { findInconsistencies, type Portfolio } from "./consistency";
import { projectHref, type Project } from "./project";
import { onlyOnPaper, projectsUsing } from "./technology";

const project = (overrides: Partial<Project> = {}): Project => ({
  id: "tienda",
  name: "Tienda",
  status: "open-source",
  kinds: ["web"],
  summary: "",
  role: "",
  technologies: [],
  links: [],
  ...overrides,
});

const certificate = (overrides: Partial<Certificate> = {}): Certificate => ({
  name: "FortiGate Operator",
  learned: "",
  date: "",
  file: "",
  preview: "",
  technologies: ["fortigate"],
  ...overrides,
});

const portfolio = (overrides: Partial<Portfolio> = {}): Portfolio => ({
  projects: [],
  areas: [
    {
      id: "web",
      name: "Web",
      text: "",
      technologies: [{ id: "react", name: "React", icon: "react" }],
    },
  ],
  courses: [],
  certificates: [],
  ...overrides,
});

describe("proyectos", () => {
  it("su nombre lleva a su lugar en la lista", () => {
    expect(projectHref(project())).toBe("#proyecto-tienda");
  });
});

describe("tecnologías", () => {
  const projects = [
    project({ id: "a", technologies: ["react", "docker"] }),
    project({ id: "b", technologies: ["react"] }),
  ];

  it("encuentra los proyectos que son su evidencia", () => {
    expect(projectsUsing(projects, "react").map(({ id }) => id)).toEqual(["a", "b"]);
    expect(projectsUsing(projects, "oracle")).toEqual([]);
  });

  it("distingue lo que se usó de lo que solo se diseñó", () => {
    const design = project({ status: "on-paper", kinds: ["design"] });
    expect(onlyOnPaper([design])).toBe(true);
    expect(onlyOnPaper([design, project()])).toBe(false);
    expect(onlyOnPaper([project({ status: "on-paper", kinds: ["data"] })])).toBe(false);
  });

  it("encuentra los certificados que la respaldan", () => {
    const certificates = [certificate(), certificate({ name: "Otro", technologies: [] })];
    expect(certificatesFor(certificates, "fortigate").map(({ name }) => name)).toEqual([
      "FortiGate Operator",
    ]);
    expect(certificatesFor(certificates, "react")).toEqual([]);
  });
});

describe("findInconsistencies", () => {
  it("no encuentra nada en un portafolio sano", () => {
    const live = project({
      status: "live",
      technologies: ["react"],
      links: [{ kind: "site", url: "https://ejemplo.com" }],
    });
    const courses = [{ name: "Web", projectIds: ["tienda"] }];
    expect(findInconsistencies(portfolio({ projects: [live], courses }))).toEqual([]);
  });

  it("avisa de una tecnología que está en dos áreas", () => {
    const { areas } = portfolio();
    expect(findInconsistencies(portfolio({ areas: [...areas, ...areas] }))).toEqual([
      "Tecnología repetida: react",
    ]);
  });

  it("avisa de referencias rotas, repetidos y sitios sin enlace", () => {
    const problems = findInconsistencies(
      portfolio({
        projects: [project({ status: "live", technologies: ["cobol"] }), project()],
        courses: [{ name: "Web", projectIds: ["fantasma"] }],
        certificates: [certificate()],
      }),
    );
    expect(problems).toEqual([
      "Proyecto repetido: tienda",
      "tienda usa una tecnología que no existe: cobol",
      "tienda está en línea, pero no tiene el enlace a su sitio",
      "Una materia apunta a un proyecto que no existe: fantasma",
      "FortiGate Operator respalda una tecnología que no existe: fortigate",
    ]);
  });
});

describe("actividad reciente", () => {
  const repository = (name: string, pushedAt: string, isFork = false): Repository => ({
    name,
    url: `https://github.com/hurluis/${name}`,
    isFork,
    pushedAt,
  });

  it("toma el cambio más nuevo que sea trabajo propio", () => {
    const repositories = [
      repository("vieja", "2026-10-01T00:00:00Z"),
      repository("tienda", "2026-12-01T00:00:00Z"),
      repository("copia", "2026-12-20T00:00:00Z", true),
      repository("hurluis", "2026-12-21T00:00:00Z"),
    ];
    expect(latestWork(repositories, "hurluis")?.name).toBe("tienda");
    expect(latestWork([], "hurluis")).toBeNull();
  });

  it("cuenta el tiempo como lo diría una persona", () => {
    const now = Date.parse("2026-12-24T12:00:00Z");
    expect(describeElapsed("2026-12-23T12:00:00Z", now, "es")).toBe("ayer");
    expect(describeElapsed("2026-12-20T12:00:00Z", now, "en")).toBe("4 days ago");
    expect(describeElapsed("2026-10-01T12:00:00Z", now, "es")).toBe("hace 3 meses");
  });
});
