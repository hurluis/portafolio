import type { Text } from "@/shared/kernel/language";

import type { Project } from "./project";

export interface Technology {
  readonly id: string;
  readonly name: Text;
  readonly icon: string;
  /** Todavía la estoy aprendiendo: la página lo dice en vez de darla por sabida. */
  readonly learning?: true;
}

export interface TechnologyArea {
  readonly id: string;
  readonly name: Text;
  /** Para qué las uso, en palabras sencillas. */
  readonly text: Text;
  readonly technologies: readonly Technology[];
}

/** La evidencia de una tecnología: los proyectos donde se usó. */
export const projectsUsing = (
  projects: readonly Project[],
  technologyId: string,
): readonly Project[] => projects.filter((project) => project.technologies.includes(technologyId));
