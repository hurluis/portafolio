import type { Text, Translator } from "@/shared/kernel/language";
import { html, type Markup } from "@/shared/ui/html";

import { route, type Area } from "../domain/route";

/** `frame` encierra a otras piezas, `focus` es de lo que trata el dibujo y `outside` es de otros. */
export type PieceKind = "frame" | "person" | "focus" | "part" | "outside";

export interface Piece {
  readonly id: string;
  readonly kind: PieceKind;
  readonly at: Area;
  readonly name: Text;
  readonly detail?: Text;
}

export interface Drawing {
  readonly id: string;
  readonly name: Text;
  /** Lo que contesta, en palabras de quien no sabe de software. */
  readonly question: Text;
  readonly text: Text;
  /** Las decisiones que se ven en el dibujo. */
  readonly decisions: readonly Text[];
  readonly technicalNote: Text;
  /** Todos miden `DRAWING_WIDTH` de ancho. */
  readonly height: number;
  readonly pieces: readonly Piece[];
  readonly arrows: readonly (readonly [from: string, to: string])[];
}

export interface DrawingsContent {
  readonly title: Text;
  readonly lead: Text;
  readonly legend: Text;
  readonly drawings: readonly Drawing[];
}

export const DRAWING_WIDTH = 1000;

const percent = (size: number, total: number): string => `${((size / total) * 100).toFixed(3)}%`;

function pieceItem({ kind, at, name, detail }: Piece, height: number, t: Translator): Markup {
  const [left, top, width, tall] = at;
  const place = [
    `left: ${percent(left, DRAWING_WIDTH)}`,
    `top: ${percent(top, height)}`,
    `width: ${percent(width, DRAWING_WIDTH)}`,
    `height: ${percent(tall, height)}`,
    `--i: ${(top / 100).toFixed(1)}`,
  ];
  return html`<li class="piece piece--${kind}" style="${place.join("; ")}">
    <b>${t(name)}</b> ${detail && html`<span>${t(detail)}</span>`}
  </li>`;
}

/** Las piezas son texto de verdad; las líneas van aparte, debajo. */
function drawingFigure({ id, height, pieces, arrows }: Drawing, t: Translator): Markup {
  const areas = new Map(pieces.map((piece) => [piece.id, piece.at]));
  const areaOf = (pieceId: string): Area => {
    const area = areas.get(pieceId);
    if (!area) throw new Error(`El dibujo "${id}" no tiene la pieza "${pieceId}"`);
    return area;
  };
  const tip = `${id}-tip`;
  return html`<div class="drawing" style="aspect-ratio: ${DRAWING_WIDTH} / ${height}">
    <svg viewBox="0 0 ${DRAWING_WIDTH} ${height}" aria-hidden="true">
      <marker
        id="${tip}"
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="14"
        markerHeight="14"
        markerUnits="userSpaceOnUse"
        orient="auto"
      >
        <path d="M0 0 10 5 0 10z" />
      </marker>
      ${arrows.map(([from, to]) => {
        const start = areaOf(from);
        const line = route(start, areaOf(to));
        return html`<path d="${line}" marker-end="url(#${tip})" />
          <path
            class="drawing__pulse"
            style="--i: ${(start[1] / 100).toFixed(1)}"
            d="${line}"
            pathLength="1"
          />`;
      })}
    </svg>
    <ul>
      ${pieces.map((piece) => pieceItem(piece, height, t))}
    </ul>
  </div>`;
}

/** Los dibujos de un sistema, de afuera hacia adentro. Se abre uno a la vez. */
export const drawingsSection = (content: DrawingsContent, t: Translator): Markup =>
  html`<section class="solid" id="planos">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <p class="lead">${t(content.lead)}</p>
      <div class="drawings" data-reveal>
        ${content.drawings.map(
          (drawing, index) =>
            html`<details name="drawing" id="${drawing.id}" ${index === 0 && html`open`}>
              <summary><b>${t(drawing.name)}</b><span>${t(drawing.question)}</span></summary>
              <div class="drawings__open">
                <div>
                  <p>${t(drawing.text)}</p>
                  <ul class="drawings__decisions">
                    ${drawing.decisions.map((decision) => html`<li>${t(decision)}</li>`)}
                  </ul>
                  <p class="note">${t(drawing.technicalNote)}</p>
                </div>
                <figure>
                  ${drawingFigure(drawing, t)}
                  <figcaption>${t(content.legend)}</figcaption>
                </figure>
              </div>
            </details>`,
        )}
      </div>
    </div>
  </section>`;
