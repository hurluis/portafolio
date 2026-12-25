import type { Text, Translator } from "@/shared/kernel/language";
import { html, type Markup } from "@/shared/ui/html";

/** Una pieza: qué hace, en palabras corrientes, y su nombre técnico cuando hace falta. */
export type BlueprintPart = Text | { readonly does: Text; readonly term: Text };

export interface Blueprint {
  readonly id: string;
  readonly name: Text;
  readonly summary: Text;
  /** Lo mismo, dicho para quien sabe de software. */
  readonly technicalNote: Text;
  /** De arriba hacia abajo: cada nivel depende del siguiente. */
  readonly levels: readonly { readonly name: Text; readonly parts: readonly BlueprintPart[] }[];
}

const partItem = (part: BlueprintPart, t: Translator): Markup =>
  typeof part === "object" && "does" in part
    ? html`<li>${t(part.does)} <small>${t(part.term)}</small></li>`
    : html`<li>${t(part)}</li>`;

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
            ${parts.map((part) => partItem(part, t))}
          </ul>
        </div>`,
    )}
    <p class="blueprint__note">${t(blueprint.technicalNote)}</p>
  </details>`;
