import type { Text, Translator } from "@/shared/kernel/language";
import { buttonLink } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import type { Certificate } from "../domain/certificate";
import type { Course } from "../domain/course";
import { projectHref, type Project } from "../domain/project";

/** Una nota y a qué corresponde. */
export interface Grade {
  readonly value: Text;
  readonly name: Text;
}

export interface EducationContent {
  readonly title: Text;
  readonly lead: Text;
  readonly grades: readonly Grade[];
  readonly certificates: { readonly title: Text; readonly lead: Text };
}

/** El PDF y la imagen de su primera página, en los dos idiomas. */
export interface ResumeSheet {
  readonly title: Text;
  readonly open: Text;
  readonly file: Text;
  readonly preview: Text;
  readonly pageAlt: Text;
}

export function educationSection(
  deps: {
    courses: readonly Course[];
    certificates: readonly Certificate[];
    projects: readonly Project[];
    content: EducationContent;
    resume: ResumeSheet;
  },
  t: Translator,
): Markup {
  const { courses, certificates, projects, content, resume } = deps;
  const outcomes = ({ projectIds }: Course) =>
    projects
      .filter(({ id }) => projectIds.includes(id))
      .map((project) => html`<li><a href="${projectHref(project)}">${t(project.name)}</a></li>`);

  return html`<section class="solid" id="formacion">
    <div class="wide studies">
      <div>
        <h2>${t(content.title)}</h2>
        <p class="lead">${t(content.lead)}</p>
        <ul class="courses">
          ${courses.map(
            (course) =>
              html`<li>
                <h3>${t(course.name)}</h3>
                <ul>
                  ${outcomes(course)}
                </ul>
              </li>`,
          )}
        </ul>
        <dl class="grades">
          ${content.grades.map(
            ({ value, name }) =>
              html`<div>
                <dt>${t(name)}</dt>
                <dd>${t(value)}</dd>
              </div>`,
          )}
        </dl>
      </div>
      <div class="resume" id="hoja-de-vida">
        <h3 class="visually-hidden">${t(resume.title)}</h3>
        <a class="resume__sheet" href="${t(resume.file)}" target="_blank" rel="noopener">
          <img
            src="${t(resume.preview)}"
            width="1020"
            height="1320"
            loading="lazy"
            alt="${t(resume.pageAlt)}"
          />
        </a>
        ${buttonLink({ label: resume.open, url: t(resume.file), icon: "file" }, t, "primary")}
      </div>
    </div>
    <div class="wide certificates" id="certificados">
      <h3>${t(content.certificates.title)}</h3>
      <p class="lead">${t(content.certificates.lead)}</p>
      <ul>
        ${certificates.map(
          ({ name, learned, date, file, preview }) =>
            html`<li>
              <a href="${file}" target="_blank" rel="noopener">
                <img src="${preview}" width="959" height="698" loading="lazy" alt="" />
                <h4>${name}</h4>
              </a>
              <p>${t(learned)}</p>
              <time>${t(date)}</time>
            </li>`,
        )}
      </ul>
    </div>
  </section>`;
}
