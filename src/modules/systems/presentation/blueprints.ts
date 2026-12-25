import type { Text, Translator } from "@/shared/kernel/language";
import { html, type Markup } from "@/shared/ui/html";

export interface Blueprint {
  readonly id: string;
  readonly name: Text;
  readonly summary: Text;
  /** De arriba hacia abajo: cada nivel depende del siguiente. */
  readonly levels: readonly { readonly name: Text; readonly parts: readonly Text[] }[];
}

/** El plano de un sistema, cerrado hasta que alguien lo pida. */
export const blueprintDetails = (blueprint: Blueprint, t: Translator): Markup =>
  html`<details class="blueprint" id="${blueprint.id}">
    <summary>${t(blueprint.name)}</summary>
    <p>${t(blueprint.summary)}</p>
    ${blueprint.levels.map(
      ({ name, parts }, level) =>
        html`<div class="level" style="--i: ${level}">
          <h4>${t(name)}</h4>
          <ul>
            ${parts.map((part) => html`<li>${t(part)}</li>`)}
          </ul>
        </div>`,
    )}
  </details>`;
