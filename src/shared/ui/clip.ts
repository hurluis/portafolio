import type { Text, Translator } from "../kernel/language";
import { find, findAll, observe } from "./dom";
import { html, type Markup } from "./html";

/** Grabación corta y sin sonido que se repite mientras está a la vista. */
export interface Clip {
  readonly video: string;
  readonly poster: string;
  readonly width: number;
  readonly height: number;
  readonly description: Text;
}

export interface ClipLabels {
  readonly play: Text;
  readonly pause: Text;
}

export function clipFigure(clip: Clip, labels: ClipLabels, t: Translator): Markup {
  return html`<figure class="clip">
    <video
      src="${clip.video}"
      poster="${clip.poster}"
      width="${clip.width}"
      height="${clip.height}"
      aria-label="${t(clip.description)}"
      muted
      loop
      playsinline
      preload="none"
    ></video>
    <figcaption>
      ${t(clip.description)}
      <button type="button" class="text-button" data-play="${t(labels.play)}" hidden>
        ${t(labels.pause)}
      </button>
    </figcaption>
  </figure>`;
}

const start = (video: HTMLVideoElement) => void video.play().catch(() => undefined);

/** Reproduce lo que se ve y pausa lo que no. Quien prefiere menos movimiento decide cuándo empieza. */
export function mountClips(root: ParentNode, still: boolean, signal: AbortSignal): void {
  const stopped = new WeakSet<Element>();

  for (const figure of findAll(".clip", root)) {
    const video = find<HTMLVideoElement>("video", figure);
    const button = find<HTMLButtonElement>("button", figure);
    const play = button.dataset["play"] ?? "";
    const pause = button.textContent.trim();
    const label = () => (button.textContent = video.paused ? play : pause);

    if (still) stopped.add(video);
    video.addEventListener("play", label);
    video.addEventListener("pause", label);
    button.addEventListener("click", () => {
      if (video.paused) {
        stopped.delete(video);
        start(video);
      } else {
        stopped.add(video);
        video.pause();
      }
    });
    button.hidden = false;
    label();
  }

  observe(findAll(".clip video", root), { signal, threshold: 0.35 }, (entry) => {
    const video = entry.target as HTMLVideoElement;
    if (entry.isIntersecting && !stopped.has(video)) start(video);
    else video.pause();
  });
}
