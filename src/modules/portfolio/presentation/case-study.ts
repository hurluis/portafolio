import type { Text, Translator } from "@/shared/kernel/language";
import { clipFigure, type Clip, type ClipLabels } from "@/shared/ui/clip";
import { buttonLink, pointList, type Point } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

export interface CaseStudy {
  /** Solo cuando no viene de una escena que ya lo presentó. */
  readonly heading?: { readonly title: Text; readonly lead: Text };
  readonly clip: Clip;
  readonly points: readonly Point[];
  readonly site?: string;
  readonly code?: string;
}

export interface CaseStudyLabels extends ClipLabels {
  readonly visitSite: Text;
  readonly viewCode: Text;
}

const links = ({ site, code }: CaseStudy, labels: CaseStudyLabels, t: Translator): Markup | null =>
  site || code
    ? html`<div class="row">
        ${site && buttonLink({ label: labels.visitSite, url: site }, t, "primary")}
        ${code && buttonLink({ label: labels.viewCode, url: code, icon: "github" }, t)}
      </div>`
    : null;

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
    ${
      study.heading &&
      html`<div class="wide case__heading">
        <h2>${t(study.heading.title)}</h2>
        <p class="lead">${t(study.heading.lead)}</p>
      </div>`
    }
    ${body}
  </section>`;
}
