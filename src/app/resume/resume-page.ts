import { sales } from "@/content/commerce";
import { contact } from "@/content/contact";
import { certificates } from "@/content/education";
import { projects } from "@/content/projects";
import { resume } from "@/content/resume";
import { site } from "@/content/site";
import { type Project } from "@/modules/portfolio";
import { translatorFor, type Language, type Translator } from "@/shared/kernel/language";
import { factList } from "@/shared/ui/elements";
import { html, type Fragment, type Markup } from "@/shared/ui/html";

type Entry = (typeof resume.sections)[number]["entries"][number];

const address = (url: string): string => url.replace(/^https:\/\/(www\.)?/, "");
const link = (url: string): Markup => html`<a href="${url}">${address(url)}</a>`;

/** Lo que va entre ** se imprime en negrilla: es lo que se alcanza a leer en unos segundos. */
const emphasis = (text: string): readonly Fragment[] =>
  text.split("**").map((part, i) => (i % 2 ? html`<strong>${part}</strong>` : part));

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

function projectItem(project: Project, entry: Entry, t: Translator): Markup {
  const [first] = project.links;
  const name = t(project.name);

  return html`<article>
    <h3>${t(entry.role)} | ${first ? html`<a href="${first.url}">${name}</a>` : name}</h3>
    <time>${project.date && t(project.date)}</time>
    <p>${emphasis(t(entry.text))}</p>
    ${project.id === "shopify" && ordersChart(t)}
    ${"stack" in entry && html`<p class="stack">${t(entry.stack)}</p>`}
  </article>`;
}

/** Una hoja carta. `build/resume.ts` la imprime en PDF, con texto que se puede seleccionar. */
export function renderResume(language: Language): string {
  const t = translatorFor(language);

  return html`<header>
      <div>
        <h1>${site.name}</h1>
        <p>${t(resume.headline)}</p>
        <address>
          <a href="mailto:${contact.email}">${contact.email}</a>
          ${site.url && link(site.url)} ${link(contact.linkedin)} ${link(contact.github)}
          <span>${t(resume.place)}</span>
        </address>
      </div>
      <svg viewBox="0 8 70 72" role="img" aria-label="${t(site.portraitAlt)}"></svg>
    </header>
    <main>
      <section>
        <p class="lead">${emphasis(t(resume.lead))}</p>
        ${resume.sections.map(
          ({ title, entries }) =>
            html`<h2>${t(title)}</h2>
              ${entries.map((entry) =>
                projects
                  .filter(({ id }) => id === entry.projectId)
                  .map((project) => projectItem(project, entry, t)),
              )}`,
        )}
      </section>
      <aside>
        <dl>
          ${factList(resume.facts, t)}
          <div>
            <dt>${t(resume.certificates)}</dt>
            ${certificates.map(({ name }) => html`<dd>${name}</dd>`)}
          </div>
        </dl>
        <h2>${t(resume.skillsTitle)}</h2>
        <dl>${factList(resume.skills, t)}</dl>
      </aside>
    </main>`.toString();
}
