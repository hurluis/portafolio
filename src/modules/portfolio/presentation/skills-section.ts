import type { Text, Translator } from "@/shared/kernel/language";
import { find, findAll, observe } from "@/shared/ui/dom";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { certificatesFor, type Certificate } from "../domain/certificate";
import { projectHref, type Project } from "../domain/project";
import {
  onlyOnPaper,
  projectsUsing,
  type Technology,
  type TechnologyArea,
} from "../domain/technology";

export interface SkillsContent {
  readonly title: Text;
  readonly lead: Text;
  readonly usedIn: Text;
  readonly designedWith: Text;
  readonly studiedIn: Text;
  readonly withoutProject: Text;
  readonly learning: Text;
  readonly learningNote: Text;
}

/** Un disco del muro: una cara oscura con el logo claro, y otra clara con el logo oscuro. */
const flipDisc = (iconId: string): Markup =>
  html`<span class="flip" aria-hidden="true"
    ><span class="flip__face">${icon(iconId)}</span
    ><span class="flip__face flip__face--lit">${icon(iconId)}</span></span
  >`;

/** Los proyectos donde se usó. Si no hay, los certificados donde se estudió. Una nota basta sola. */
function evidence(
  { learning, note }: Technology,
  projects: readonly Project[],
  certificates: readonly Certificate[],
  content: SkillsContent,
  t: Translator,
): Markup {
  if (projects.length > 0)
    return html`<p>${t(onlyOnPaper(projects) ? content.designedWith : content.usedIn)}</p>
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
  if (note) return html``;
  return html`<p>${t(learning ? content.learningNote : content.withoutProject)}</p>`;
}

const areaAnchor = ({ id }: TechnologyArea): string => `area-${id}`;

/** Las áreas pasan una por una, y el índice de al lado dice en cuál se va. */
export function skillsSection(
  deps: {
    areas: readonly TechnologyArea[];
    projects: readonly Project[];
    certificates: readonly Certificate[];
    content: SkillsContent;
  },
  t: Translator,
): Markup {
  const { areas, projects, certificates, content } = deps;

  const tile = (technology: Technology, index: number): Markup => {
    const { id, name, icon: iconId, note, learning } = technology;
    return html`<li style="--i: ${index}">
      <button type="button" class="technology" popovertarget="tech-${id}">
        ${flipDisc(iconId)}${t(name)} ${learning ? html`<small>${t(content.learning)}</small>` : ""}
      </button>
      <div popover id="tech-${id}" class="evidence">
        <h4>${t(name)}</h4>
        ${note ? html`<p class="evidence__note">${t(note)}</p>` : ""}
        ${evidence(
          technology,
          projectsUsing(projects, id),
          certificatesFor(certificates, id),
          content,
          t,
        )}
      </div>
    </li>`;
  };

  return html`<section class="solid" id="tecnologias">
    <div class="wide skills">
      <div class="skills__side">
        <h2>${t(content.title)}</h2>
        <p class="lead">${t(content.lead)}</p>
        <nav aria-label="${t(content.title)}">
          ${areas.map((area) => html`<a href="#${areaAnchor(area)}">${t(area.name)}</a>`)}
        </nav>
      </div>
      <div>
        ${areas.map(
          (area) =>
            html`<section class="area" id="${areaAnchor(area)}" data-reveal>
              <h3>${t(area.name)}</h3>
              <p>${t(area.text)}</p>
              <ul>
                ${area.technologies.map(tile)}
              </ul>
            </section>`,
        )}
      </div>
    </div>
  </section>`;
}

/** Marca en el índice el área que va arriba en la pantalla: ahí mismo queda al tocarla en el índice. */
export function mountSkills(root: ParentNode, signal: AbortSignal): void {
  const section = find(".skills", root);
  observe(
    findAll(".area", section),
    { signal, rootMargin: "-22% 0px -78% 0px" },
    ({ target, isIntersecting }) => {
      const link = find(`nav [href="#${target.id}"]`, section);
      if (isIntersecting) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    },
  );
}
