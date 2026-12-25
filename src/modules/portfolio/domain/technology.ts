import type { Text } from "@/shared/kernel/language";

import type { Project } from "./project";

export interface Technology {
  readonly id: string;
  readonly name: Text;
  readonly icon: string;
}

export interface TechnologyArea {
  readonly id: string;
  readonly name: Text;
  readonly technologies: readonly Technology[];
}

/** La evidencia de una tecnología: los proyectos donde se usó. */
export const projectsUsing = (
  projects: readonly Project[],
  technologyId: string,
): readonly Project[] => projects.filter((project) => project.technologies.includes(technologyId));

/** Proyectos que sirven para recorrer las tecnologías: con pocas no hay nada que mostrar. */
export const projectsWorthLighting = (
  projects: readonly Project[],
  minimum: number,
): readonly Project[] => projects.filter((project) => project.technologies.length >= minimum);
