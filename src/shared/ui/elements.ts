import type { Translator, Text } from "../kernel/language";
import { html, type Markup } from "./html";

/** Un dibujo del juego de iconos que `build/icon-sprite.ts` deja dentro de la página. */
export const icon = (id: string): Markup =>
  html`<svg class="icon" aria-hidden="true"><use href="#icon-${id}"></use></svg>`;

export interface ActionLink {
  readonly label: Text;
  readonly url: string;
  readonly icon?: string;
}

/** Enlace con forma de botón. Los que salen de la página abren otra pestaña. */
export function buttonLink(
  link: ActionLink,
  t: Translator,
  variant: "primary" | "plain" = "plain",
): Markup {
  return html`<a
    class="button${variant === "primary" && " button--primary"}"
    href="${link.url}"
    ${!link.url.startsWith("#") && html`target="_blank" rel="noopener"`}
    >${link.icon && icon(link.icon)}${t(link.label)}</a
  >`;
}

/** Título con su explicación: la forma más repetida de la página. */
export interface Point {
  readonly title: Text;
  readonly text: Text;
}

export const pointList = (points: readonly Point[], t: Translator): readonly Markup[] =>
  points.map(
    ({ title, text }) =>
      html`<div>
        <h3>${t(title)}</h3>
        <p>${t(text)}</p>
      </div>`,
  );

export interface Fact {
  readonly label: Text;
  readonly value: Text;
}

export const factList = (facts: readonly Fact[], t: Translator): readonly Markup[] =>
  facts.map(
    ({ label, value }) =>
      html`<div>
        <dt>${t(label)}</dt>
        <dd>${t(value)}</dd>
      </div>`,
  );
