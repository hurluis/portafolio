import type { Text, Translator } from "@/shared/kernel/language";
import { buttonLink, icon, pointList, type Point } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { formatTime, type Chapter } from "../domain/chapters";

export interface ShowcaseContent {
  readonly title: Text;
  readonly lead: Text;
  readonly video: string;
  /** Resumen corto y sin sonido que se repite hasta que la persona pide el video. */
  readonly teaser: string;
  readonly poster: string;
  readonly width: number;
  readonly height: number;
  readonly duration: number;
  readonly description: Text;
  readonly play: Text;
  readonly chaptersLabel: Text;
  readonly chapters: readonly Chapter[];
  readonly points: readonly Point[];
  readonly code: string;
  readonly credits: Text;
}

export function showcaseSection(
  content: ShowcaseContent,
  labels: { readonly viewCode: Text },
  t: Translator,
): Markup {
  const { width, height, poster } = content;
  return html`<section class="solid showcase" id="landingforge" data-chapter="trabajo">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <p class="lead">${t(content.lead)}</p>
    </div>
    <div class="screen">
      <canvas class="screen__glow" width="32" height="18" aria-hidden="true"></canvas>
      <video
        class="screen__teaser"
        src="${content.teaser}"
        poster="${poster}"
        width="${width}"
        height="${height}"
        muted
        loop
        playsinline
        preload="none"
        aria-hidden="true"
        tabindex="-1"
      ></video>
      <video
        class="screen__video"
        src="${content.video}"
        poster="${poster}"
        width="${width}"
        height="${height}"
        preload="none"
        playsinline
        aria-label="${t(content.description)}"
        hidden
      ></video>
      <button type="button" class="button button--primary screen__play">
        ${icon("play")}${t(content.play)}
      </button>
    </div>
    <div class="wide">
      <ol class="chapters" aria-label="${t(content.chaptersLabel)}">
        ${content.chapters.map(
          ({ at, title }) =>
            html`<li>
              <button type="button" data-at="${at}">
                <span class="chapters__bar" aria-hidden="true"></span>
                <time>${formatTime(at)}</time><span>${t(title)}</span>
              </button>
            </li>`,
        )}
      </ol>
      <div class="points points--row">${pointList(content.points, t)}</div>
      <div class="row">
        ${buttonLink({ label: labels.viewCode, url: content.code, icon: "github" }, t)}
      </div>
      <p class="note">${t(content.credits)}</p>
    </div>
  </section>`;
}
