import type { Text, Translator } from "@/shared/kernel/language";
import { clipFigure, type Clip, type ClipLabels } from "@/shared/ui/clip";
import { buttonLink, pointList, type Point } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

export interface CaseStudy {
  readonly clip: Clip;
  readonly points: readonly Point[];
  readonly site: string;
  readonly code: string;
  readonly decisions?: {
    readonly title: Text;
    readonly items: readonly (Point & { readonly url: string })[];
  };
}

export interface CaseStudyLabels extends ClipLabels {
  readonly visitSite: Text;
  readonly viewCode: Text;
}

const links = (study: CaseStudy, labels: CaseStudyLabels, t: Translator): Markup =>
  html`<div class="row">
    ${buttonLink({ label: labels.visitSite, url: study.site }, t, "primary")}
    ${buttonLink({ label: labels.viewCode, url: study.code, icon: "github" }, t)}
  </div>`;

const decisionList = (
  { title, items }: NonNullable<CaseStudy["decisions"]>,
  t: Translator,
): Markup =>
  html`<div class="wide">
    <h3 class="subtitle">${t(title)}</h3>
    <ul class="decisions">
      ${items.map(
        (item) =>
          html`<li>
            <a href="${item.url}" target="_blank" rel="noopener">
              <h4>${t(item.title)}</h4>
              <p>${t(item.text)}</p>
            </a>
          </li>`,
      )}
    </ul>
  </div>`;

/** Lo que hay detrás de una escena: la grabación del sitio real, qué hice y cómo quedó. */
export function caseStudySection(
  study: CaseStudy,
  layout: "beside" | "stacked",
  labels: CaseStudyLabels,
  t: Translator,
): Markup {
  const clip = clipFigure(study.clip, labels, t);
  const points = pointList(study.points, t);
  const body =
    layout === "beside"
      ? html`<div class="wide case case--beside">
          ${clip}
          <div class="points">${points} ${links(study, labels, t)}</div>
        </div>`
      : html`<div class="wide case case--stacked">
          <div class="points">${points}</div>
          ${clip} ${links(study, labels, t)}
        </div>`;
  return html`<section class="solid">
    ${body} ${study.decisions && decisionList(study.decisions, t)}
  </section>`;
}
