import type { Text } from "@/shared/kernel/language";

export type ProjectStatus = "live" | "open-source" | "on-paper";
export type ProjectKind = "web" | "mobile" | "testing" | "infrastructure" | "data" | "design";

export interface ProjectLink {
  readonly kind: "site" | "code";
  readonly url: string;
}

export interface Project {
  readonly id: string;
  readonly name: Text;
  readonly status: ProjectStatus;
  readonly kinds: readonly ProjectKind[];
  /** Solo cuando se conoce. */
  readonly date?: Text;
  readonly summary: Text;
  readonly role: Text;
  /** Sin dato, la página no dice nada sobre el equipo. */
  readonly team?: "solo" | readonly Text[];
  /** Ids de `technologies`. Con ellos se encienden las tecnologías. */
  readonly technologies: readonly string[];
  readonly links: readonly ProjectLink[];
  /** Ancla de la sección que ya lo cuenta. Un proyecto con sección propia no va en la lista. */
  readonly section?: string;
}

export const isListed = (project: Project): boolean => project.section === undefined;

export const projectAnchor = ({ id }: Project): string => `proyecto-${id}`;

/** A dónde lleva el nombre del proyecto dentro de la página. */
export const projectHref = (project: Project): string =>
  `#${project.section ?? projectAnchor(project)}`;

export const isOfKind = (project: Project, kind: ProjectKind | "all"): boolean =>
  kind === "all" || project.kinds.includes(kind);
