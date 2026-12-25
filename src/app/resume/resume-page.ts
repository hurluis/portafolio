import { sales } from "@/content/commerce";
import { contact } from "@/content/contact";
import { certificates } from "@/content/education";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { resume } from "@/content/resume";
import { site } from "@/content/site";
import { technologyAreas } from "@/content/technologies";
import { type Project } from "@/modules/portfolio";
import { translatorFor, type Language, type Text, type Translator } from "@/shared/kernel/language";
import { factList } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

const address = (url: string): string => url.replace(/^https:\/\/(www\.)?/, "");
const link = (url: string): Markup => html`<a href="${url}">${address(url)}</a>`;

/** Cada punto es un pedido, apilado en la hora en que entró. */
const ordersChart = (t: Translator): Markup =>
  html`<figure class="orders">
    <div aria-hidden="true">
      ${sales.ordersPerHour.map(
        (orders) => html`<span>${Array.from({ length: orders }, () => html`<i></i>`)}</span>`,
      )}
    </div>
    <figcaption>${t(resume.orders)}</figcaption>
  </figure>`;

function projectItem(project: Project, text: Text, t: Translator): Markup {
  const names = technologyAreas
    .flatMap(({ technologies }) => technologies)
    .filter(({ id }) => project.technologies.includes(id))
    .map(({ name }) => t(name));
  const [first] = project.links;
  const name = t(project.name);

  return html`<article>
    <h3>${first ? html`<a href="${first.url}">${name}</a>` : name}</h3>
    <time>${project.date && t(project.date)}</time>
    <p>${t(text)}</p>
    ${project.id === "shopify" && ordersChart(t)}
    <p class="stack">${names.join(", ")}</p>
  </article>`;
}

/** Las de seguridad ya se leen en los certificados. */
const listedAreas = technologyAreas.filter(({ id }) => id !== "security");

/** Una hoja carta. `build/resume.ts` la imprime en PDF, con texto que se puede seleccionar. */
export function renderResume(language: Language): string {
  const t = translatorFor(language);
  const [, goal, place, ...studies] = profile.facts;
  const personal = [goal, ...studies].filter((fact) => fact !== undefined);

  return html`<header>
      <div>
        <h1>${site.name}</h1>
        <p>${t(resume.headline)}</p>
        <address>
          <a href="mailto:${contact.email}">${contact.email}</a>
          ${site.url && link(site.url)} ${link(contact.linkedin)} ${link(contact.github)}
          <span>${place && t(place.value)}</span>
        </address>
      </div>
      <svg viewBox="0 8 70 72" role="img" aria-label="${t(site.portraitAlt)}"></svg>
    </header>
    <main>
      <section>
        <p class="lead">${t(profile.lead)}</p>
        <h2>${t(resume.work)}</h2>
        ${resume.entries.map(({ projectId, text }) =>
          projects
            .filter(({ id }) => id === projectId)
            .map((project) => projectItem(project, text, t)),
        )}
      </section>
      <aside>
        <dl>
          ${factList(personal, t)}
          <div>
            <dt>${t(resume.certificates)}</dt>
            ${certificates.map(({ name }) => html`<dd>${name}</dd>`)}
          </div>
        </dl>
        <h2>${t(resume.technologies)}</h2>
        <dl>
          ${listedAreas.map(
            ({ name, technologies }) =>
              html`<div>
                <dt>${t(name)}</dt>
                <dd>${technologies.map((technology) => t(technology.name)).join(", ")}</dd>
              </div>`,
          )}
        </dl>
      </aside>
    </main>`.toString();
}
