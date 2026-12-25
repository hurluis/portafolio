import type { Text, Translator } from "@/shared/kernel/language";
import { find, findAll, revealOnce } from "@/shared/ui/dom";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { isListed, projectHref, type Project } from "../domain/project";
import {
  projectsUsing,
  projectsWorthLighting,
  type Technology,
  type TechnologyArea,
} from "../domain/technology";

export interface TechnologiesContent {
  readonly title: Text;
  readonly lead: Text;
  readonly lightUp: Text;
  readonly none: Text;
  readonly usedIn: Text;
  readonly withoutProject: Text;
}

const ENOUGH_TO_LIGHT = 4;

/** Un disco del muro: una cara oscura con el logo claro, y otra clara con el logo oscuro. */
const flipDisc = (iconId: string): Markup =>
  html`<span class="flip" aria-hidden="true"
    ><span class="flip__face">${icon(iconId)}</span
    ><span class="flip__face flip__face--lit">${icon(iconId)}</span></span
  >`;

function evidence(
  technology: Technology,
  projects: readonly Project[],
  content: TechnologiesContent,
  t: Translator,
): Markup {
  if (projects.length === 0) return html`<p>${t(content.withoutProject)}</p>`;
  return html`<p>${t(content.usedIn)}</p>
    <ul>
      ${projects.map(
        (project) => html`<li><a href="${projectHref(project)}">${t(project.name)}</a></li>`,
      )}
    </ul>`;
}

export function technologiesSection(
  deps: {
    projects: readonly Project[];
    areas: readonly TechnologyArea[];
    content: TechnologiesContent;
  },
  t: Translator,
): Markup {
  const { projects, areas, content } = deps;

  const tile = (technology: Technology, index: number): Markup => {
    const used = projectsUsing(projects, technology.id);
    return html`<li style="--i: ${index}" data-projects="${used.map(({ id }) => id).join(" ")}">
      <button type="button" class="technology" popovertarget="tech-${technology.id}">
        ${flipDisc(technology.icon)}<span>${t(technology.name)}</span>
      </button>
      <div popover id="tech-${technology.id}" class="evidence">
        <h4>${t(technology.name)}</h4>
        ${evidence(technology, used, content, t)}
      </div>
    </li>`;
  };

  return html`<section class="solid" id="tecnologias">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <p class="lead">${t(content.lead)}</p>
      <div class="lights" role="group" aria-labelledby="light-up">
        <p id="light-up">${t(content.lightUp)}</p>
        <div class="choices choices--scroll">
          <button type="button" data-light="" aria-pressed="true">${t(content.none)}</button>
          ${projectsWorthLighting(projects, ENOUGH_TO_LIGHT)
            .filter(isListed)
            .map(
              ({ id, name }) =>
                html`<button type="button" data-light="${id}" aria-pressed="false">
                  ${t(name)}
                </button>`,
            )}
        </div>
        <p class="visually-hidden" role="status"></p>
      </div>
      <div class="areas">
        ${areas.map(
          ({ id, name, technologies }) =>
            html`<section class="area area--${id}">
              <h3>${t(name)}</h3>
              <ul>
                ${technologies.map(tile)}
              </ul>
            </section>`,
        )}
      </div>
    </div>
  </section>`;
}

export function mountTechnologies(root: ParentNode, signal: AbortSignal): void {
  const section = find("#tecnologias", root);
  const areas = find(".areas", section);
  const status = find("[role=status]", section);
  const tiles = findAll("li[data-projects]", areas);
  const lights = findAll("[data-light]", section);

  function light(projectId: string): void {
    lights.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset["light"] === projectId)),
    );
    areas.toggleAttribute("data-filtering", projectId !== "");
    const lit = tiles.filter((tile) => {
      const on = projectId !== "" && !!tile.dataset["projects"]?.split(" ").includes(projectId);
      tile.toggleAttribute("data-lit", on);
      return on;
    });
    status.textContent = lit.map((tile) => find(".technology", tile).textContent.trim()).join(", ");
  }

  lights.forEach((button) =>
    button.addEventListener("click", () => light(button.dataset["light"] ?? "")),
  );
  revealOnce(findAll(".area", areas), signal);
}
