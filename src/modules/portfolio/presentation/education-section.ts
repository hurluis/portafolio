import type { Text, Translator } from "@/shared/kernel/language";
import { factList, type Fact } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import type { Course } from "../domain/course";
import { projectHref, type Project } from "../domain/project";

export interface EducationContent {
  readonly title: Text;
  readonly lead: Text;
  readonly facts: readonly Fact[];
}

export function educationSection(
  deps: {
    courses: readonly Course[];
    projects: readonly Project[];
    content: EducationContent;
  },
  t: Translator,
): Markup {
  const { courses, projects, content } = deps;
  const outcomes = ({ projectIds }: Course) =>
    projects
      .filter(({ id }) => projectIds.includes(id))
      .map((project) => html`<li><a href="${projectHref(project)}">${t(project.name)}</a></li>`);

  return html`<section class="solid" id="formacion">
    <div class="wide">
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
      <dl class="facts facts--inline">${factList(content.facts, t)}</dl>
    </div>
  </section>`;
}
