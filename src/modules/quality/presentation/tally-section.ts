import type { Text, Translator } from "@/shared/kernel/language";
import { find, findAll } from "@/shared/ui/dom";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { boardSize, tilesPath } from "../domain/tiles";

export interface TestKind {
  readonly id: string;
  readonly count: number;
  readonly name: Text;
  readonly tool: Text;
  readonly text: Text;
  /** Casos reales, dichos en palabras sencillas. */
  readonly cases: readonly Text[];
  /** Un archivo con estas pruebas. */
  readonly code?: string;
}

export interface TallyContent {
  readonly title: Text;
  readonly lead: Text;
  /** Las que suman el total: cada una es una ficha. */
  readonly counted: readonly TestKind[];
  /** Trabajo que no corre como prueba automática y no entra en la suma. */
  readonly alsoTitle: Text;
  readonly also: readonly TestKind[];
  readonly viewCode: Text;
}

const ROWS = 17;

/** Todas las pruebas de un proyecto, una ficha por cada una. Abrir un tipo enciende las suyas. */
export function tallySection(content: TallyContent, t: Translator): Markup {
  const { counted, also } = content;
  const total = counted.reduce((sum, { count }) => sum + count, 0);
  const { width, height } = boardSize(total, ROWS);

  let start = 0;
  const groups = counted.map(({ id, count }, index) => {
    const path = tilesPath(start, count, ROWS);
    start += count;
    return html`<path data-tiles="${id}" d="${path}" ${index === 0 && html`data-lit`} />`;
  });

  const row = (kind: TestKind, open: boolean): Markup =>
    html`<details name="tally" data-kind-of-test="${kind.id}" ${open && html`open`}>
      <summary>
        <data value="${kind.count}">${kind.count}</data><b>${t(kind.name)}</b
        ><span>${t(kind.tool)}</span>
      </summary>
      <div class="tally__open">
        <p>${t(kind.text)}</p>
        <ul>
          ${kind.cases.map((text) => html`<li>${icon("check")}${t(text)}</li>`)}
        </ul>
        ${
          kind.code &&
          html`<a href="${kind.code}" target="_blank" rel="noopener"
            >${t(content.viewCode)}<span class="visually-hidden">: ${t(kind.name)}</span></a
          >`
        }
      </div>
    </details>`;

  return html`<section class="solid" id="tipos-de-prueba">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <p class="lead">${t(content.lead)}</p>
      <div class="tally">
        <svg
          class="tally__tiles"
          viewBox="0 0 ${width} ${height}"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          ${groups}
        </svg>
        <div>
          ${counted.map((kind, index) => row(kind, index === 0))}
          <h3>${t(content.alsoTitle)}</h3>
          ${also.map((kind) => row(kind, false))}
        </div>
      </div>
    </div>
  </section>`;
}

export function mountTally(root: ParentNode): void {
  const tally = find(".tally", root);
  const groups = findAll<SVGPathElement>("[data-tiles]", tally);
  for (const row of findAll<HTMLDetailsElement>("details", tally)) {
    const tiles = groups.find((group) => group.dataset["tiles"] === row.dataset["kindOfTest"]);
    row.addEventListener("toggle", () => tiles?.toggleAttribute("data-lit", row.open));
  }
}
