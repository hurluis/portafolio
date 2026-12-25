import type { Text, Translator } from "@/shared/kernel/language";
import { find, findAll, observe } from "@/shared/ui/dom";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

/** Parte de la captura que se está revisando, en porcentaje de su ancho y su alto. */
export type Mark = readonly [left: number, top: number, width: number, height: number];

export interface Check {
  readonly id: string;
  readonly name: Text;
  /** Lo que se pregunta, en palabras de quien usa la página. */
  readonly question: Text;
  readonly text: Text;
  readonly marks: readonly Mark[];
  /** Las marcas van en orden: así se recorre la página. */
  readonly ordered?: boolean;
  /** Casos reales de las pruebas. */
  readonly cases: readonly Text[];
  readonly projectIds: readonly string[];
}

export interface ChecksContent {
  readonly title: Text;
  readonly lead: Text;
  readonly screen: {
    readonly image: string;
    readonly width: number;
    readonly height: number;
    readonly alt: Text;
  };
  readonly usedIn: Text;
  readonly checks: readonly Check[];
}

export interface CheckLabels {
  readonly play: Text;
  readonly pause: Text;
}

/** Enlace al proyecto donde se hizo la prueba. Lo arma quien conoce los proyectos. */
export type ProjectLink = (projectId: string) => Markup | null;

const area = ([left, top, width, height]: Mark): string =>
  `left: ${left}%; top: ${top}%; width: ${width}%; height: ${height}%`;

const inspection = ({ id, marks, ordered, cases }: Check, index: number, t: Translator): Markup =>
  html`<div class="inspection" data-inspection="${id}" ${index > 0 && html`hidden`}>
    <ul class="inspection__marks" aria-hidden="true">
      ${marks.map(
        (mark, i) =>
          html`<li style="${area(mark)}; --i: ${i}">${ordered && html`<b>${i + 1}</b>`}</li>`,
      )}
    </ul>
    <ul class="inspection__cases">
      ${cases.map((text, i) => html`<li style="--i: ${i}">${icon("check")}${t(text)}</li>`)}
    </ul>
  </div>`;

/** Una captura real que pasa de una revisión a otra. La lista avanza sola mientras se ve. */
export function checksSection(
  content: ChecksContent,
  deps: { readonly projectLink: ProjectLink; readonly labels: CheckLabels },
  t: Translator,
): Markup {
  const { screen, checks } = content;
  const row = (check: Check, index: number): Markup =>
    html`<details class="check" name="check" data-check="${check.id}" ${index === 0 && html`open`}>
      <summary>
        <b>${t(check.name)}</b><span>${t(check.question)}</span>
        <i class="check__timer" aria-hidden="true"></i>
      </summary>
      <p>${t(check.text)}</p>
      <p class="check__projects">${t(content.usedIn)} ${check.projectIds.map(deps.projectLink)}</p>
    </details>`;

  return html`<section class="solid">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <p class="lead">${t(content.lead)}</p>
      <div class="checks" data-stopped>
        <div class="checks__screen">
          <img
            src="${screen.image}"
            width="${screen.width}"
            height="${screen.height}"
            loading="lazy"
            alt="${t(screen.alt)}"
          />
          ${checks.map((check, index) => inspection(check, index, t))}
        </div>
        <div class="checks__list">
          <button type="button" class="text-button" data-play="${t(deps.labels.play)}" hidden>
            ${t(deps.labels.pause)}
          </button>
          ${checks.map(row)}
        </div>
      </div>
    </div>
  </section>`;
}

/**
 * El tiempo de cada revisión lo lleva la animación de su barra: al terminar, se abre la siguiente.
 * Escoger una con la mano detiene el avance hasta que la persona vuelva a la sección. Con menos
 * movimiento nunca empieza.
 */
export function mountChecks(root: ParentNode, still: boolean, signal: AbortSignal): void {
  const section = find(".checks", root);
  const rows = findAll<HTMLDetailsElement>(".check", section);
  const inspections = findAll("[data-inspection]", section);
  const button = find<HTMLButtonElement>("[data-play]", section);
  const play = button.dataset["play"] ?? "";
  const pause = button.textContent.trim();

  function stop(stopped: boolean): void {
    section.toggleAttribute("data-stopped", stopped);
    button.textContent = stopped ? play : pause;
    if (!stopped && !rows.some(({ open }) => open)) rows[0]?.toggleAttribute("open", true);
  }

  rows.forEach((row, index) => {
    row.addEventListener("toggle", () => {
      if (!row.open) return;
      for (const element of inspections)
        element.hidden = element.dataset["inspection"] !== row.dataset["check"];
    });
    find("summary", row).addEventListener("click", () => stop(true));
    find(".check__timer", row).addEventListener("animationend", () => {
      const next = rows[(index + 1) % rows.length];
      if (next) next.open = true;
    });
  });

  if (still) return;
  button.hidden = false;
  let paused = false;
  button.addEventListener("click", () => {
    paused = !section.hasAttribute("data-stopped");
    stop(paused);
  });
  stop(false);
  observe([section], { signal, threshold: [0, 0.35] }, ({ isIntersecting, intersectionRatio }) => {
    section.toggleAttribute("data-away", intersectionRatio < 0.35);
    if (!isIntersecting) stop(paused);
  });
}
