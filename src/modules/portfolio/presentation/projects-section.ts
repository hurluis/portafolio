import type { Text, Translator } from "@/shared/kernel/language";
import { find, findAll } from "@/shared/ui/dom";
import { buttonLink } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import {
  isListed,
  projectAnchor,
  type Project,
  type ProjectKind,
  type ProjectStatus,
} from "../domain/project";
import type { TechnologyArea } from "../domain/technology";

export interface ProjectsContent {
  readonly title: Text;
  readonly statuses: Readonly<Record<ProjectStatus, Text>>;
  readonly filters: readonly { readonly kind: ProjectKind | "all"; readonly label: Text }[];
  readonly role: Text;
  readonly team: Text;
  readonly solo: Text;
}

export interface ProjectLabels {
  readonly visitSite: Text;
  readonly viewCode: Text;
}

const statusDisc = (status: ProjectStatus): Markup =>
  html`<i class="status status--${status}" aria-hidden="true"></i>`;

function teamFact({ team }: Project, content: ProjectsContent, t: Translator): Markup | null {
  if (!team || team.length === 0) return null;
  const members = team === "solo" ? t(content.solo) : team.map(t).join(", ");
  return html`<div>
    <dt>${t(content.team)}</dt>
    <dd>${members}</dd>
  </div>`;
}

export function projectsSection(
  deps: {
    projects: readonly Project[];
    areas: readonly TechnologyArea[];
    content: ProjectsContent;
    labels: ProjectLabels;
  },
  t: Translator,
): Markup {
  const { content, labels } = deps;
  const names = new Map(
    deps.areas.flatMap((area) => area.technologies.map(({ id, name }) => [id, name] as const)),
  );

  const row = (project: Project): Markup =>
    html`<details
      id="${projectAnchor(project)}"
      class="project"
      data-kinds="${project.kinds.join(" ")}"
    >
      <summary>
        ${statusDisc(project.status)}
        <span class="project__name"
          ><b>${t(project.name)}</b
          ><span class="visually-hidden">, ${t(content.statuses[project.status])}. </span
          ><span>${t(project.summary)}</span></span
        >
        <span class="project__date">${project.date && t(project.date)}</span>
        <i class="project__mark" aria-hidden="true"></i>
      </summary>
      <div class="project__body">
        <dl>
          <div>
            <dt>${t(content.role)}</dt>
            <dd>${t(project.role)}</dd>
          </div>
          ${teamFact(project, content, t)}
        </dl>
        ${
          project.technologies.length > 0 &&
          html`<ul class="tags">
            ${project.technologies.map((id) => html`<li>${t(names.get(id) ?? id)}</li>`)}
          </ul>`
        }
        ${
          project.links.length > 0 &&
          html`<div class="row">
            ${project.links.map(({ kind, url }) =>
              kind === "site"
                ? buttonLink({ label: labels.visitSite, url }, t)
                : buttonLink({ label: labels.viewCode, url, icon: "github" }, t),
            )}
          </div>`
        }
      </div>
    </details>`;

  return html`<section class="solid" id="proyectos">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <div class="choices" role="group" aria-label="${t(content.title)}" data-filters>
        ${content.filters.map(
          ({ kind, label }) =>
            html`<button type="button" data-kind="${kind}" aria-pressed="${String(kind === "all")}">
              ${t(label)}
            </button>`,
        )}
      </div>
      <ul class="legend">
        ${(Object.keys(content.statuses) as ProjectStatus[]).map(
          (status) => html`<li>${statusDisc(status)}${t(content.statuses[status])}</li>`,
        )}
      </ul>
      <div>${deps.projects.filter(isListed).map(row)}</div>
    </div>
  </section>`;
}

/** Filtros de la lista, y enlaces de otras secciones que abren un proyecto. */
export function mountProjects(root: ParentNode, signal: AbortSignal): void {
  const section = find("#proyectos", root);
  const rows = findAll<HTMLDetailsElement>(".project", section);
  const buttons = findAll("[data-kind]", section);

  function filter(kind: string): void {
    buttons.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset["kind"] === kind)),
    );
    rows.forEach((row) => {
      row.hidden = kind !== "all" && !row.dataset["kinds"]?.split(" ").includes(kind);
    });
  }

  function openFrom(hash: string): void {
    const row = rows.find(({ id }) => hash === `#${id}`);
    if (!row) return;
    if (row.hidden) filter("all");
    row.open = true;
    row.scrollIntoView({ block: "start" });
  }

  buttons.forEach((button) =>
    button.addEventListener("click", () => filter(button.dataset["kind"] ?? "all")),
  );
  window.addEventListener("hashchange", () => openFrom(location.hash), { signal });
  // Tocar dos veces el mismo enlace no cambia la dirección, pero la persona espera volver a verlo.
  document.addEventListener(
    "click",
    (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#proyecto-"]');
      if (link && link.hash === location.hash) openFrom(link.hash);
    },
    { signal },
  );
  openFrom(location.hash);
}
