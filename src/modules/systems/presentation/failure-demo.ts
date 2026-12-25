import { translate, type Language, type Text, type Translator } from "@/shared/kernel/language";
import { find, findAll } from "@/shared/ui/dom";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import {
  countWorking,
  healthySystem,
  outcomeOf,
  togglePart,
  type SystemKind,
  type SystemOutcome,
  type SystemState,
} from "../domain/failure";

export interface SystemContent {
  readonly name: Text;
  readonly parts: readonly Text[];
  /** `{part}` es la parte dañada y `{count}`, cuántas van. */
  readonly outcomes: Readonly<Partial<Record<SystemOutcome, Text>>>;
}

export interface FailureDemoContent {
  readonly title: Text;
  readonly lead: Text;
  readonly chooseCase: Text;
  readonly breakPart: Text;
  readonly working: Text;
  readonly repair: Text;
  readonly systems: Readonly<Record<SystemKind, SystemContent>>;
}

const KINDS: readonly SystemKind[] = ["monolith", "services"];

const fill = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (whole, key: string) => String(values[key] ?? whole));

function describe(state: SystemState, content: FailureDemoContent, t: Translator) {
  const { parts, outcomes } = content.systems[state.kind];
  const broken = parts[state.broken[0] ?? -1];
  return {
    outcome: fill(t(outcomes[outcomeOf(state)] ?? ""), {
      part: broken === undefined ? "" : t(broken),
      count: state.broken.length,
    }),
    working: fill(t(content.working), {
      working: countWorking(state, parts.length),
      total: parts.length,
    }),
  };
}

/** Panel que acompaña a la escena: escoger un caso, dañar una parte y leer qué pasó. */
export function failureDemoPanel(content: FailureDemoContent, t: Translator): Markup {
  const initial = describe(healthySystem("monolith"), content, t);
  const parts = (kind: SystemKind) =>
    html`<div class="choices choices--small choices--scroll" data-parts="${kind}">
      ${content.systems[kind].parts.map(
        (part, index) =>
          html`<button type="button" data-part="${index}" aria-pressed="false">${t(part)}</button>`,
      )}
    </div>`;

  return html`<div class="demo">
    <h2>${t(content.title)}</h2>
    <p>${t(content.lead)}</p>
    <div class="switch" role="group" aria-label="${t(content.chooseCase)}">
      ${KINDS.map(
        (kind) =>
          html`<button
            type="button"
            data-kind="${kind}"
            aria-pressed="${String(kind === "monolith")}"
          >
            ${t(content.systems[kind].name)}
          </button>`,
      )}
    </div>
    <div class="demo__result" aria-live="polite">
      <p class="demo__count" data-working>${initial.working}</p>
      <p data-outcome>${initial.outcome}</p>
    </div>
    <div class="demo__break" role="group" aria-labelledby="break-part">
      <p class="note" id="break-part">${t(content.breakPart)}</p>
      ${KINDS.map(parts)}
      <button type="button" class="text-button" data-repair disabled>
        ${icon("repair")}${t(content.repair)}
      </button>
    </div>
  </div>`;
}

export interface FailureDemo {
  /** La persona tocó una pieza en la escena. */
  togglePart(part: number): void;
  state(): SystemState;
}

export function mountFailureDemo(
  root: ParentNode,
  deps: {
    content: FailureDemoContent;
    language: Language;
    initial: SystemState | null;
    onChange(state: SystemState): void;
  },
): FailureDemo {
  const { content, language } = deps;
  const panel = find(".demo", root);
  const kinds = findAll("[data-kind]", panel);
  const groups = findAll("[data-parts]", panel);
  const repair = find<HTMLButtonElement>("[data-repair]", panel);
  let state = deps.initial ?? healthySystem("monolith");

  function paint(): void {
    const { outcome, working } = describe(state, content, (text) => translate(text, language));
    find("[data-outcome]", panel).textContent = outcome;
    find("[data-working]", panel).textContent = working;
    panel.dataset["outcome"] = outcomeOf(state);
    repair.disabled = state.broken.length === 0;
    kinds.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset["kind"] === state.kind)),
    );
    groups.forEach((group) => {
      group.hidden = group.dataset["parts"] !== state.kind;
      findAll("[data-part]", group).forEach((button, index) =>
        button.setAttribute("aria-pressed", String(state.broken.includes(index))),
      );
    });
  }

  function change(next: SystemState): void {
    state = next;
    paint();
    deps.onChange(state);
  }

  kinds.forEach((button) =>
    button.addEventListener("click", () =>
      change(healthySystem(button.dataset["kind"] as SystemKind)),
    ),
  );
  findAll("[data-part]", panel).forEach((button) =>
    button.addEventListener("click", () =>
      change(togglePart(state, Number(button.dataset["part"]))),
    ),
  );
  repair.addEventListener("click", () => change(healthySystem(state.kind)));
  change(state);

  return { togglePart: (part) => change(togglePart(state, part)), state: () => state };
}
