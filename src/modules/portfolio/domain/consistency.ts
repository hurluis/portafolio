import type { Certificate } from "./certificate";
import type { Course } from "./course";
import type { Project } from "./project";
import type { TechnologyArea } from "./technology";

export interface Portfolio {
  readonly projects: readonly Project[];
  readonly areas: readonly TechnologyArea[];
  readonly courses: readonly Course[];
  readonly certificates: readonly Certificate[];
}

const repeated = (ids: readonly string[]): readonly string[] =>
  ids.filter((id, index) => ids.indexOf(id) !== index);

/** Lo que quedaría mal en la página: ids repetidos, referencias rotas o un sitio en línea sin enlace. */
export function findInconsistencies({
  projects,
  areas,
  courses,
  certificates,
}: Portfolio): readonly string[] {
  const technologyIds = areas.flatMap((area) => area.technologies.map(({ id }) => id));
  const projectIds = projects.map(({ id }) => id);

  return [
    ...repeated(technologyIds).map((id) => `Tecnología repetida: ${id}`),
    ...repeated(projectIds).map((id) => `Proyecto repetido: ${id}`),
    ...projects.flatMap((project) =>
      project.technologies
        .filter((id) => !technologyIds.includes(id))
        .map((id) => `${project.id} usa una tecnología que no existe: ${id}`),
    ),
    ...projects
      .filter(
        ({ status, links }) => status === "live" && !links.some(({ kind }) => kind === "site"),
      )
      .map(({ id }) => `${id} está en línea, pero no tiene el enlace a su sitio`),
    ...courses.flatMap((course) =>
      course.projectIds
        .filter((id) => !projectIds.includes(id))
        .map((id) => `Una materia apunta a un proyecto que no existe: ${id}`),
    ),
    ...certificates.flatMap(({ name, technologies }) =>
      technologies
        .filter((id) => !technologyIds.includes(id))
        .map((id) => `${name} respalda una tecnología que no existe: ${id}`),
    ),
  ];
}
