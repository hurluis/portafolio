import type { Text, Translator } from "@/shared/kernel/language";
import { find, findAll } from "@/shared/ui/dom";
import { buttonLink, icon, type ActionLink } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import {
  projectAnchor,
  type Project,
  type ProjectKind,
  type ProjectLink,
  type ProjectStatus,
} from "../domain/project";
import type { TechnologyArea } from "../domain/technology";

export interface ProjectsContent {
  readonly title: Text;
  readonly lead: Text;
  readonly statuses: Readonly<Record<ProjectStatus, Text>>;
  readonly filters: readonly { readonly kind: ProjectKind | "all"; readonly label: Text }[];
  /** Va después de cuántos quedan plegados. */
  readonly more: Text;
  readonly role: Text;
  readonly team: Text;
  readonly solo: Text;
}

export interface ProjectLabels {
  readonly visitSite: Text;
  readonly viewCode: Text;
  readonly viewDiagram: Text;
}

/** Los que se ven sin pedirlos. Los demás quedan plegados debajo. */
const IN_SIGHT = 8;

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
    /** Lo que otro módulo agrega a un proyecto, por ejemplo su plano. */
    extras(projectId: string): readonly Markup[];
  },
  t: Translator,
): Markup {
  const { projects, areas, content, labels } = deps;
  const technologies = new Map(
    areas.flatMap((area) => area.technologies.map((technology) => [technology.id, technology])),
  );

  const tag = (id: string): Markup | null => {
    const technology = technologies.get(id);
    return technology ? html`<li>${icon(technology.icon)}${t(technology.name)}</li>` : null;
  };

  const linkStyles: Record<ProjectLink["kind"], Omit<ActionLink, "url">> = {
    site: { label: labels.visitSite },
    code: { label: labels.viewCode, icon: "github" },
    diagram: { label: labels.viewDiagram },
  };

  const row = (project: Project): Markup =>
    html`<details
      id="${projectAnchor(project)}"
      class="project"
      data-project="${project.id}"
      data-kinds="${project.kinds.join(" ")}"
    >
      <summary>
        ${statusDisc(project.status)}
        ${
          project.image &&
          html`<img
            class="project__shot"
            src="${project.image}"
            alt=""
            width="1120"
            height="700"
            loading="lazy"
          />`
        }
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
            ${project.technologies.map(tag)}
          </ul>`
        }
        ${deps.extras(project.id)}
        ${
          project.links.length > 0 &&
          html`<div class="row">
            ${project.links.map(({ kind, url }) => buttonLink({ ...linkStyles[kind], url }, t))}
          </div>`
        }
      </div>
    </details>`;

  return html`<section class="solid" id="proyectos">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <p class="lead">${t(content.lead)}</p>
      <div class="work">
        <div class="choices" role="group" aria-label="${t(content.title)}" data-filters>
          ${content.filters.map(
            ({ kind, label }) =>
              html`<button
                type="button"
                data-kind="${kind}"
                aria-pressed="${String(kind === "all")}"
              >
                ${t(label)}
              </button>`,
          )}
        </div>
        <ul class="legend">
          ${(Object.keys(content.statuses) as ProjectStatus[]).map(
            (status) => html`<li>${statusDisc(status)}${t(content.statuses[status])}</li>`,
          )}
        </ul>
        <div>
          ${projects.slice(0, IN_SIGHT).map(row)}
          <details class="more">
            <summary>
              ${projects.length - IN_SIGHT} ${t(content.more)}
              <i class="project__mark" aria-hidden="true"></i>
            </summary>
            ${projects.slice(IN_SIGHT).map(row)}
          </details>
        </div>
      </div>
    </div>
  </section>`;
}

/** Filtros, y enlaces de otras secciones que abren un proyecto o su plano. */
export function mountProjects(root: ParentNode, signal: AbortSignal): void {
  const section = find("#proyectos", root);
  const rows = findAll<HTMLDetailsElement>(".project", section);
  const more = find<HTMLDetailsElement>(".more", section);
  const buttons = findAll("[data-kind]", section);

  function filter(kind: string): void {
    buttons.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset["kind"] === kind)),
    );
    rows.forEach((row) => {
      row.hidden = kind !== "all" && !row.dataset["kinds"]?.split(" ").includes(kind);
    });
    // Un filtro busca en todos, también en los plegados.
    more.open = kind !== "all";
    find("summary", more).hidden = kind !== "all";
  }

  function openFrom(hash: string): void {
    const target: HTMLDetailsElement | undefined = findAll<HTMLDetailsElement>(
      "details[id]",
      section,
    ).find(({ id }) => hash === `#${id}`);
    if (!target) return;
    const row = target.closest<HTMLElement>(".project");
    if (row?.hidden) filter("all");
    for (
      let fold: HTMLDetailsElement | null = target;
      fold;
      fold = fold.parentElement?.closest("details") ?? null
    )
      fold.open = true;
    target.scrollIntoView({ block: "start" });
  }

  buttons.forEach((button) =>
    button.addEventListener("click", () => filter(button.dataset["kind"] ?? "all")),
  );
  window.addEventListener("hashchange", () => openFrom(location.hash), { signal });
  // Tocar dos veces el mismo enlace no cambia la dirección, pero la persona espera volver a verlo.
  document.addEventListener(
    "click",
    (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (link && link.hash === location.hash) openFrom(link.hash);
    },
    { signal },
  );
  openFrom(location.hash);
}
