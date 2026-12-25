import type { Translator, Text } from "@/shared/kernel/language";
import { buttonLink, type ActionLink } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import type { CaptionRange, SceneName } from "../domain/scene";

export interface SceneCaption extends CaptionRange {
  readonly title: Text;
  readonly text: Text;
  readonly link?: ActionLink;
}

/** Texto que aparece y se va según el avance del recorrido. */
export const caption = ({ from, to }: CaptionRange, body: Markup, className = ""): Markup =>
  html`<div class="caption ${className}" data-from="${from}" data-to="${to}">${body}</div>`;

/** Textos seguidos de una escena. El primero lleva el título de la sección. */
export const captionList = (captions: readonly SceneCaption[], t: Translator): readonly Markup[] =>
  captions.map(({ title, text, link, ...range }, index) =>
    caption(
      range,
      html`${index === 0 ? html`<h2>${t(title)}</h2>` : html`<h3>${t(title)}</h3>`}
        <p>${t(text)}</p>
        ${link && buttonLink(link, t)}`,
    ),
  );

/** Panel que no se mueve mientras la escena está a la vista. */
export const fixedPanel = (body: Markup, className = ""): Markup =>
  html`<div class="caption caption--fixed ${className}" data-panel>${body}</div>`;

export interface SceneSectionOptions {
  readonly scene: SceneName;
  readonly id?: string;
  /** Largo del recorrido, en pantallas. */
  readonly screens: number;
  readonly closing?: boolean;
  readonly align?: "bottom" | "middle";
  /** Imagen que ocupa el lugar de la escena sin 3D o mientras llega. */
  readonly poster: { readonly src: string; readonly alt: string };
}

/** Sección con una escena 3D detrás. Sin 3D se lee igual, con su imagen y sus textos de corrido. */
export function sceneSection(
  options: SceneSectionOptions,
  content: Markup | readonly Markup[],
): Markup {
  const { scene, id, screens, closing = false, align = "bottom", poster } = options;
  return html`<section
    class="scene"
    ${id && html`id="${id}"`}
    data-scene="${scene}"
    data-align="${align}"
    ${closing && html`data-closing`}
    style="--screens: ${screens}"
  >
    <div class="scene__view">
      <img class="scene__poster" src="${poster.src}" alt="${poster.alt}" loading="lazy" />
      ${content}
    </div>
  </section>`;
}
