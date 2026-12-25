import type { Text, Translator } from "@/shared/kernel/language";
import { find, findAll } from "@/shared/ui/dom";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { certificatesFor, type Certificate } from "../domain/certificate";
import { projectHref, type Project } from "../domain/project";
import { projectsUsing, type Technology, type TechnologyArea } from "../domain/technology";

export interface BoardContent {
  readonly title: Text;
  readonly usedIn: Text;
  readonly studiedIn: Text;
  readonly withoutProject: Text;
}

/** Un disco del muro: una cara oscura con el logo claro, y otra clara con el logo oscuro. */
const flipDisc = (iconId: string): Markup =>
  html`<span class="flip" aria-hidden="true"
    ><span class="flip__face">${icon(iconId)}</span
    ><span class="flip__face flip__face--lit">${icon(iconId)}</span></span
  >`;

/** Los proyectos donde se usó. Si no hay, los certificados donde se estudió. */
function evidence(
  projects: readonly Project[],
  certificates: readonly Certificate[],
  content: BoardContent,
  t: Translator,
): Markup {
  if (projects.length > 0)
    return html`<p>${t(content.usedIn)}</p>
      <ul>
        ${projects.map(
          (project) => html`<li><a href="${projectHref(project)}">${t(project.name)}</a></li>`,
        )}
      </ul>`;
  if (certificates.length > 0)
    return html`<p>${t(content.studiedIn)}</p>
      <ul>
        ${certificates.map(
          ({ name, file }) =>
            html`<li><a href="${file}" target="_blank" rel="noopener">${name}</a></li>`,
        )}
      </ul>`;
  return html`<p>${t(content.withoutProject)}</p>`;
}

/** Todas las tecnologías a la vista. Cada proyecto enciende las suyas. */
export function technologyBoard(
  deps: {
    projects: readonly Project[];
    areas: readonly TechnologyArea[];
    certificates: readonly Certificate[];
    content: BoardContent;
  },
  t: Translator,
): Markup {
  const { projects, areas, certificates, content } = deps;

  const tile = (technology: Technology, index: number): Markup => {
    const used = projectsUsing(projects, technology.id);
    return html`<li style="--i: ${index}" data-projects="${used.map(({ id }) => id).join(" ")}">
      <button type="button" class="technology" popovertarget="tech-${technology.id}">
        ${flipDisc(technology.icon)}${t(technology.name)}
      </button>
      <div popover id="tech-${technology.id}" class="evidence">
        <h4>${t(technology.name)}</h4>
        ${evidence(used, certificatesFor(certificates, technology.id), content, t)}
      </div>
    </li>`;
  };

  return html`<aside class="board" id="tecnologias" aria-labelledby="board-title">
    <h3 class="visually-hidden" id="board-title">${t(content.title)}</h3>
    ${areas.map(
      ({ name, technologies }) =>
        html`<div class="area">
          <h4>${t(name)}</h4>
          <ul>
            ${technologies.map(tile)}
          </ul>
        </div>`,
    )}
  </aside>`;
}

/** Devuelve la función que enciende las tecnologías de un proyecto, o las apaga con `null`. */
export function mountBoard(root: ParentNode): (projectId: string | null) => void {
  const board = find(".board", root);
  const tiles = findAll("[data-projects]", board);
  return (projectId) => {
    board.toggleAttribute("data-filtering", projectId !== null);
    for (const tile of tiles) {
      const used = tile.dataset["projects"]?.split(" ") ?? [];
      tile.toggleAttribute("data-lit", projectId !== null && used.includes(projectId));
    }
  };
}
