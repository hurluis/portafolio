import type { Text } from "@/shared/kernel/language";

export type ProjectStatus = "live" | "private" | "open-source" | "on-paper";
export type ProjectKind =
  "web" | "commerce" | "mobile" | "testing" | "infrastructure" | "data" | "design";

export interface ProjectLink {
  readonly kind: "site" | "code" | "diagram";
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
  /** Captura de 1120 × 700. Los proyectos que la tienen se muestran más grandes. */
  readonly image?: string;
  readonly role: Text;
  /** Sin dato, la página no dice nada sobre el equipo. */
  readonly team?: "solo" | readonly Text[];
  /** Ids de `technologies`. Con ellos se encienden las tecnologías. */
  readonly technologies: readonly string[];
  readonly links: readonly ProjectLink[];
}

export const projectAnchor = ({ id }: Project): string => `proyecto-${id}`;

/** A dónde lleva el nombre del proyecto dentro de la página. */
export const projectHref = (project: Project): string => `#${projectAnchor(project)}`;
