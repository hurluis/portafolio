import type { Text, Translator } from "@/shared/kernel/language";
import { find } from "@/shared/ui/dom";
import { html, type Markup } from "@/shared/ui/html";
import { mountTabs } from "@/shared/ui/tabs";

export interface Blueprint {
  readonly name: Text;
  readonly summary: Text;
  /** De arriba hacia abajo: cada nivel depende del siguiente. */
  readonly levels: readonly { readonly name: Text; readonly parts: readonly Text[] }[];
}

export interface BlueprintsContent {
  readonly title: Text;
  readonly lead: Text;
  readonly items: readonly Blueprint[];
}

export function blueprintsSection(content: BlueprintsContent, t: Translator): Markup {
  const panel = ({ summary, levels }: Blueprint, index: number) =>
    html`<div
      class="blueprint"
      role="tabpanel"
      id="blueprint-${index}"
      aria-labelledby="blueprint-tab-${index}"
      ${index > 0 && html`hidden`}
    >
      <p>${t(summary)}</p>
      ${levels.map(
        ({ name, parts }, level) =>
          html`<div class="level" style="--i: ${level}">
            <h4>${t(name)}</h4>
            <ul>
              ${parts.map((part) => html`<li>${t(part)}</li>`)}
            </ul>
          </div>`,
      )}
    </div>`;

  return html`<section class="solid">
    <div class="wide blueprints">
      <h3 class="subtitle" id="blueprints">${t(content.title)}</h3>
      <p class="lead">${t(content.lead)}</p>
      <div class="choices" role="tablist" aria-labelledby="blueprints">
        ${content.items.map(
          ({ name }, index) =>
            html`<button
              type="button"
              role="tab"
              id="blueprint-tab-${index}"
              aria-controls="blueprint-${index}"
              aria-selected="${String(index === 0)}"
              tabindex="${index === 0 ? 0 : -1}"
            >
              ${t(name)}
            </button>`,
        )}
      </div>
      ${content.items.map(panel)}
    </div>
  </section>`;
}

export const mountBlueprints = (root: ParentNode): void =>
  mountTabs(find(".blueprints [role=tablist]", root));
