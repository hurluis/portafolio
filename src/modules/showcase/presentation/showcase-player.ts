import { find, findAll, observe } from "@/shared/ui/dom";

import { chapterAt, chapterProgress, type Chapter } from "../domain/chapters";

const GLOW_INTERVAL = 120;

/**
 * Un resumen mudo se repite mientras se ve. Al tocar el botón o una parte, entra el video con sonido
 * desde ese punto.
 */
export function mountShowcase(
  root: ParentNode,
  deps: {
    chapters: readonly Chapter[];
    duration: number;
    still: boolean;
    signal: AbortSignal;
  },
): void {
  const { chapters, duration, still, signal } = deps;
  const section = find(".showcase", root);
  const screen = find(".screen", section);
  const teaser = find<HTMLVideoElement>(".screen__teaser", screen);
  const video = find<HTMLVideoElement>(".screen__video", screen);
  const playButton = find(".screen__play", screen);
  const buttons = findAll("[data-at]", section);
  const started = () => !video.hidden;

  function playFrom(seconds: number): void {
    teaser.pause();
    teaser.hidden = playButton.hidden = true;
    video.hidden = false;
    video.controls = true;
    video.currentTime = seconds;
    video.play().catch(() => undefined);
  }

  function markChapter(): void {
    const current = chapterAt(chapters, video.currentTime);
    const progress = chapterProgress(chapters, video.currentTime, duration);
    buttons.forEach((button, index) => {
      button.style.setProperty("--progress", String(progress[index] ?? 0));
      if (index === current) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  playButton.addEventListener("click", () => {
    playFrom(0);
    video.focus();
  });
  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      playFrom(Number(button.dataset["at"]));
      screen.scrollIntoView({ block: "center" });
    }),
  );
  video.addEventListener("timeupdate", markChapter);

  observe([screen], { signal, threshold: 0.3 }, ({ isIntersecting }) => {
    if (started()) {
      if (!isIntersecting) video.pause();
    } else if (isIntersecting && !still) {
      teaser.play().catch(() => undefined);
    } else {
      teaser.pause();
    }
  });
  paintGlow(find<HTMLCanvasElement>("canvas", screen), [teaser, video], signal);
}

/** Los colores del video se derraman alrededor de la pantalla, como la luz de un televisor. */
function paintGlow(
  canvas: HTMLCanvasElement,
  videos: readonly HTMLVideoElement[],
  signal: AbortSignal,
): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const timer = window.setInterval(() => {
    const playing = videos.find((video) => !video.paused && video.readyState >= 2);
    if (playing) context.drawImage(playing, 0, 0, canvas.width, canvas.height);
  }, GLOW_INTERVAL);
  signal.addEventListener("abort", () => window.clearInterval(timer));
}
